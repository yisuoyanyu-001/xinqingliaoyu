# 知心 (ZhiXin)

一个会**记住你说过的话**、按天记录心情的 AI 情绪陪伴工具。需要别的视角时，还能请来孔子、老子、庄子、苏轼、王阳明、苏格拉底等八位智者。

在线体验：<https://yisuoyanyu-001.github.io/xinqingliaoyu/>

![落地页](docs/screenshots/landing.png)

---

## 它解决什么问题

市面上的 AI 陪伴大多停在“单次对话”：每次打开都要重新讲一遍，模型记不住上一句，也不会留下任何可回看的东西。知心围绕“连续性”做三件事：

1. **真实的多轮记忆** —— 每次请求都带上最近 12 轮对话；对话结束后提取重要片段（重要度 1–5）存成长期记忆，下次注入 system prompt。
2. **真实的心情轨迹** —— 每条消息都会经过一次情绪分析（19 种情绪 + 9 种认知模式），按天聚合成心情分、情绪分布和趋势；里程碑与月度回顾都由真实数据推导。
3. **九种人格，不是九套皮肤** —— 知心 + 八位智者（孔子、老子、庄子、陶渊明、苏轼、王阳明、鲁迅、苏格拉底）。每位都有独立的对话哲学、语气与边界；切换人格不会清空当前对话。

还有一条底线：**检测到自伤/自杀信号时，人格让位于安全回应**，界面同时展示 12356 等求助热线。

| 对话（含情绪标签） | 成长轨迹 |
|---|---|
| ![对话](docs/screenshots/chat.png) | ![成长轨迹](docs/screenshots/dashboard.png) |

| 危机回应 | 移动端 |
|---|---|
| ![危机](docs/screenshots/crisis.png) | ![移动端](docs/screenshots/mobile-chat.png) |

人格切换（共 9 位，新增孔子、老子、庄子、陶渊明、鲁迅）：

![人格选择器](docs/screenshots/persona-picker.png)

## 技术架构

```mermaid
flowchart LR
  A[浏览器 Next.js 静态站] -->|POST /v1/chat| B[AI 代理<br/>Cloudflare Pages Functions]
  A -->|POST /v1/analyze| B
  B -->|Bearer 密钥| C[DeepSeek API]
  A --> D[(localStorage<br/>对话 / 心情 / 记忆)]
```

- **前端**：Next.js 16（App Router，`output: 'export'`）+ React 19 + TypeScript + Tailwind CSS 4 + Zustand
- **图表**：Recharts
- **代理**：Cloudflare Pages Functions（`pages-proxy/`，线上），也可部署为 Cloudflare Worker（`worker/`），负责转发、CORS 白名单、限流、参数收敛
- **部署**：GitHub Pages（静态产物，零服务器成本）+ Cloudflare Pages（代理）
- **数据**：全部在浏览器 localStorage；不设账号、不落库

> 线上代理用 `pages.dev` 而不是 `workers.dev`：后者在部分网络（包括国内）不可达。两者共用 `worker/src/core.js`。

### 为什么必须有代理

模型密钥一旦进入前端 bundle，就等于公开。旧版本把 key 写进 `lib/ai/api-key.ts` 再打包，任何人打开控制台都能取用。现在浏览器只认识自己的代理地址 `NEXT_PUBLIC_AI_PROXY_URL`，密钥只存在于代理的 secret 里。

## 本地运行

```bash
npm install
cp .env.example .env.local        # 填入 DEEPSEEK_API_KEY，确认代理地址

npm run proxy:dev                 # 终端 1：本地代理（读取 .env.local）
npm run dev                       # 终端 2：http://localhost:3000/xinqingliaoyu/
```

打开 <http://localhost:3000/xinqingliaoyu/>。没有 API key 也能跑：对话会提示未连接 AI，其余功能（登录、历史、看板、隐私页）正常。

> 本地代理与线上代理共用 `worker/src/core.js`，所以 CORS、限流、长度上限在两边一致。

## 部署

见 [DEPLOY.md](./DEPLOY.md)。线上代理已部署在 <https://zhixin-ai-proxy.pages.dev>，前端推送 `main` 后由 GitHub Actions 自动构建并部署；仓库变量 `AI_PROXY_URL` 可选，未设置时默认用线上代理。

