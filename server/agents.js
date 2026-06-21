// ── 工具函数 ──────────────────────────────────────────────────────────────────

const extractJSON = (text) => {
  try { return JSON.parse(text); } catch {}

  const codeBlock = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  if (codeBlock) {
    try { return JSON.parse(codeBlock[1]); } catch {}
  }

  const jsonObj = text.match(/\{[\s\S]*\}/s);
  if (jsonObj) {
    try { return JSON.parse(jsonObj[0]); } catch {}
  }

  throw new Error(`无法从响应中解析 JSON，原始内容：${text.slice(0, 400)}`);
};

// 返回 { content, rawResponse, duration }
const callLLM = async (config, messages, temperature = 0.8, maxTokens = 1200) => {
  const baseUrl = (config.baseUrl || 'https://api.openai.com/v1').replace(/\/$/, '');
  const url = `${baseUrl}/chat/completions`;
  const requestBody = {
    model: config.model || 'gpt-4o',
    messages,
    temperature,
    max_tokens: maxTokens,
  };

  const start = Date.now();

  let res;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify(requestBody),
    });
  } catch (e) {
    throw new Error(`无法连接到 API（${url}）：${e.message}`);
  }

  const rawResponse = await res.text();
  const duration = Date.now() - start;
  console.log(`[LLM] HTTP ${res.status}  ${duration}ms  ${rawResponse.length} bytes`);

  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try { detail = JSON.parse(rawResponse).error?.message || detail; } catch {}
    throw new Error(`API 错误：${detail}\n原始响应：${rawResponse.slice(0, 400)}`);
  }

  let data;
  try {
    data = JSON.parse(rawResponse);
  } catch {
    throw new Error(`API 响应不是合法 JSON。原始内容：${rawResponse.slice(0, 400)}`);
  }

  const choice = data.choices?.[0];
  if (!choice) {
    throw new Error(`API 响应缺少 choices 字段。原始内容：${rawResponse.slice(0, 400)}`);
  }

  if (choice.finish_reason === 'length') {
    throw new Error(
      `输出被 max_tokens 截断（finish_reason=length），生成内容不完整。` +
      `请增大 maxTokens 参数。已生成内容：${String(choice.message?.content ?? '').slice(0, 200)}`
    );
  }

  const content = choice.message?.content;
  if (typeof content !== 'string') {
    throw new Error(`API 响应结构异常，缺少 choices[0].message.content。原始内容：${rawResponse.slice(0, 400)}`);
  }

  return { content, rawResponse, duration };
};

// ── 调试条目构建工具 ──────────────────────────────────────────────────────────
// 每个 agent 调用前 push 一个 entry 到 dbg 数组，调用后就地填充结果字段

const makeEntry = (agent, label, input, messages, temperature, maxTokens) => ({
  agent,
  label,
  timestamp: Date.now(),
  input,
  llmMessages: messages,
  llmParams: { temperature, maxTokens },
  rawResponse: null,
  output: null,
  error: null,
  duration: 0,
});

// ── Agent 0 ── 世界构建 ───────────────────────────────────────────────────────

const agent0 = async (config, setting, styles, dbg) => {
  const styleText = styles.length > 0 ? styles.join('、') : '自由风格';
  const temperature = 0.9;
  const maxTokens = 2500; // 三段中文内容，中文约1-2 token/字，需要充足空间

  const messages = [
    {
      role: 'system',
      content: `你是一位创意故事世界构建师，专为互动文字冒险游戏设计沉浸式世界。
根据用户提供的背景描述和风格偏好，创造一个引人入胜的故事世界。

严格按以下 JSON 格式输出，不要包含任何其他内容：
{
  "background": "详细的故事世界背景，描述时代、地点、核心设定（150-250字）",
  "mainQuest": "主线任务目标，简洁明确，描述玩家最终需要达成什么（30-60字）",
  "openingScene": "故事开场描述，以第二人称'你'叙述，充满代入感，引领玩家进入世界（150-200字）"
}`,
    },
    {
      role: 'user',
      content: `背景设定：${setting}\n风格偏好：${styleText}`,
    },
  ];

  const entry = makeEntry('agent0', '世界构建', { setting, styles }, messages, temperature, maxTokens);
  dbg.push(entry);

  try {
    const { content, rawResponse, duration } = await callLLM(config, messages, temperature, maxTokens);
    entry.rawResponse = rawResponse;
    entry.duration = duration;

    const parsed = extractJSON(content);
    if (!parsed.background || !parsed.mainQuest || !parsed.openingScene) {
      throw new Error('Agent0 返回数据不完整，缺少必要字段');
    }
    entry.output = parsed;
    return parsed;
  } catch (err) {
    entry.error = err.message;
    entry.duration = entry.duration || (Date.now() - entry.timestamp);
    throw err;
  }
};

// ── Agent 1 ── 剧情推进 ───────────────────────────────────────────────────────

