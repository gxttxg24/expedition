import React, { useRef, useEffect, useState } from 'react';
import ChatMessage from './ChatMessage.jsx';
import ChoicePanel from './ChoicePanel.jsx';
import QuestPanel from './QuestPanel.jsx';
import DebugPanel from './DebugPanel.jsx';

function TypingIndicator({ text }) {
  return (
    <div className="typing-indicator fade-in">
      <div className="typing-dots">
        <span /><span /><span />
      </div>
      <span className="typing-text">{text}</span>
    </div>
  );
}

export default function GameScreen({
  story,
  messages,
  choices,
  loading,
  loadingText,
  error,
  turnCount,
  phase,
  onPlayerAction,
  onRestart,
  onDismissError,
  debugLog,
}) {
  const chatRef = useRef(null);
  const [inputText, setInputText] = useState('');
  const [showDebug, setShowDebug] = useState(false);

  useEffect(() => {
    if (chatRef.current) {
      chatRef.current.scrollTop = chatRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const handleSubmit = () => {
    const text = inputText.trim();
    if (!text || loading || phase === 'ended') return;
    setInputText('');
    onPlayerAction(text);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const totalCalls = debugLog?.reduce((s, sess) => s + (sess.entries?.length || 0), 0) ?? 0;

  return (
    <div className="game-layout">
      <QuestPanel story={story} turnCount={turnCount} onRestart={onRestart} />

      <div className="game-main">
        {/* 顶部工具栏 */}
        <div className="game-topbar">
          <button
            className={`debug-toggle ${showDebug ? 'debug-toggle-active' : ''}`}
            onClick={() => setShowDebug(v => !v)}
            title="打开调试面板"
          >
            🔍 调试
            {totalCalls > 0 && (
              <span className="debug-badge">{totalCalls}</span>
            )}
          </button>
        </div>

        <div className="game-body">
          {/* 消息列表 */}
          <div className="chat-area" ref={chatRef}>
            {messages.map(msg => (
              <ChatMessage key={msg.id} message={msg} />
            ))}
            {loading && <TypingIndicator text={loadingText} />}
          </div>

          {/* 错误提示 */}
          {error && (
            <div className="error-banner">
              <span>⚠ {error}</span>
              <button onClick={onDismissError}>✕</button>
            </div>
          )}

          {/* 游戏进行中：选项 + 输入框 */}
          {phase !== 'ended' && (
            <>
              <ChoicePanel
                choices={choices}
                onSelect={onPlayerAction}
                disabled={loading}
              />
              <div className="input-area">
                <textarea
                  className="chat-input"
                  placeholder={
                    loading
                      ? '正在生成剧情，请稍候…'
                      : '自由输入你的行动，或点击上方选项 ↑'
                  }
                  value={inputText}
                  onChange={e => setInputText(e.target.value)}
                  onKeyDown={handleKeyDown}
                  disabled={loading}
                  rows={2}
                />
                <button
                  className="send-btn"
                  onClick={handleSubmit}
                  disabled={loading || !inputText.trim()}
                >
                  发送
                </button>
              </div>
            </>
          )}

          {/* 游戏结束 */}
          {phase === 'ended' && (
            <div className="ended-bar">
              <span>冒险已圆满结束</span>
              <button className="restart-btn-bar" onClick={onRestart}>
                开始新的冒险 →
              </button>
            </div>
          )}
        </div>

        {/* 调试面板（右侧抽屉） */}
        {showDebug && (
          <DebugPanel
            debugLog={debugLog || []}
            onClose={() => setShowDebug(false)}
          />
        )}
      </div>
    </div>
  );
}
