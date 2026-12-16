# OA 待办审批工作台 (dsh-oa-approval-workbench)

DeepSeek Harness 插件：把 OA 待办审批工作台作为右侧栏标签页。

## 功能

- **待办列表**：通过本机数据服务（`http://127.0.0.1:18900`）列出 OA 待办流程，含 AI 预分析（分类、风险等级、建议动作、理由）
- **可编辑审批意见**：每条流程的意见框可修改并保存
- **AI 重新分析**：对单条流程输入追加问题，由当前会话模型结合表单字段、隐藏字段与全部流转意见重新分析，结果（风险/意见/理由）即时更新到卡片并持久化
- **一键打开流程**：弹出真实浏览器窗口，自动预填审批意见，保持打开供人工补填必填字段（如指定 OWNER/技术人员）后自行提交
- **试运行 / 真实提交**：单条或批量提交，先试运行验证再真实提交；提交成功自动标记并锁定，防止重复提交
- **实时刷新**：从 OA 重新抓取待办并自动合并分析，进度流式显示

## 前置条件（重要）

本插件是 UI 层，依赖以下本地环境：

1. **OA 数据服务**：在 DeepSeek Harness 会话中运行
   ```powershell
   cd playwright-setup
   $env:PLAYWRIGHT_BROWSERS_PATH = "$pwd\browsers"
   node fb-server.mjs   # 监听 127.0.0.1:18900
   ```
   服务未启动时插件面板会显示明确提示。
2. **OA 登录态**：`playwright-setup/oa-state.json`（首次或过期后运行 `oa-login-manual.mjs` 人工输入验证码重新登录）
3. **抓取/提交引擎**：`oa-fetch.mjs`、`oa-submit.mjs`、`oa-open.mjs`（与数据服务同目录）

数据服务的抓取与提交通过 Playwright 操作真实 OA 网页（oamobile.chinaws.net），需在能访问该内网系统的机器上运行。

## 安装

在 DeepSeek Harness 的 **Plugins → Discover** 页添加包含本插件的市场索引后一键安装；或 **Plugins → Add plugin** 直接指向本包目录。

## 使用

安装启用后，在右侧边栏打开「OA 待办审批工作台」标签：

1. 顶部「刷新待办」拉取最新数据
2. 逐条核对 AI 意见，可直接编辑或用「AI 重新分析」追问
3. 勾选后「试运行」验证，再「真实提交」；需要人工补填字段的流程用「一键打开流程」

## 风险提示

- 「真实提交」会在 OA 系统中实际执行审批操作，不可撤销，请先试运行
- 账号凭据与 OA 会话保存在本机（playwright-setup 目录），请勿外传

## License

MIT