const agent1 = async (config, story, history, playerAction, dbg) => {
  const temperature = 0.85;
  const maxTokens = 1500; // 150-250字叙事，留足余量

  const historyText =
    history.length === 0
      ? '（故事刚刚开始，尚无历史记录）'
      : history
          .slice(-8)
          .map((h, i) => `[第${i + 1}轮]\n  玩家：${h.action}\n  剧情：${h.plot}`)
          .join('\n\n');

  const messages = [
    {
      role: 'system',
      content: `你是一位互动文字冒险游戏的创意叙事者。
根据故事背景、主线任务、历史记录和玩家的最新行动，生成下一段剧情。

要求：
- 以第二人称"你"叙述，150-250字
- 切实推进故事，不要原地踏步或复述历史
- 保持创意且符合故事内部逻辑
- 始终围绕主线任务发展，让玩家感到正在接近目标（或遭遇阻碍）
- 结尾形成新的情境或悬念，引发玩家下一步决策
- 直接输出剧情文本，不需要 JSON 格式`,
    },
    {
      role: 'user',
      content: `【故事背景】\n${story.background}\n\n【主线任务】\n${story.mainQuest}\n\n【历史记录】\n${historyText}\n\n【玩家当前行动】\n${playerAction}`,
    },
  ];

  const input = {
    storyBackground: story.background,
    mainQuest: story.mainQuest,
    historyLength: history.length,
    playerAction,
  };
  const entry = makeEntry('agent1', '剧情推进', input, messages, temperature, maxTokens);
  dbg.push(entry);

  try {
    const { content, rawResponse, duration } = await callLLM(config, messages, temperature, maxTokens);
    entry.rawResponse = rawResponse;
    entry.duration = duration;
    entry.output = content;
    return content;
  } catch (err) {
    entry.error = err.message;
    entry.duration = entry.duration || (Date.now() - entry.timestamp);
    throw err;
  }
};

// ── Agent 2 ── 选项生成 ───────────────────────────────────────────────────────

const agent2 = async (config, currentPlot, dbg) => {
  const temperature = 0.9;
  const maxTokens = 400;

  const messages = [
    {
      role: 'system',
      content: `你是一位互动游戏的选项设计师。根据当前剧情，生成4个风格各异的选项供玩家选择。

要求：
- 选项需切合当前情境，有实际可行性
- 风格多样，依次覆盖：①稳妥行动  ②大胆冒险  ③创意/离奇  ④谨慎观察
- 每个选项简洁精炼，15-25个汉字
- 严格按 JSON 格式输出，不要包含任何其他内容：
{"choices": ["选项1", "选项2", "选项3", "选项4"]}`,
    },
    {
      role: 'user',
      content: `当前剧情：\n${currentPlot}`,
    },
  ];

  const entry = makeEntry('agent2', '选项生成', { currentPlot }, messages, temperature, maxTokens);
  dbg.push(entry);

  try {
    const { content, rawResponse, duration } = await callLLM(config, messages, temperature, maxTokens);
    entry.rawResponse = rawResponse;
    entry.duration = duration;

    const parsed = extractJSON(content);
    if (!Array.isArray(parsed.choices) || parsed.choices.length === 0) {
      throw new Error('Agent2 返回的选项格式不正确');
    }
    const choices = parsed.choices.slice(0, 5);
    entry.output = { choices };
    return choices;
  } catch (err) {
    entry.error = err.message;
    entry.duration = entry.duration || (Date.now() - entry.timestamp);
    throw err;
  }
};

// ── Agent 3 ── 任务判断 ───────────────────────────────────────────────────────

const agent3 = async (config, mainQuest, history, currentPlot, dbg) => {
  const temperature = 0.2;
  const maxTokens = 300;

  const actionPath =
    history.length === 0
      ? '（尚无历史）'
      : history.slice(-5).map((h) => h.action).join(' → ');

  const messages = [
    {
      role: 'system',
      content: `你是一位游戏进度判断专家。根据主线任务、玩家行动历程和最新剧情，判断主线任务是否已经明确完成。

判断标准（必须全部满足才输出 completed: true）：
1. 最新剧情中有明确、具体的完成任务的描述
2. 玩家已经经历了足够多的冒险过程（通常至少3-5轮有意义的行动）
3. 任务完成是自然发展的结果，而非意外跳过

严格按 JSON 格式输出：{"completed": true或false, "reason": "简要说明判断理由"}`,
    },
    {
      role: 'user',
      content: `【主线任务】\n${mainQuest}\n\n【最新剧情】\n${currentPlot}\n\n【玩家行动历程】\n${actionPath}（共 ${history.length} 轮）`,
    },
  ];

  const input = { mainQuest, historyLength: history.length, actionPath, currentPlot };
  const entry = makeEntry('agent3', '任务判断', input, messages, temperature, maxTokens);
  dbg.push(entry);

  try {
    const { content, rawResponse, duration } = await callLLM(config, messages, temperature, maxTokens);
    entry.rawResponse = rawResponse;
    entry.duration = duration;

    let result;
    try {
      result = extractJSON(content);
    } catch {
      result = { completed: false, reason: '解析失败，默认继续' };
    }
    const output = { completed: Boolean(result.completed), reason: result.reason || '' };
    entry.output = output;
    return output;
  } catch (err) {
    entry.error = err.message;
    entry.duration = entry.duration || (Date.now() - entry.timestamp);
    // Agent3 失败不中断游戏
    return { completed: false, reason: '' };
  }
};

// ── 导出的工作流函数 ──────────────────────────────────────────────────────────

export const startGame = async (config, setting, styles) => {
  const dbg = [];

  console.log('[Agent0] 生成故事世界...');
  const story = await agent0(config, setting, styles, dbg);

  console.log('[Agent2] 生成开场选项...');
  const choices = await agent2(config, story.openingScene, dbg);

  return { ...story, choices, _debug: dbg };
};

export const processAction = async (config, story, history, action) => {
  const dbg = [];

  console.log(`[Agent1] 推进剧情，行动：${action.slice(0, 40)}`);
  const plot = await agent1(config, story, history, action, dbg);

  console.log('[Agent2+Agent3] 并行生成选项 & 检查任务...');
  const [choices, questStatus] = await Promise.all([
    agent2(config, plot, dbg),
    agent3(config, story.mainQuest, history, plot, dbg),
  ]);

  console.log(`[Agent3] 任务完成：${questStatus.completed}`);

  return {
    plot,
    choices: questStatus.completed ? [] : choices,
    questCompleted: questStatus.completed,
    completionReason: questStatus.reason,
    _debug: dbg,
  };
};
