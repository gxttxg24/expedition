import React, { useState, useCallback, useRef } from 'react';
import SetupScreen from './components/SetupScreen.jsx';
import GameScreen from './components/GameScreen.jsx';
import { apiStartGame, apiProcessAction } from './services/api.js';
import './styles/app.css';

let msgId = 0;
const newMsg = (type, content) => ({ id: ++msgId, type, content });

export default function App() {
  const [phase, setPhase]       = useState('setup'); // setup | playing | ended
  const [story, setStory]       = useState(null);    // { background, mainQuest, openingScene }
  const [messages, setMessages] = useState([]);
  const [choices, setChoices]   = useState([]);
  const [history, setHistory]   = useState([]);      // { action, plot }[]
  const [loading, setLoading]   = useState(false);
  const [loadingText, setLoadingText] = useState('');
  const [error, setError]       = useState(null);
  const [turnCount, setTurnCount] = useState(0);
  const [debugLog, setDebugLog] = useState([]);      // [{ label, entries[] }]

  const historyRef = useRef([]);
  const storyRef   = useRef(null);

  const addMsg = useCallback((type, content) =>
    setMessages(prev => [...prev, newMsg(type, content)]), []);

  // ── 游戏启动 ──────────────────────────────────────────────────────────────
  const handleStart = useCallback(async ({ setting, styles }) => {
    setError(null);
    setMessages([]);
    setChoices([]);
    setHistory([]);
    historyRef.current = [];
    setTurnCount(0);
    setDebugLog([]);
    setLoading(true);

    try {
      setLoadingText('Agent0 正在构建故事世界...');
      // 后端：Agent0 → Agent2
      const result = await apiStartGame(setting, styles);
      // result = { background, mainQuest, openingScene, choices }

      const storyData = {
        background:  result.background,
        mainQuest:   result.mainQuest,
        openingScene: result.openingScene,
      };
      storyRef.current = storyData;
      setStory(storyData);

      addMsg('system', `◈ 世界背景\n${result.background}\n\n◈ 主线任务\n${result.mainQuest}`);
      addMsg('narrator', result.openingScene);
      setChoices(result.choices);
      if (result._debug) {
        setDebugLog([{ label: '游戏启动', entries: result._debug }]);
      }
      setPhase('playing');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setLoadingText('');
    }
  }, [addMsg]);

  // ── 玩家行动 ──────────────────────────────────────────────────────────────
  const handlePlayerAction = useCallback(async (action) => {
    setError(null);
    setChoices([]);
    setLoading(true);
    addMsg('user', action);
    setTurnCount(t => t + 1);

    try {
      setLoadingText('Agent1 正在推进剧情...');
      // 后端：Agent1 → (Agent2 ∥ Agent3)
      const result = await apiProcessAction(
        storyRef.current,
        historyRef.current,
        action,
      );
      // result = { plot, choices, questCompleted, completionReason }

      addMsg('narrator', result.plot);

      historyRef.current = [
        ...historyRef.current,
        { action, plot: result.plot },
      ];
      setHistory([...historyRef.current]);

      if (result._debug) {
        setDebugLog(prev => [...prev, { label: `第 ${turnCount + 1} 回合`, entries: result._debug }]);
      }

      if (result.questCompleted) {
        addMsg('end',
          `🏆 主线任务已完成！\n\n${result.completionReason}\n\n感谢你的探索，冒险圆满落幕。`
        );
        setPhase('ended');
      } else {
        setChoices(result.choices);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setLoadingText('');
    }
  }, [addMsg]);

  const handleRestart = useCallback(() => {
    setPhase('setup');
    setStory(null);
    setMessages([]);
    setChoices([]);
    setHistory([]);
    historyRef.current = [];
    storyRef.current   = null;
    setError(null);
    setTurnCount(0);
  }, []);

  if (phase === 'setup') {
    return <SetupScreen onStart={handleStart} loading={loading} error={error} />;
  }

  return (
    <GameScreen
      story={story}
      messages={messages}
      choices={choices}
      loading={loading}
      loadingText={loadingText}
      error={error}
      turnCount={turnCount}
      phase={phase}
      onPlayerAction={handlePlayerAction}
      onRestart={handleRestart}
      onDismissError={() => setError(null)}
      debugLog={debugLog}
    />
  );
}
