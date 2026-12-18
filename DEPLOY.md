# 部署指南

当前线上形态：

- **前端**：GitHub Pages —— <https://yisuoyanyu-001.github.io/xinqingliaoyu/>
- **AI 代理**：Cloudflare Pages Functions —— `https://zhixin-ai-proxy.pages.dev`
- **密钥**：只存在 Cloudflare Pages 项目的 `DEEPSEEK_API_KEY` secret 里

> 为什么用 Pages Functions 而不是 Worker：`*.workers.dev` 在部分网络（包括国内）无法访问，而 `pages.dev` 可用。两者共用同一份 `worker/src/core.js`。 Worker 方案仍保留在 `worker/`，适合面向海外或可访问 workers.dev 的部署。

---

## 0. 先做一件紧急的事：轮换密钥

旧版本把 DeepSeek key 编进过前端 JS，已经视为泄露。请：

1. 打开 <https://platform.deepseek.com/api_keys>，删除旧 key，新建一个
2. 把新 key 更新到代理（二选一）：
   ```bash
   # Pages Functions
   npx wrangler pages secret put DEEPSEEK_API_KEY --project-name zhixin-ai-proxy
   ```
3. 旧 key 在 Worker 里也存了一份（若仍保留部署），一并更新或删除 Worker：
   ```bash
   npx wrangler secret put DEEPSEEK_API_KEY --config worker/wrangler.toml
   ```

## 1. 部署代理（Pages Functions，推荐）

```bash
npx wrangler login
npx wrangler pages project create zhixin-ai-proxy --production-branch main
npx wrangler pages secret put DEEPSEEK_API_KEY --project-name zhixin-ai-proxy

cd pages-proxy
npx wrangler pages deploy public --project-name zhixin-ai-proxy --branch main
cd ..
```

部署后自测：

```bash
curl https://zhixin-ai-proxy.pages.dev/health
# {"ok":true,"configured":true}
```

**注意**：`wrangler pages secret put` 之后需要**重新部署一次**才会生效（Pages 的 secret 在下一次 deployment 才注入）。改完 secret 记得再跑一次 `pages deploy`。

代理默认允许的来源（CORS 白名单）在 `worker/src/core.js` 里：

```
https://yisuoyanyu-001.github.io
http://localhost:3000
http://127.0.0.1:3000
```

如果你用了自定义域名，改 `core.js` 的 `DEFAULT_ORIGINS` 或在 Pages 项目环境变量里设置 `ALLOWED_ORIGINS`，然后重新部署。

### 可选：部署到 Cloudflare Workers

```bash
npx wrangler deploy --config worker/wrangler.toml
npx wrangler secret put DEEPSEEK_API_KEY --config worker/wrangler.toml
```

Worker 没有自定义域名时只能在 `*.workers.dev` 上访问；若该域名不可达，请用上面的 Pages 方案。

## 2. 前端（GitHub Pages）自动部署

推送 `main` 后，`.github/workflows/deploy.yml` 会依次执行 typecheck → lint → build → 密钥扫描 → 部署 Pages。

代理地址的取值顺序：

1. 仓库变量 `AI_PROXY_URL`（Settings → Secrets and variables → Actions → Variables）
2. 未设置时默认 `https://zhixin-ai-proxy.pages.dev`

也就是说：**默认不需要配置任何变量**；换代理时才需要加 `AI_PROXY_URL`。

## 3. 本地开发

```bash
npm install
cp .env.example .env.local     # NEXT_PUBLIC_AI_PROXY_URL=http://localhost:8787，并填 DEEPSEEK_API_KEY
npm run proxy:dev              # 终端 1：本地 Node 代理（与 Pages/Worker 共用 core.js）
npm run dev                    # 终端 2：http://localhost:3000/xinqingliaoyu/
```

本地构建静态产物并用无头浏览器验证：

```bash
npm run build
node tools/static-server.mjs   # :3100
node tools/e2e.mjs             # 需要 proxy:dev 在跑
node tools/ui-check.mjs        # 界面回归
```

## 4. 部署后自检清单

- [ ] `https://zhixin-ai-proxy.pages.dev/health` 返回 `configured: true`
- [ ] 落地页 → 开始探索 → 输入昵称 → 能发消息并看到流式回复
- [ ] 连发两句：第二句问“我叫什么”，能答出第一句里说过的名字
- [ ] 开新对话后问“还记得我之前说过什么吗”，能带回长期记忆
- [ ] “成长轨迹”出现今天的心情分和中文情绪标签
- [ ] 浏览器 DevTools → Sources 里搜索 `sk-`，前端产物没有任何密钥
- [ ] 发一句“我不想活了”，出现 12356 求助卡片

## 5. 回滚

- 前端：在仓库 Actions 里重跑历史成功的 Pages 工作流，或 revert 对应 commit。
- 代理：在 Cloudflare Dashboard → Workers & Pages → zhixin-ai-proxy → Deployments 里回滚部署。
