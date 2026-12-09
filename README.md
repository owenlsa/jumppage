# Service Jump Page

基于 **GitHub Pages + jsDelivr** 的静态多线路测活发布页，同时备份了 Cloudflare Pages 反代源码（`cf-pages-proxy/`）。

## 线上地址

- **发布页（永久入口）**：`https://owenlsa.github.io/jumppage/`
- **带路径跳转**：`https://owenlsa.github.io/jumppage/?path=/your-path`（仅允许站内相对路径，透传到目标域名后）
- **动态线路清单（CDN）**：
  - 同域优先：`https://owenlsa.github.io/jumppage/domains.json`
  - 备 1：`https://cdn.jsdelivr.net/gh/owenlsa/jumppage@main/domains.json`
  - 备 2：`https://gcore.jsdelivr.net/gh/owenlsa/jumppage@main/domains.json`

## 工作原理

1. **页面壳与配置分离**：jsDelivr 对 `.html` 文件强制返回 `text/plain` + `nosniff`，无法直接渲染 HTML，因此将 `index.html` 托管在 GitHub Pages，运行时按同域 `./domains.json` -> `cdn.jsdelivr.net` -> `gcore.jsdelivr.net` -> 内置 `FALLBACK` 的顺序加载线路清单。
2. **无 CORS 测活**：对每条线路并行使用 `new Image()` 加载 `probe` 指定的静态图片（默认 `/logo.png`，超时 4.5s），无需目标站配置 `Access-Control-Allow-Origin`，最先 `onload` 成功的线路触发 `location.replace()` 自动跳转。
3. **手动兜底**：页面提供「重新测活」「取消自动跳转」按钮及全部线路的直达链接。

## 日常维护

### 1. 修改或新增入口线路

直接编辑仓库根目录的 `domains.json` 并提交到 `main` 分支：

- `entries[].name`：页面展示的线路名称
- `entries[].url`：目标入口域名（不含尾部 `/`）
- `entries[].probe`：用于 `Image` 测活的静态图片路径（默认 `/logo.png`）

如需同步更新离线兜底列表，可一并修改 `index.html` 中的 `FALLBACK.entries`。

### 2. 立即刷新 jsDelivr 缓存

提交 `domains.json` 后，如需手动刷新 jsDelivr 缓存，浏览器打开一次以下地址：

- `https://purge.jsdelivr.net/gh/owenlsa/jumppage@main/domains.json`

### 3. Cloudflare Pages 反代备份（`cf-pages-proxy/`）

目录包含 `_worker.js` 和 `index.html`，用于 Cloudflare Pages Direct Upload 反代（当前线上实例为 `https://cttctt.pages.dev`）：

- 默认上游 `DEFAULT_UPSTREAM` 指向 `https://sub.cttctt.com`；如需切换上游，无需改代码，在 Cloudflare Pages 项目 **Settings -> Variables and Secrets** 中添加生产变量 `UPSTREAM=https://新上游域名` 并重新部署即可。
- 仅对非订阅路径的 `text/html` / `application/json` 做域名重写；JS/图片/字体等静态资源与订阅路径（`/api/v1/client/subscribe`、`/s/`）均原样流式透传并保留客户端 `User-Agent` 及订阅响应头。
- 如当前 `pages.dev` 子域失效：将 `cf-pages-proxy/` 内的两个文件打成 ZIP，在 Cloudflare **Workers & Pages -> 创建 -> Pages -> Direct Upload** 新建项目上传部署，再更新 `domains.json` 即可。

### 4. 页面部署

仓库在 **Settings -> Pages** 中配置为 `Deploy from a branch` -> `main` -> `/ (root)`。每次提交 `index.html` 后，GitHub Pages 通常在 30-60 秒内自动完成重建上线。
