# 远征 · Expedition

基于 React + Vite + Express 的交互式文字冒险游戏，由大语言模型驱动，自动生成场景与故事线。

## 功能概览

- 输入任意世界背景（太空站、魔法学院、末世都市……），选择故事风格
- AI 自动生成完整的世界观与主线任务
- 每一轮由 LLM 推进剧情，并提供 4 个风格各异的选项
- 支持自由输入，不限于预设选项
- 主线任务完成后故事自然收尾

## 环境要求

- Node.js 18 及以上
- 可用的 OpenAI API Key（或兼容 OpenAI 接口的其他服务）

## 快速开始

**1. 安装依赖**

```bash
npm install
```

**2. 启动开发服务器**

```bash
npm run dev
```

同时启动后端（端口 3001）和前端（端口 5173），打开浏览器访问：

```
http://localhost:5173
```

**3. 在界面中填写**

- 故事背景描述
- 风格偏好（可多选）
- OpenAI API Key

点击「开始冒险」即可进入游戏。

## 配置 API

在项目根目录创建 `.env` 文件（服务启动时自动加载）：

```env
CODEX_API_KEY=sk-...
CODEX_BASE_URL=https://api.openai.com/v1
CODEX_MODEL=gpt-4o
```

三个变量均必填。缺少 `CODEX_API_KEY` 时服务会拒绝启动并提示错误。

支持任何兼容 OpenAI Chat Completions 格式的服务（Azure OpenAI、DeepSeek、本地 Ollama 等），修改 `CODEX_BASE_URL` 和 `CODEX_MODEL` 即可切换。

## 项目结构

```
expedition/
├── server/
│   ├── index.js        # Express 服务器，暴露 /api/start 和 /api/action
│   └── agents.js       # 四个 Agent 的提示词与 LLM 调用逻辑
└── src/
    ├── App.jsx          # 游戏状态机与主流程
    ├── services/
    │   └── api.js       # 前端 HTTP 客户端（仅调用本地后端）
    └── components/
        ├── SetupScreen.jsx   # 初始设置界面
        ├── GameScreen.jsx    # 游戏主界面
        ├── ChatMessage.jsx   # 消息气泡
        ├── ChoicePanel.jsx   # 选项按钮
        └── QuestPanel.jsx    # 左侧任务面板
```

## Agent 工作流

```
开始游戏
  └─► Agent0（世界构建）→ Agent2（生成开场选项）

玩家每次行动
  └─► Agent1（推进剧情）→ Agent2（生成选项）
                        → Agent3（判断主线完成）  ← 两者并行
```

| Agent | 职责 | 输出格式 |
|-------|------|---------|
| Agent0 | 根据用户描述生成世界背景、主线任务、开场剧情 | JSON |
| Agent1 | 接收历史记录与玩家行动，生成下一段剧情 | 纯文本 |
| Agent2 | 根据当前剧情生成 4 个风格各异的选项 | JSON |
| Agent3 | 判断主线任务是否完成 | JSON |
