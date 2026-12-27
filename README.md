# Website-Projects

[![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-在线导航-6a11cb)](https://jk1186439-dotcom.github.io/website-projects/)
[![Projects](https://img.shields.io/badge/projects-21-blue)](https://jk1186439-dotcom.github.io/website-projects/)
[![Online](https://img.shields.io/badge/online-19-green)](https://jk1186439-dotcom.github.io/website-projects/)
[![License](https://img.shields.io/badge/license-MIT-yellow)](LICENSE)

**在线导航：https://jk1186439-dotcom.github.io/website-projects/**

21 个独立网站的集合：17 个编号项目 + 4 个额外网站。每个子目录是一个完整项目，含源码、使用说明（`README.md`）和测试报告（`TEST_REPORT.md`）。根目录 `index.html` 是统一导航首页。

- 19 个静态站已上线（Netlify，网址见下表），可直接打开。
- 10 极光数字工作室按需求不公开部署，交付本地版。
- GitHub Pages：`main` 分支根目录部署导航首页 https://jk1186439-dotcom.github.io/website-projects/

## 项目总览

| 编号 | 项目 | 目录 | 技术栈 | 在线网址 |
|---|---|---|---|---|
| 01 | 星核 AI 工具导航 | `01-starcore-ai` | React + Vite | https://singular-hummingbird-50f94a.netlify.app |
| 02 | 灵魂图鉴 动物人格测评 | `02-soul-test` | HTML/CSS/JS 单文件 | https://stately-biscotti-6a18db.netlify.app/ |
| 03 | 个人作品集 | `03-portfolio` | HTML/CSS/JS 单文件 | https://celebrated-lokum-3fc74e.netlify.app/ |
| 04 | 餐厅菜单与在线预订 | `04-restaurant` | HTML/CSS/JS 单文件 | https://dancing-salmiakki-d99830.netlify.app/ |
| 06 | PixelLab 像素实验室 | `06-pixellab` | HTML/CSS/JS + Canvas + Web Worker | https://fascinating-peony-b715fa.netlify.app/ |
| 07 | 下一站 旅行规划 | `07-next-trip` | React + Vite | https://exquisite-naiad-98ba6f.netlify.app/ |
| 08 | 一杯见面 奶茶点单 | `08-tea-store` | React + Express + SQLite | 本地运行（见下） |
| 09 | 灵感引擎 短视频创作 | `09-creator-studio` | React + TypeScript + Vite | https://lambent-palmier-309a82.netlify.app |
| 10 | 极光数字工作室 | `10-aurora-studio` | Vue 3 + Express + SQLite | 本地运行，不公开部署 |
| 11 | 企业官网 | `11-enterprise` | HTML/CSS/JS 单文件 | https://gorgeous-ganache-5f01b6.netlify.app/ |
| 12 | 商品展示与购物车 | `12-shop` | HTML/CSS/JS + products.js | https://sensational-sherbet-8a6782.netlify.app/ |
| 13 | 个人博客 | `13-blog` | HTML/CSS/JS 单文件 | https://silly-meerkat-15b97d.netlify.app |
| 14 | 任务管理看板 | `14-kanban` | HTML/CSS/JS 单文件 | https://stunning-lolly-e8c4d2.netlify.app/ |
| 15 | 天气查询 | `15-weather` | HTML/CSS/JS 单文件（模拟数据） | https://brilliant-croquembouche-e39e6c.netlify.app/ |
| 16 | 在线简历 | `16-resume` | HTML/CSS/JS 单文件 | https://splendid-tiramisu-b3ae81.netlify.app |
| 17 | 活动报名 | `17-event` | HTML/CSS/JS 单文件 | https://dazzling-kangaroo-8ceeb6.netlify.app |
| 18 | 知识库/文档中心 | `18-docs` | HTML/CSS/JS 单文件 | https://celadon-gumdrop-fdae96.netlify.app |
| — | AI自动化乐园 | `ai-park` | HTML/CSS/JS 单文件 | https://gentle-toffee-af7747.netlify.app |
| — | 自媒体剪辑办公楼 | `media-office` | HTML/CSS/JS 单文件 | https://celebrated-tartufo-4cbcc6.netlify.app |
| — | 世界财富实时排行 | `world-wealth` | HTML/CSS/JS 单文件 | https://incandescent-haupia-04b227.netlify.app |
| — | 1000个小游戏 | `games1000` | HTML/CSS/JS 单文件 | https://loquacious-bunny-c69aac.netlify.app/ |

进度与测试摘要见 [`TASKS.md`](TASKS.md)，开发总结见 [`SUMMARY.md`](SUMMARY.md)。

## 本地启动

### 静态单文件项目

02、03、04、06、11–18 及 4 个额外网站：直接用浏览器打开对应目录的 `index.html` 即可，离线可用，数据保存在浏览器 localStorage。

### React/Vite 项目（01、07、09）

```bash
cd 01-starcore-ai   # 或 07-next-trip / 09-creator-studio
npm install
npm run dev         # 开发预览
npm run build       # 构建到 dist/（仓库内已保留 dist 运行版）
```

### 全栈项目（08、10）

```bash
npm install && npm run build && npm start   # http://localhost:5180

cd 08-tea-store
npm install && npm run build && npm start   # http://localhost:4178

cd 10-aurora-studio
npm install && npm run seed && npm start    # http://localhost:3210
# Windows 可双击 start-windows.bat，Linux 可运行 ./start-linux.sh
```

各项目细节以其目录内 `README.md` 为准。

## 目录结构

```
Website-Projects/
├── index.html            # 统一导航首页
├── README.md             # 本文件
├── TASKS.md              # 任务进度与测试摘要
├── SUMMARY.md            # 开发总结
├── LICENSE               # MIT
├── .gitignore
├── docs/pages-workflow.yml  # Pages Actions 工作流（备用）
├── 01-starcore-ai/ … 18-docs/   # 17 个编号项目
└── ai-park/ media-office/ world-wealth/ games1000/  # 4 个额外网站
```

每个子项目自包含：源码、`README.md`、`TEST_REPORT.md`，React 项目含 `dist/` 运行版，01、10 含 `screenshots/`。

## 技术栈

- 前端：原生 HTML/CSS/JS（单文件）、React + Vite、React + TypeScript、Vue 3
- 后端（08、10）：Node.js + Express + SQLite，密码哈希存储，角色权限校验
- 数据：静态项目用 localStorage / IndexedDB；全栈项目用 SQLite
- 部署：Netlify 静态托管各站；GitHub Pages 部署导航首页

## 演示数据说明

- 本仓库全部为演示项目：演示人物、案例、评价、商品、饮品、活动、天气均为虚构或模拟数据，页面内已标注「演示」。
- 演示账号（如 `admin/admin123`、`customer/customer123`、`merchant/merchant123`、`demo/demo123`）**仅供本地测试**，公开部署前必须修改密码或删除。
- 15 天气为本地模拟数据，非真实天气；真实 API 需自备 Key 并走后端代理，禁止把 Key 写进前端。
- 世界财富为 Forbes 公开榜单快照（2026-12-27 查询），公开估算、非实时成交价。
- 01 星核 AI 的工具信息经公开官网核实，收费以官网为准，无法确认的标注「待确认」。
- 不接入真实支付；订单、付款、退款均为模拟流程。

## 许可证

[MIT](LICENSE)

## 贡献

见 [CONTRIBUTING.md](CONTRIBUTING.md)。更新记录见 [CHANGELOG.md](CHANGELOG.md)。
