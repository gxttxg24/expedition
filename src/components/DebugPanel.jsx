import React, { useState } from 'react';

const AGENT_META = {
  agent0: { color: '#7b2fff', short: 'A0' },
  agent1: { color: '#3a7bd5', short: 'A1' },
  agent2: { color: '#22c55e', short: 'A2' },
  agent3: { color: '#f5a623', short: 'A3' },
};

const fmtDuration = (ms) =>
  ms >= 1000 ? `${(ms / 1000).toFixed(1)}s` : `${ms}ms`;

const fmtJSON = (value) => {
  if (value === null || value === undefined) return '（无）';
  if (typeof value === 'string') {
    try { return JSON.stringify(JSON.parse(value), null, 2); }
    catch { return value; }
  }
  return JSON.stringify(value, null, 2);
};

// ── 详情视图 ──────────────────────────────────────────────────────────────────
function EntryDetail({ entry, onBack }) {
  const [tab, setTab] = useState('input');
  const meta = AGENT_META[entry.agent] || { color: '#888', short: '??' };

  const tabs = [
    { key: 'input',    label: '输入参数' },
    { key: 'messages', label: 'LLM 消息' },
    { key: 'response', label: '原始响应' },
  ];

  const renderContent = () => {
    if (tab === 'input') {
      return <pre className="dbg-code">{fmtJSON(entry.input)}</pre>;
    }
    if (tab === 'messages') {
      const reqInfo = {
        temperature: entry.llmParams?.temperature,
        max_tokens: entry.llmParams?.maxTokens,
        messages: entry.llmMessages,
      };
      return <pre className="dbg-code">{fmtJSON(reqInfo)}</pre>;
    }
    if (tab === 'response') {
      return (
        <div className="dbg-response-wrap">
          <pre className="dbg-code">{fmtJSON(entry.rawResponse)}</pre>
          {entry.output !== null && (
            <>
              <div className="dbg-section-label">解析输出</div>
              <pre className="dbg-code dbg-code-output">{fmtJSON(entry.output)}</pre>
            </>
          )}
        </div>
      );
    }
  };

  return (
    <div className="dbg-detail">
      <div className="dbg-detail-header">
        <button className="dbg-back" onClick={onBack}>← 返回</button>
        <span className="dbg-detail-title">
          <span className="dbg-agent-tag" style={{ background: meta.color }}>{entry.agent}</span>
          {entry.label}
        </span>
        <span className="dbg-detail-dur" style={{ color: entry.error ? '#e94560' : '#888' }}>
          {entry.error ? '✗ 失败' : `✓ ${fmtDuration(entry.duration)}`}
        </span>
      </div>

      {entry.error && (
        <div className="dbg-error-block">{entry.error}</div>
      )}

      <div className="dbg-tabs">
        {tabs.map(t => (
          <button
            key={t.key}
            className={`dbg-tab ${tab === t.key ? 'dbg-tab-active' : ''}`}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="dbg-tab-content">
        {renderContent()}
      </div>
    </div>
  );
}

// ── 列表视图 ──────────────────────────────────────────────────────────────────
function EntryRow({ entry, onClick }) {
  const meta = AGENT_META[entry.agent] || { color: '#888', short: '??' };
  const hasError = Boolean(entry.error);

  return (
    <button className="dbg-entry-row" onClick={onClick}>
      <span className="dbg-agent-tag" style={{ background: meta.color }}>{entry.agent}</span>
      <span className="dbg-entry-label">{entry.label}</span>
      <span className="dbg-entry-dur" style={{ color: hasError ? '#e94560' : '#555' }}>
        {hasError ? '✗' : fmtDuration(entry.duration)}
      </span>
      <span className="dbg-entry-arrow">›</span>
    </button>
  );
}

// ── 主面板 ────────────────────────────────────────────────────────────────────
export default function DebugPanel({ debugLog, onClose }) {
  const [selected, setSelected] = useState(null); // { sessionIdx, entryIdx }
  const [collapsed, setCollapsed] = useState({});

  const toggleSession = (i) =>
    setCollapsed(prev => ({ ...prev, [i]: !prev[i] }));

  if (selected !== null) {
    const entry = debugLog[selected.sessionIdx]?.entries?.[selected.entryIdx];
    if (entry) {
      return (
        <div className="dbg-panel">
          <EntryDetail entry={entry} onBack={() => setSelected(null)} />
        </div>
      );
    }
  }

  const totalCalls = debugLog.reduce((s, sess) => s + (sess.entries?.length || 0), 0);

  return (
    <div className="dbg-panel">
      <div className="dbg-panel-header">
        <span className="dbg-panel-title">调试日志</span>
        <span className="dbg-panel-count">{totalCalls} 次调用</span>
        <button className="dbg-close" onClick={onClose}>✕</button>
      </div>

      <div className="dbg-list">
        {debugLog.length === 0 && (
          <div className="dbg-empty">暂无调试数据，开始游戏后将在此显示每次 Agent 调用的详情。</div>
        )}

        {debugLog.map((session, si) => (
          <div key={si} className="dbg-session">
            <button className="dbg-session-header" onClick={() => toggleSession(si)}>
              <span className="dbg-session-toggle">{collapsed[si] ? '▶' : '▼'}</span>
              <span className="dbg-session-label">{session.label}</span>
              <span className="dbg-session-count">{session.entries?.length} 个调用</span>
            </button>

            {!collapsed[si] && (
              <div className="dbg-session-entries">
                {session.entries?.map((entry, ei) => (
                  <EntryRow
                    key={ei}
                    entry={entry}
                    onClick={() => setSelected({ sessionIdx: si, entryIdx: ei })}
                  />
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
