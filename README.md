# Service Jump Page

基于 **GitHub Pages + jsDelivr** 的静态多线路测活发布页。自动并行检测候选入口的连通性与延迟，并跳转到最快可用的地址。

## 线上地址

- **发布页（永久入口）**：`https://owenlsa.github.io/jumppage/`
- **带路径跳转**：`https://owenlsa.github.io/jumppage/?path=/your-path`（仅允许站内相对路径，透传到目标域名后）
- **动态线路清单（CDN）**：
  - 主：`https://gcore.jsdelivr.net/gh/owenlsa/jumppage@main/domains.json`
  - 备：`https://cdn.jsdelivr.net/gh/owenlsa/jumppage@main/domains.json`

## 工作原理

1. **页面壳与配置分离**：jsDelivr 对 `.html` 文件强制返回 `text/plain` + `nosniff`，无法直接渲染 HTML，因此将 `index.html` 托管在 GitHub Pages，运行时从 `gcore.jsdelivr.net` 拉取 `domains.json`（JSON/JS/CSS 正常可用且带 CORS 头）。
2. **多级配置回退**：加载顺序为 `gcore.jsdelivr.net` -> `cdn.jsdelivr.net` -> 同域 `./domains.json` -> `index.html` 内置 `FALLBACK` 清单。
3. **无 CORS 测活**：对每条线路并行使用 `new Image()` 加载 `probe` 指定的静态图片（默认 `/logo.png`，超时 4.5s），无需目标站配置 `Access-Control-Allow-Origin`，最先 `onload` 成功的线路触发 `location.replace()` 自动跳转。
4. **手动兜底**：页面提供「重新测活」「取消自动跳转」按钮及全部线路的直达链接。

## 日常维护

### 1. 修改或新增入口线路

直接编辑仓库根目录的 `domains.json` 并提交到 `main` 分支：

- `entries[].name`：页面展示的线路名称
- `entries[].url`：目标入口域名（不含尾部 `/`）
- `entries[].probe`：用于 `Image` 测活的静态图片路径（默认 `/logo.png`）

如需同步更新离线兜底列表，可一并修改 `index.html` 中的 `FALLBACK.entries`。

### 2. 立即刷新 jsDelivr 缓存

提交 `domains.json` 后，jsDelivr 默认有短暂缓存。如需立刻全球生效，浏览器打开一次以下地址手动清缓存：

- `https://purge.jsdelivr.net/gh/owenlsa/jumppage@main/domains.json`

### 3. 页面部署

仓库在 **Settings -> Pages** 中配置为 `Deploy from a branch` -> `main` -> `/ (root)`。每次提交 `index.html` 后，GitHub Pages 通常在 30-60 秒内自动完成重建上线。
