import React, { useState } from 'react';

export default function QuestPanel({ story, turnCount, onRestart }) {
  const [expanded, setExpanded] = useState(true);

  if (!story) return null;

  return (
    <div className="quest-panel">
      <div className="quest-header">
        <span className="quest-title">远征日志</span>
        <div className="quest-actions">
          <span className="turn-badge">第 {turnCount} 回合</span>
          <button className="quest-toggle" onClick={() => setExpanded(v => !v)}>
            {expanded ? '▲' : '▼'}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="quest-body">
          <div className="quest-section">
            <div className="quest-section-label">◈ 主线任务</div>
            <div className="quest-section-content quest-main">{story.mainQuest}</div>
          </div>
          <div className="quest-section">
            <div className="quest-section-label">◈ 世界背景</div>
            <div className="quest-section-content">{story.background}</div>
          </div>
          <button className="restart-btn" onClick={onRestart}>
            ↺ 重新开始
          </button>
        </div>
      )}
    </div>
  );
}
