# 任务管理看板（14-kanban）

类似 Trello 的本地任务看板，直接双击 `index.html` 即可运行，无需服务器、无需联网。

## 功能
- 三列看板：待办 / 进行中 / 已完成，空列有占位提示
- 新建任务：标题、描述、优先级、状态、截止日期、标签（逗号分隔）
- 点击卡片或「编辑」修改全部信息；删除前二次确认
- 拖拽卡片在三列间移动（带视觉反馈）；每张卡也有「移动到」按钮，移动端可用
- 筛选：优先级 / 标签 / 截止日期（已逾期、今天到期、7天内、无截止日期）
- 搜索：标题和描述
- 统计区：总任务、待办、进行中、已完成、已逾期
- 高/中/低优先级不同颜色边框与徽标；逾期日期红色提示
- 数据保存在浏览器 localStorage（键 `kanban-v1`），刷新不丢失
- 首次打开带 5 条标注「演示」的示例任务，可直接删除

## 数据结构
```js
Task { id, title, desc, priority: 'high|medium|low',
       status: 'todo|doing|done', due: 'YYYY-MM-DD'|'',
       tags: [string], createdAt, updatedAt }
```
结构清晰，后续接后端时把 localStorage 读写换成 API 调用即可。

## 启动
双击 `index.html`，或 `python3 -m http.server` 后打开对应地址。
