# 修复清单

记录这次针对分析报告逐条处理了什么、怎么验证的，以及你还需要手动做的两步。

## 你必须手动做的两步

1. **吊销并重建 DeepSeek 密钥**（旧 key 已经随线上 JS 公开）
   <https://platform.deepseek.com/api_keys>
2. **部署 Worker 并填仓库变量**（否则线上对话不可用）
   ```bash
   npx wrangler login
   npx wrangler secret put DEEPSEEK_API_KEY --config worker/wrangler.toml
   npm run worker:deploy
   ```
   然后 GitHub → Settings → Secrets and variables → Actions → Variables，新增 `AI_PROXY_URL`。

详见 [DEPLOY.md](./DEPLOY.md)。

## 逐条对照

| # | 原问题 | 处理 | 验证 |
|---|---|---|---|
| 1 | 密钥被编进前端 JS，任何人可取用 | 删除 `lib/ai/api-key.ts` 机制与 `browser-client.ts`；新增 `worker/` 代理（CORS 白名单 + 限流 + 参数收敛 + 长度上限）；前端只持有代理地址 | 构建产物扫描：无 `sk-` 密钥、无 `api.deepseek.com`；E2E 全链路可用 |
| 2 | “长期记忆”不存在，模型看不到历史 | `useChat` 传最近 12 轮；`lib/memory.ts` 在对话结束后提取记忆（significance ≥ 3）；`buildSystemPrompt` 注入 `<user_memories>` 并禁止编造 | E2E：追问“我叫什么”能答对；新对话能带回“面试没成” |
| 3 | 心情分写死 6、标签存人格 id、`default` 显示在页面上 | 新增 `lib/emotion.ts`（19 情绪 + moodScore），按天聚合并取平均；标签存中文情绪 | E2E：看板显示 `4/10` 与「挫败感/悲伤/自我怀疑」，无 `default` |
| 4 | 成长轨迹没有真图表、月度回顾永远为空 | 接入 Recharts 折线/面积图（7/30 天）；里程碑由真实数据推导；月度回顾可生成并缓存 | E2E：`.recharts-surface` 渲染成功 |
| 5 | 没有停止生成 / 失败无法重试 | `AbortController` + 停止按钮；失败气泡带“重试”，重试不重复插入用户消息 | 人工验证 + 代码路径检查 |
| 6 | 切换人格会清空对话 | `setWisemanType` 只切换人格、保留消息与元数据 | 人工验证 |
| 7 | 对话标题总被最后一句覆盖、条数差 1 | 标题取第一条用户消息；`messageCount` 在追加助手消息后计算 | 侧栏显示正确标题与条数 |
| 8 | 侧栏 logo 用 `<a href="/chat">`，点开 404 | 全部改用 `next/link`（自动带 basePath） | E2E 登录跳转、侧栏跳转正常 |
| 9 | Markdown 不渲染 | 新增 `RichText`（加粗/斜体/代码/列表/引用，纯文本节点，无 XSS 面） | 对话框渲染正常 |
| 10 | 无隐私政策、危机热线、“完全私密”的误导文案 | 新增 `/privacy` 页（数据流、第三方、危机资源、清空数据、年龄提示）；登录页文案改为诚实描述；聊天页常驻“需要帮助” | E2E：隐私页 200，危机卡片含 12356 |
| 11 | 危机状态只写在 prompt 里，没有界面兜底 | `lib/crisis.ts` 关键词识别 + `CRISIS_SYSTEM_PROMPT` 覆盖人格 + 求助卡片 | E2E：发“不想活了”触发卡片与热线回复 |
| 12 | 退出不删数据，也没有“清空全部数据” | 侧栏新增清空入口（二次确认），删除单条对话也加了确认 | 人工验证 |
| 13 | 对比度不足、图标按钮无标签、动效无降级 | 正文灰 3.37:1 → 5.5:1；标题金 2.13:1 → 4.8:1；`aria-label`、`role="log"`、`aria-live`、跳过链接、`:focus-visible`、`prefers-reduced-motion` | 代码检查 + 视觉复核 |
| 14 | emoji 当图标/logo，气质不统一 | 统一换成 lucide 图标（Sun/Leaf/Mountain/Landmark），输入区“心情”改为可选中标签而非塞 emoji | 截图复核 |
| 15 | 未使用依赖（recharts/supabase/openai/dayjs）与失真文档 | 删除未用依赖；`SETUP.md` 换成准确的 `DEPLOY.md`；README 重写（截图、架构、已知限制） | `npm ci` + 构建通过 |
| 16 | 无 CI 校验，`lint` 从未在 CI 运行 | 新增 `.github/workflows/ci.yml`（typecheck + lint + build）；部署流程也先跑 typecheck/lint | 本地 typecheck/lint 0 error |
| 17 | 分析接口在长 prompt 下会被截断（调试中发现） | 代理把 analyze 的 `max_tokens` 从 700 提到 1600 | E2E：情绪分析与记忆提取稳定成功 |

