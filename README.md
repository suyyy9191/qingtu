# 青途 QINGTU · 个人成长知识库

<img src="assets/logo.png" width="88" alt="青途 logo">

> 把大学四年，长成一张看得见的图。

## ⬇ 下载 Windows 版

**[下载青途 Windows 安装包（约 1 MB）](https://github.com/suyyy9191/qingtu/releases/latest/download/QingTu-Setup.exe)**

双击运行即可，不需要 Python、Node.js、数据库或服务器，也不需要管理员权限。

- 自动安装到 `D:\QingTu`；没有 D 盘时安装到当前用户目录
- 自动创建桌面快捷方式「青途 Windows 版」
- 事件、附件保存在安装目录的 `青途用户数据` 中
- 首次运行如遇 Windows SmartScreen，点击「更多信息 → 仍要运行」即可
- 不想安装？直接使用 [网页版](https://suyyy9191.github.io/qingtu/)，功能一致

安装说明页：[download.html](download.html)

---

青途是一款面向在校大学生的个人成长知识沉淀与可视化管理工具。课程、竞赛、科研、实习、学生工作、荣誉、技能与生活经历统一收进一个知识库，自动生成成长总表、鱼骨图、能力网格、雷达图、热力图与关系网络。

这是一个**纯前端、本地优先**的应用：不需要后端、不需要构建、不需要注册。所有用户数据保存在各自浏览器或本地安装目录中。

## 在线预览

**https://suyyy9191.github.io/qingtu/**

GitHub 仓库：https://github.com/suyyy9191/qingtu

![总览](docs/dashboard.png)

## 功能

- **8 大分类**：学业课程、学科竞赛、科研项目、实习实践、学生工作、荣誉奖项、技能证书、生活成长
- 动态字段、自定义分类、Markdown 复盘、附件、星标、能力标签、两级标签
- **回收站**：移入回收站不等于删除；恢复、彻底删除、清空，才真正释放附件与链接
- **成长总表**：筛选、排序、列设置、选中导出；内置综测加分表、简历经历表、入党评优材料表
- **导出**：Excel（零依赖 OOXML）、CSV、Markdown、打印/PDF、高清 PNG 图表
- **可视化**：时间线鱼骨图、能力网格、五维雷达、日历热力图、成长仪表盘
- **关系网络**：事件双向链接、标签节点、拖拽缩放、邻居高亮
- **AI 助手**：本地规则引擎问答、学期总结、STAR 改写；可选接入 OpenAI 兼容接口
- **目标管理**：自动匹配经历或手动追踪，生成学期达成报告
- **OCR**：证书文字智能解析（离线粘贴文字）；可选浏览器内 Tesseract.js 图片识别
- 深色模式、移动端适配、本地 JSON 备份/恢复

![时间线鱼骨图](docs/fishbone.png)

![能力网格](docs/matrix.png)

![关系网络](docs/graph.png)

## 快速开始

### Windows 用户（推荐）

下载并双击安装包即可，见上方「下载 Windows 版」。不需要 Python、Node.js 或任何配置。

### 网页版 / 开发者

直接打开 `index.html` 即可；也可以使用任意静态服务器，例如：

```bash
npx serve .
# 访问终端提示的地址
```

也可以使用 VS Code Live Server。不要用 `file://` 打开后录入正式数据，换成网址访问数据会更稳定。

## 部署到 GitHub Pages

1. 把本仓库推送到 GitHub；
2. 仓库 **Settings → Pages**；
3. **Build and deployment → Source** 选择 **Deploy from a branch**；
4. Branch 选择 `main`，目录选 `/ (root)`；
5. 保存，等待 GitHub Actions/Pages 完成部署；
6. 访问 `https://<用户名>.github.io/<仓库名>/`。

本仓库已包含 `.nojekyll`，无需构建步骤。绑定自定义域名时，在 Pages 设置里填写域名，并按提示配置 DNS；HTTPS 会自动签发。

## 数据说明

- 事件、附件、目标保存在浏览器 **IndexedDB** 中，不经过服务器；
- 每个用户的数据相互独立，换浏览器或清除站点数据会看不到原记录；
- 「设置 → 数据与备份」可导出完整 JSON（含附件）、Markdown 全库，或导入备份；
- 如果要做注册账号、云端同步、多设备使用，需要额外后端服务（PostgreSQL + 对象存储 + 登录鉴权）。

## 技术栈

- 原生 HTML / CSS / JavaScript，无框架、无构建步骤；
- 图表全部手写 SVG / HTML，可导出 PNG；
- Excel 导出为自实现的 OOXML + ZIP 写入器；
- 可选：Tesseract.js（OCR）、OpenAI 兼容接口（AI 增强）。

## 目录

```text
.
├─ index.html
├─ assets/
│  ├─ css/
│  └─ js/
├─ docs/            # README 截图
└─ .nojekyll
```

## 说明

示例数据为虚构人物「林知远」，仅用于展示功能；首次打开可自动载入示例数据，也可以在设置中清空后开始记录自己的大学。
