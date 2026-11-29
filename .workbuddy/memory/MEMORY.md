# firstanli 项目长期记忆

## 项目概况
- 初中信息科技教学创新案例智能生成与导出系统（Next.js 15 App Router + Tailwind 4 + React 19，TypeScript）。
- 四步向导：基础信息 → 教学灵感 → 6 Tab 精修工作区（基本信息表/单元规划/课时设计/PPT/任务单/专家预审）→ 规范导出中心。
- AI：6 个路由 `/api/ai/{generate-unit-plan,generate-lesson-design,generate-ppt-worksheet,expert-review,polish-title,rewrite-section}`，统一走 `lib/gemini.ts`（withRetry / parseAiJson / readJsonBody / extractApiErrorMessage）。**已改为 OpenAI 兼容协议**（底层 `fetch /v1/chat/completions`，`response_format: json_schema`），不再用 `@google/genai` 发请求；路由仍保留 Gemini 风格的 `generateContent` 调用签名，由 `AiClientLike` 适配层转换。
- 后台：`/admin` 登录（凭据 `lib/admin-auth.ts` 服务端常量，页面中不显示）+ 配置面板；配置存 `data/llm-config.json`（Docker 挂载 `/app/data`），读配置走 `lib/llm-config.ts`，`apiKey` 对前端只返回掩码（含 `…` 表示保留原值）。配置即时生效，无需重启。
- 默认模型：文本 `agnes-3.0-flash`、图片 `agnes-image-2.1-flash`、视频 `Agnes-Video-V2.0`；apihub 端点 `https://apihub.agnes-ai.com/v1`。该服务 `gemini-4-hydrogen` 不可用，视频模型在实测账号下返回 model_not_found。
- 导出：浏览器本地生成 docx（`docx`）/ pptx（`pptxgenjs`）/ JPG 结构图（canvas），`PrintPreviewModal` 走原生 `window.print()` 出 PDF。
- 持久化：localStorage key `chuzhong_it_case_workbench_v1`（内容）+ `..._ui_v1`（step/activeTab）。
- `output: 'standalone'`，源起 Google AI Studio 模板（`.env.example` 含 AI Studio 注释）。

## 约定 / 约束
- 中文注释与 UI 文案；用户偏好直接执行而非先给方案。
- 沙箱内 **不要跑 `next build` 或 `next dev`**：两者都会清理 `.next/standalone`，触发 safe-delete 钩子的 BULK_CONFIRM（关沙箱也无效）。验证用 `npx tsc --noEmit` + `npx eslint .`；需要 HTTP 端到端验证时用 `docker build` + `docker run` 起独立验证容器（构建在容器内完成，不碰宿主机 `.next`），测完 `docker rm -f` 清理。
- ESLint 启用 `react-hooks/refs` 新规则：禁止渲染期间写 `ref.current`，须放进 `useEffect`。
- `isPlainObject` / `isXxx` 类型守卫集中在 `lib/ai-validate.ts`；路由入参用 `readJsonBody(req, validate)` 校验。

## 已知待办 / 可继续优化
- 仓库同时存在 `bun.lock` 与 `package-lock.json`（双锁文件），建议用户决定保留哪一个。
- `firebase-tools` 在 devDependencies 中，项目实际使用 standalone 输出，可能可移除以加速安装。
- 导出中心"提交前核对清单"勾选状态未持久化，切页即重置。
- 上一轮 + 本轮改动均未 git commit（工作区有大量未提交修改）。
