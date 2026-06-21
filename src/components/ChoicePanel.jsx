import React from 'react';

const LABELS = ['A', 'B', 'C', 'D', 'E'];
const COLORS = [
  { border: '#3a7bd5', bg: 'rgba(58,123,213,0.08)', tag: '#3a7bd5' },
  { border: '#e94560', bg: 'rgba(233,69,96,0.08)', tag: '#e94560' },
  { border: '#7b2fff', bg: 'rgba(123,47,255,0.08)', tag: '#7b2fff' },
  { border: '#22c55e', bg: 'rgba(34,197,94,0.08)', tag: '#22c55e' },
  { border: '#f5a623', bg: 'rgba(245,166,35,0.08)', tag: '#f5a623' },
];

export default function ChoicePanel({ choices, onSelect, disabled }) {
  if (!choices || choices.length === 0) return null;

  return (
    <div className="choice-panel fade-in">
      <div className="choice-label">选择你的行动</div>
      <div className="choice-grid">
        {choices.map((choice, i) => {
          const color = COLORS[i % COLORS.length];
          return (
            <button
              key={i}
              className="choice-btn"
              style={{
                borderColor: color.border,
                background: color.bg,
                opacity: disabled ? 0.5 : 1,
                cursor: disabled ? 'not-allowed' : 'pointer',
              }}
              onClick={() => !disabled && onSelect(choice)}
              disabled={disabled}
            >
              <span className="choice-tag" style={{ background: color.border }}>
                {LABELS[i]}
              </span>
              <span className="choice-text">{choice}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
