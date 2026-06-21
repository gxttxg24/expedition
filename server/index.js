import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { startGame, processAction } from './agents.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '2mb' }));

// 从 .env 读取配置（CODEX_* 变量）
const config = {
  apiKey:  process.env.CODEX_API_KEY,
  baseUrl: process.env.CODEX_BASE_URL || 'https://api.openai.com/v1',
  model:   process.env.CODEX_MODEL    || 'gpt-4o',
};

if (!config.apiKey) {
  console.error('❌ 缺少 CODEX_API_KEY，请在 .env 文件中设置后重启。');
  process.exit(1);
}

// ── POST /api/start ───────────────────────────────────────────────────────────
// Body: { setting, styles[] }
// 工作流：Agent0 → Agent2
// 返回：{ background, mainQuest, openingScene, choices[] }

app.post('/api/start', async (req, res) => {
  const { setting, styles = [] } = req.body;

  if (!setting || !setting.trim()) {
    return res.status(400).json({ error: '请输入故事背景描述。' });
  }

  try {
    const result = await startGame(config, setting.trim(), styles);
    res.json(result);
  } catch (err) {
    console.error('[/api/start] 错误：', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ── POST /api/action ──────────────────────────────────────────────────────────
// Body: { story, history[], action }
// 工作流：Agent1 → (Agent2 ∥ Agent3)
// 返回：{ plot, choices[], questCompleted, completionReason }

app.post('/api/action', async (req, res) => {
  const { story, history = [], action } = req.body;

  if (!story || !action || !action.trim()) {
    return res.status(400).json({ error: '缺少必要参数 story 或 action。' });
  }

  try {
    const result = await processAction(config, story, history, action.trim());
    res.json(result);
  } catch (err) {
    console.error('[/api/action] 错误：\n', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ── 健康检查 ──────────────────────────────────────────────────────────────────
app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

app.listen(PORT, () => {
  console.log(`\n🎮 游戏后端运行中：http://localhost:${PORT}`);
  console.log(`   模型：${config.model}  |  Base URL：${config.baseUrl}`);
});
