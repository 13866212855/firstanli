# firstanli — 初中信息科技教学创新案例智能生成与导出系统

面向初中信息科技教师的教学创新案例工作台：按向导填写基础信息 → 输入教学灵感 → 在六个 Tab 中精修 AI 生成内容 → 按规范导出全套申报材料。

## 主要功能

- **基础信息**：填写教师、学校、学科等基本信息，支持标题润色。
- **教学灵感**：录入案例主题与灵感要点，支持一键扩写。
- **精修工作区（6 Tab）**：基本信息表、单元整体规划、课时教学设计、课时教学课件、学习任务单、AI 专家预审；任意段落可调用 AI 重写，专家预审会对 5 条一票否决红线与 100 分细则进行核查，材料改动后自动标记为"需重新预审"。
- **规范导出中心**：导出 Word（`.docx`）、PPT（`.pptx`）、结构图（JPG），以及通过打印预览生成 PDF。

技术栈：Next.js 15 App Router + React 19 + TypeScript + Tailwind CSS 4。AI 能力由服务端路由 `/api/ai/*` 统一调用；编辑内容保存在浏览器 `localStorage`（内容键 `chuzhong_it_case_workbench_v1`，界面位置键 `chuzhong_it_case_workbench_ui_v1`）。

## 本地运行

环境要求：Node.js 22（推荐）、npm 10+。

```bash
cp .env.example .env.local
# 编辑 .env.local，填入 GEMINI_API_KEY
npm install --legacy-peer-deps
npm run dev
```

浏览器打开 <http://localhost:3000>。

常用命令：

| 命令 | 作用 |
|---|---|
| `npm run dev` | 开发模式 |
| `npm run build` | 生产构建 |
| `npm run start` | 启动生产服务 |
| `npm run lint` | 代码检查 |

> 生产构建请在自己的终端执行，避免在受限沙箱中运行。

## Docker 部署

镜像名与容器名均为 `firstanli`，宿主机端口 `7903`，容器内端口 `3000`；数据目录为 `D:\docker\firstanli\data`（容器内 `/app/data`），远程为 `/bak/docker/firstanli/data`。

### 前置条件

- Docker Desktop 已启动。
- 项目根目录必须存在 `package-lock.json`。构建采用**多阶段方案**，依赖按锁文件以 `npm ci --legacy-peer-deps` 精确安装，运行镜像只包含 standalone 产物，无需完整 `node_modules`。
- 若删除过锁文件，必须先执行 `npm install --legacy-peer-deps --package-lock-only` 重新生成（**必须带 `--legacy-peer-deps`**，否则 ajv@6 / ajv@8 等 peer 依赖并存会导致 `npm ci` 校验失败），再运行部署脚本。

### 一键部署

| 脚本 | 用途 |
|---|---|
| `redeploy.bat` | 本地部署：检查 Docker 与锁文件 → 构建镜像（失败自动重试一次）→ 停止旧容器 → 准备数据目录 → 启动新容器 → 校验容器状态与 `http://localhost:7903` 的 HTTP 200 |
| `upload2remote.bat` | 远程部署：本地构建并导出 tar → scp 上传至 `172.29.173.42` → 远程 `docker load` → 准备数据目录与权限 → 在 `mynet` 网络启动容器并暴露 `7903` 端口 |

远程部署要求本机已安装 OpenSSH 客户端，且可访问远程服务器。

### 构建文件说明

- `Dockerfile`：生产级多阶段构建定义（构建阶段 + 运行阶段）。
- `Dockerbak.txt`：与 `Dockerfile` 内容完全一致的备份副本。
- `.dockerignore`：排除缓存、依赖、脚本、文档及敏感环境变量，缩小构建上下文。

## 环境变量

| 变量 | 必填 | 说明 |
|---|---|---|
| `GEMINI_API_KEY` | 是 | Gemini API 密钥，供 `/api/ai/*` 服务端路由使用 |
| `GEMINI_MODEL` | 否 | 覆盖默认模型 |
| `APP_URL` | 否 | 应用对外地址 |

未配置 `GEMINI_API_KEY` 时，AI 生成相关功能会返回错误提示，本地编辑与导出功能不受影响。
