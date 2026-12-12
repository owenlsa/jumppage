# Netlify Edge Functions 反代（`cttctt.netlify.app`）

与 `cttctt.pages.dev` 互为双活，已绑定 GitHub 仓库 `owenlsa/jumppage` 自动部署（推送 `main` 即触发重建）。

## 线上地址

- 首页：`https://cttctt.netlify.app/`
- 后台：`https://cttctt.netlify.app/btbtbt`
- 订阅：`https://cttctt.netlify.app/s/<token>` 或 `/api/v1/client/subscribe?token=<token>`

## Netlify 站点关键配置

- **Base directory**：`netlify-proxy`
- **Publish directory**：`public`
- **Build command**：`echo ready`（必须非空；留空时 Netlify 会跳过构建步骤而不打包 Edge Functions）
- **Visibility**：`Public`（Netlify 新版项目默认 Private 会对访客返回 401，必须在 Manage -> Who can see it 设为 Public）
- **可选环境变量**：`UPSTREAM`（默认 `https://sub.cttctt.com`，需要换上游时在 Netlify 环境变量里配置并重新部署即可，无需改代码）

## 关键实现细节（踩坑记录）

1. `netlify/edge-functions/proxy.js` 在转发上游请求时主动剥离 `accept-encoding`，防止浏览器带 `zstd` 导致 Cloudflare 上游返回 zstd 压缩体而 Deno `fetch()` 未解压，引发页面乱码。
2. 响应头剥离 `content-encoding` / `content-length`，交由 Netlify 边缘层重新做 `br`/`gzip` 压缩；`set-cookie` 使用 `getSetCookie()` 逐条去掉 `Domain`。
3. 仅对非订阅路径的 `text/html` / `application/json` 重写域名；订阅路径（`/s/`、`/api/v1/client/subscribe`）及 JS/图片等静态资源原样透传并保留客户端 `User-Agent` 及 `subscription-userinfo` 响应头。

## 子域失效更换步骤

1. 在 Netlify 项目 **Manage -> Name and address** 修改站点名获得新 `*.netlify.app` 地址；
2. 更新仓库根目录 `domains.json` 对应条目并访问 `https://purge.jsdelivr.net/gh/owenlsa/jumppage@main/domains.json` 刷新缓存。
