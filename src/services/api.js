const post = async (endpoint, body) => {
  const res = await fetch(`/api${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `服务器错误 HTTP ${res.status}`);
  return data;
};

// 游戏启动
// 返回: { background, mainQuest, openingScene, choices[] }
export const apiStartGame = (setting, styles) =>
  post('/start', { setting, styles });

// 玩家行动
// 返回: { plot, choices[], questCompleted, completionReason }
export const apiProcessAction = (story, history, action) =>
  post('/action', { story, history, action });