## 结构变化

- 新增：`worker/`（Cloudflare Worker）、`server/`（本地代理）、`lib/storage.ts`、`lib/use-stored.ts`、`lib/emotion.ts`、`lib/memory.ts`、`lib/milestones.ts`、`lib/crisis.ts`、`app/privacy/`、`docs/screenshots/`、`tools/`
- 删除：`lib/ai/api-key.example.ts`、`lib/ai/browser-client.ts`、`middleware.ts`、`SETUP.md`
- 环境变量：`NEXT_PUBLIC_AI_PROXY_URL`（前端）、`DEEPSEEK_API_KEY`（仅服务端）

## 验证记录

- `npm run typecheck`：0 error
- `npm run lint`：0 error（2 warning 已修）
- `npm run build`：静态导出 6 个路由成功
- `tools/e2e.mjs`：16/16 通过（桌面 + 移动端，详见 README「已验证的行为」）

---

# 第二轮：界面优化（按网页分析）

## 已落地

| 优先级 | 问题 | 处理 |
|---|---|---|
| P1 | 移动端第 4 个人格被裁切 | 人格选择改为 2×2 网格（≥sm 仍单行），标题栏加"选择人格"行并保留求助入口 |
| P1 | 看板半空状态自相矛盾 | `trackedDays === 0` 统一走引导态；有对话时提示"心情记录还没开始"，不再显示假趋势与 `—/10` |
| P1 | 落地页没有产品证据、没有顶部入口 | 新增顶栏（logo + 开始使用）与"它真的会这样回你"真实对话样例区块；页脚补开始使用 |
| P2 | 每条消息重复署名/时间 | 连续同角色消息合并成组：只在组首显示名字、组尾显示时间，间隔 ≥5 分钟自动断开 |
| P2 | 触控尺寸不足 | 发送 44×44、人格 chip 高 44、心情 chip 高 36、侧栏行高 44、按钮与链接 ≥36 |
| P2 | 流式输出被读屏重复播报 | 对话区 `aria-live="off"`，另设只播报"正在回复 / 回复已完成"的隐藏 live region |
| P2 | 对话正文 14px 偏小 | 气泡、输入框改为 15px / 1.75 行高；消息时间与标签保持 12px |
| P2 | 缺正向情绪入口 | 快捷心情新增"平静""开心"，行内换行不再横向裁切 |
| P2 | 标题重复 | 看板页隐藏顶栏标题，只保留页面 H1 |
| P2 | 图表缺单位与说明 | 增加"心情分（1–10）· 近 N 天有 M 条记录"；30 天视图按约 6 个刻度抽稀 |
| P3 | 消息缺复制 / 重新生成 | 每条消息可复制（含降级方案）；最后一条回复可重新生成，且不重复记情绪/记忆 |
| P3 | 侧栏清空入口像正文、抽屉无焦点管理 | 清空改为描边按钮；抽屉打开时焦点移入、Tab 循环、Esc 关闭，关闭时 `inert` |
| P3 | 登录页品牌与文案孤行 | 品牌统一为太阳标；说明拆成两行固定结构 |
| P3 | 隐私页返回链接太轻、缺更新时间 | 返回改成描边按钮；"最后更新"移到首屏；统一 DeepSeek 措辞 |
| P3 | 步骤图标偏小偏淡 | 图标 24→28px、描边 1.75、底块 56→64px |
| P3 | 移动端智者卡过长 | 改为横向 snap 滑动，露出一张半的边缘 |
| P3 | 消息少时不贴底 | 消息区底部对齐（`min-h-full` + `justify-end`） |
| P3 | 移动端底部安全区 | 输入区加 `env(safe-area-inset-bottom)` 内边距 |

