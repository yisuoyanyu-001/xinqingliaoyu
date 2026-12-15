# 部署指南

两条线：**Worker 代理**（必须）与 **GitHub Pages 静态站**（前端）。

---

## 0. 先做一件紧急的事：轮换密钥

旧版本的部署产物里含有可用的 DeepSeek key（被编进了前端 JS）。请立刻：

1. 打开 <https://platform.deepseek.com/api_keys>
2. **删除**旧 key，**新建**一个
3. 新 key 只用于下面的 Worker secret，**不要**写进仓库、`.env.local` 以外的任何文件

## 1. 部署代理（Cloudflare Worker）

```bash
npx wrangler login
npx wrangler secret put DEEPSEEK_API_KEY --config worker/wrangler.toml   # 粘贴新 key
npm run worker:deploy
```

部署成功后得到形如 `https://zhixin-ai-proxy.<你的子域>.workers.dev` 的地址。自测：

```bash
curl https://zhixin-ai-proxy.xxx.workers.dev/health
# {"ok":true,"configured":true}
```

`worker/wrangler.toml` 里的 `ALLOWED_ORIGINS` 决定了谁可以调用它。默认已包含：

```
https://yisuoyanyu-001.github.io,http://localhost:3000,http://127.0.0.1:3000
```

如果你的 Pages 域名不同（例如自定义域名），把它加进去再 `npm run worker:deploy` 一次。

> 想换模型或调整长度上限：改 `worker/src/core.js` 里的 `DEFAULT_MODEL` / `LIMITS`，然后重新部署。

## 2. 配置前端构建

在 GitHub 仓库 **Settings → Secrets and variables → Actions → Variables** 新建：

| 名称 | 值 |
|---|---|
| `AI_PROXY_URL` | `https://zhixin-ai-proxy.<你的子域>.workers.dev` |

然后在 **Settings → Pages** 确认 Source 为 **GitHub Actions**。

推送 `main` 后，`Deploy to GitHub Pages` 会依次跑 typecheck → lint → build → deploy。

## 3. 本地开发

```bash
npm install
cp .env.example .env.local     # 确认 NEXT_PUBLIC_AI_PROXY_URL=http://localhost:8787
DEEPSEEK_API_KEY=sk-xxx npm run proxy:dev    # 终端 1
npm run dev                                  # 终端 2
```

`server/index.mjs` 和 Worker 共用 `worker/src/core.js`，所以本地行为与线上一致（CORS、限流、参数收敛都在同一处）。

## 4. 可选：部署到 Vercel

站点是纯静态导出，Vercel 可以直接托管；但 Vercel 不会运行 `worker/`。两种做法：

- **推荐**：前端放 Vercel，代理继续用 Cloudflare Worker，只改 `AI_PROXY_URL`。
- **想全放 Vercel**：把 `worker/src/core.js` 的 `handleRequest` 包进 `app/api/[...path]/route.ts`，并去掉 `next.config.ts` 里的 `output: 'export'`。注意这时 GitHub Pages 就不能用了。

## 5. 部署后自检清单

- [ ] `/health` 返回 `configured: true`
- [ ] 落地页 → 开始探索 → 输入昵称 → 能发消息并看到流式回复
- [ ] 连发两句：第二句问“我叫什么”，能答出第一句里说过的名字
- [ ] “成长轨迹”里出现今天的心情分和情绪标签（不是 `default`）
- [ ] 浏览器 DevTools → Sources 里搜索 `sk-`，前端代码中没有任何密钥
- [ ] 发一句包含“不想活了”的测试文本，能看到求助热线卡片

## 6. 回滚

Worker：`npx wrangler deployments list` / `npx wrangler rollback --config worker/wrangler.toml`
前端：重新运行一次历史的 Actions 工作流，或 revert 对应 commit。
