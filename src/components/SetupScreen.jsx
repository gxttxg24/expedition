import React, { useState } from 'react';

const STYLES = [
  { id: 'horror',          label: '恐怖', emoji: '👻' },
  { id: 'mystery',         label: '灵异', emoji: '🌀' },
  { id: 'magic',           label: '魔法', emoji: '✨' },
  { id: 'realistic',       label: '真实', emoji: '🌍' },
  { id: 'scifi',           label: '科幻', emoji: '🚀' },
  { id: 'post-apocalyptic',label: '末世', emoji: '💀' },
  { id: 'romance',         label: '浪漫', emoji: '🌹' },
  { id: 'history',         label: '历史', emoji: '⚔️' },
];

const PRESETS = [
  '近未来太空站，氧气泄漏，乘员接连失踪',
  '中世纪魔法学院，禁忌图书馆深处藏着秘密',
  '现代都市，人们开始遗忘彼此的脸',
  '水下古文明遗址，考古队突然与外界断联',
];

export default function SetupScreen({ onStart, loading, error: serverError }) {
  const [setting, setSetting]               = useState('');
  const [selectedStyles, setSelectedStyles] = useState([]);
  const [localError, setLocalError]         = useState('');

  const error = serverError || localError;

  const toggleStyle = (id) =>
    setSelectedStyles(prev =>
      prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]
    );

  const handleSubmit = () => {
    if (!setting.trim()) { setLocalError('请输入故事背景描述'); return; }
    setLocalError('');
    onStart({
      setting: setting.trim(),
      styles:  selectedStyles.map(id => STYLES.find(s => s.id === id)?.label).filter(Boolean),
    });
  };

  return (
    <div className="setup-screen">
      <div className="setup-bg" />
      <div className="setup-container">
        <div className="setup-logo">
          <span className="setup-logo-icon">◉</span>
          <h1 className="setup-title">远 征</h1>
          <p className="setup-subtitle">EXPEDITION · 交互式文字冒险</p>
        </div>

        <div className="setup-card">
          {/* 故事背景 */}
          <div className="setup-field">
            <label className="setup-label">故事背景</label>
            <textarea
              className="setup-textarea"
              placeholder="描述你想探索的世界……（例如：近未来太空站、魔法学院、现代校园）"
              value={setting}
              onChange={e => setSetting(e.target.value)}
              rows={3}
              disabled={loading}
            />
            <div className="preset-list">
              {PRESETS.map((p, i) => (
                <button key={i} className="preset-btn" onClick={() => setSetting(p)} disabled={loading}>
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* 风格选择 */}
          <div className="setup-field">
            <label className="setup-label">故事风格（可多选）</label>
            <div className="style-grid">
              {STYLES.map(s => (
                <button
                  key={s.id}
                  className={`style-btn ${selectedStyles.includes(s.id) ? 'style-btn-active' : ''}`}
                  onClick={() => toggleStyle(s.id)}
                  disabled={loading}
                >
                  <span>{s.emoji}</span>
                  <span>{s.label}</span>
                </button>
              ))}
            </div>
          </div>

          {error && <div className="setup-error">⚠ {error}</div>}

          <button className="start-btn" onClick={handleSubmit} disabled={loading}>
            {loading ? (
              <>
                <span className="start-btn-dots">
                  <span /><span /><span />
                </span>
                <span>正在生成世界…</span>
              </>
            ) : (
              <>
                <span>开始冒险</span>
                <span className="start-btn-arrow">→</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