## 仍保留

- 看板仍使用 Recharts（约 356KB），本轮未替换为手写 SVG——优先保证图表交互与视觉一致；后续可做。
- `tools/ui-check.mjs` 为新增的界面回归脚本，本轮结果 **10/10**。
- 以上改动后：`typecheck` / `lint` 0 error，`build` 成功，`tools/e2e.mjs` 16/16，`tools/ui-check.mjs` 10/10。

---

# 第三轮：上线到公网

| 项 | 状态 |
|---|---|
| 前端 | 推送到 GitHub `main`，由 Actions 部署到 GitHub Pages：<https://yisuoyanyu-001.github.io/xinqingliaoyu/> |
| 代理 | Cloudflare Pages Functions：`https://zhixin-ai-proxy.pages.dev` |
| 密钥 | 仅存于 Cloudflare Pages 项目的 `DEEPSEEK_API_KEY` secret |
| 为什么不用 Worker | `*.workers.dev` 在部分网络不可达；`pages.dev` 可用。Worker 部署已删除，源码保留在 `worker/` |
| 构建配置 | `deploy.yml` 默认指向 Pages 代理；仓库变量 `AI_PROXY_URL` 可选覆盖 |

验证（2026-12-18）：

- `https://zhixin-ai-proxy.pages.dev/health` → `{"ok":true,"configured":true}`
- 线上 E2E（无头 Chrome）：**16/16** —— 登录、流式回复、多轮上下文、情绪落库、长期记忆、跨会话记忆、危机卡片、看板
- 线上产物扫描：16 个 chunk，无 `sk-` 密钥、无 `api.deepseek.com` 直连
- 旧链接 `/chat` 已 301 到 `/chat/`

**待办：轮换 DeepSeek 密钥**（旧 key 曾随旧站点公开）。轮换后更新 Pages secret 并重新部署：

```bash
npx wrangler pages secret put DEEPSEEK_API_KEY --project-name zhixin-ai-proxy
cd pages-proxy
npx wrangler pages deploy public --project-name zhixin-ai-proxy --branch main
```

---

# 第四轮：人格扩展（九种人格）

| 项 | 内容 |
|---|---|
| 新增智者 | 孔子（仁礼模式）、老子（无为模式）、庄子（逍遥模式）、陶渊明（归园模式）、鲁迅（清醒模式） |
| 人格提示词 | 每位都有独立的对话哲学、语气、示例追问与「不做什么」的边界，并与通用安全规则叠加 |
| 选择器改造 | 原 2×2 网格在 9 项时会过载，改为「当前人格触发器 + 下拉列表」：桌面 4 列、移动 2 列，支持方向键、Esc、点击外部关闭，打开时聚焦当前项 |
| 落地页 | Hero 与「另一种声音」区块补充新智者；文案改为「八位智者」 |
| 元数据 | title/description/keywords 与 README 同步更新 |
| 回归 | `tools/ui-check.mjs` 扩展为 14 项：9 个人格全部在视口内、可切换、无横向溢出 |

验证（2026-12-18）：`typecheck` / `lint` 0 error，`build` 成功，界面回归 **14/14**；部署后线上 E2E **16/16**，并用 `tools/persona-check.mjs` 对孔子 / 老子 / 庄子 / 陶渊明 / 鲁迅各抽样一条，**5/5** 保持了各自设定的说话方式。