## 目录结构

```
app/
  (app)/chat/         对话页
  (app)/dashboard/    成长轨迹
  privacy/            隐私与求助（含危机资源）
components/
  chat/               消息、输入、人格选择、危机提示、Markdown 渲染
  layout/             侧边栏、顶栏
  landing/            落地页各区块
hooks/                useChat（对话流程）、useDashboard（看板数据）
lib/
  ai/client.ts        只与代理通信的客户端
  ai/prompts.ts       九种人格 + 情绪/记忆/回顾 prompt
  emotion.ts          情绪分析 → 每日心情
  memory.ts           记忆提取与注入
  milestones.ts       里程碑（由真实数据推导）
  storage.ts          localStorage 唯一入口
  use-stored.ts       用 useSyncExternalStore 订阅本地数据
  crisis.ts           危机关键词与求助资源
store/chat.ts         对话状态
worker/               Cloudflare Worker 代理（core.js 与 Pages / 本地共用）
pages-proxy/          Cloudflare Pages Functions 代理（线上，functions/ + public/）
server/               本地 Node 代理
tools/                本地验证脚本（静态服务器 + 无头浏览器 E2E / 界面回归）
```

## 已验证的行为

`tools/e2e.mjs` 用无头 Chrome 跑完整链路，最近一次 16/16 通过：

| 验证项 | 结果 |
|---|---|
| 登录 → 对话 → 流式回复 | ✅ 176 字，无小标题泄漏 |
| 多轮上下文（追问“我叫什么”） | ✅ 正确说出名字，且不编造“翻了聊天记录” |
| 情绪分析落库 | ✅ `4/10`，标签「挫败感 / 悲伤 / 自我怀疑」 |
| 长期记忆提取 | ✅ significance 3，摘要含“面试失败” |
| 新对话带回记忆 | ✅ “你之前跟我说过一次面试没成” |
| 危机拦截 | ✅ 回复给出 12356 / 010-82951332，界面出现求助卡片 |
| 看板 | ✅ 心情分数、Recharts 趋势图、真实标签 |
| 前端密钥扫描 | ✅ 产物中无 `sk-` 密钥、无 `api.deepseek.com` |

`tools/ui-check.mjs` 做界面回归，最近一次 **14/14** 通过：9 个人格全部在视口内、可切换、无横向溢出、发送键 44px、看板半空状态走引导态、流式输出不重复播报。

`tools/persona-check.mjs` 会依次切到五位新智者各问一句，最近一次 **5/5** 返回了各自风格的回复：孔子先问清关系，老子借水讲“绕过去”，庄子讲寓言，陶渊明聊日常，鲁迅直接点破“敏感”背后的处境。

上线后对公网站点再跑一遍 E2E：**16/16**（2026-12-18，`https://yisuoyanyu-001.github.io/xinqingliaoyu/`）。

复现方式：

```bash
npm run build
node tools/static-server.mjs          # :3100
node tools/e2e.mjs                    # 需要先启动 proxy:dev
node tools/ui-check.mjs               # 界面布局与无障碍断言
node tools/persona-check.mjs          # 新人格抽样（默认本地，可设 E2E_BASE 指向线上）
```

## 已知限制

写在前面，比藏着好：

- **静态导出的客户端路由**：GitHub Pages 无法执行 Next 的 RSC 重写，页面内跳转会先请求 `*_rsc*` 并拿到 404，随后回退为整页加载。功能不受影响，控制台会出现这条 404；换成 Vercel 或自建 Node 服务即消失。
- **记忆是摘要级**：只有重要度 ≥ 3 的片段进入长期记忆（最多 120 条）；超过 12 轮的历史不会全量带给模型。
- **数据只在本机**：换设备/清缓存就没了，没有云端同步（`supabase/` 里保留了 schema 作为后续方案）。
- **情绪分是模型判断**，不是量表；同一天多次对话取平均，只适合看趋势，不能当诊断依据。
- **不是医疗器械**，不提供诊断或治疗建议；未成年人需在监护人知情下使用。
- **代理限流是单实例内存计数**，多实例部署应换成 KV 或 Durable Object。

## 许可

个人作品，未附许可协议；如需复用请先联系作者。
