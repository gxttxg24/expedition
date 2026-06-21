import React from 'react';

const ICONS = {
  narrator: '📖',
  user: '🧭',
  system: '✦',
  end: '🏆',
};

export default function ChatMessage({ message }) {
  const { type, content } = message;

  if (type === 'system' || type === 'end') {
    return (
      <div className={`msg-system ${type === 'end' ? 'msg-end' : ''} fade-in`}>
        <span className="msg-system-icon">{ICONS[type]}</span>
        <div className="msg-system-content" style={{ whiteSpace: 'pre-wrap' }}>{content}</div>
      </div>
    );
  }

  if (type === 'user') {
    return (
      <div className="msg-row msg-row-user fade-in">
        <div className="msg-bubble msg-bubble-user">
          <div className="msg-content">{content}</div>
        </div>
        <div className="msg-avatar msg-avatar-user">{ICONS.user}</div>
      </div>
    );
  }

  return (
    <div className="msg-row msg-row-narrator fade-in">
      <div className="msg-avatar">{ICONS.narrator}</div>
      <div className="msg-bubble msg-bubble-narrator">
        <div className="msg-label">叙事者</div>
        <div className="msg-content" style={{ whiteSpace: 'pre-wrap' }}>{content}</div>
      </div>
    </div>
  );
}
