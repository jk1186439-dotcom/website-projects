# 极光数字工作室

个人数字服务接单网站：客户站 + 独立管理后台。高级黑白 + 蓝紫渐变设计，面向个人、大学生、自媒体创作者与小型商家。

## 功能

- **客户站**：品牌介绍、10 项服务展示、12 个原创演示案例（明确标注）、制作流程、价格说明、FAQ、立即咨询
- **自动报价**：基础价 × 套餐系数 + 额外页面，按设计难度、交付周期、修改次数、附加功能计算，逐项列明费用与计算过程，可导出 PDF 报价单（打印页保存为 PDF）；价格由管理后台设置，改价立即生效
- **客户系统**：注册/登录、选套餐、填需求、上传参考资料、提交订单、模拟支付、查进度（状态时间线）、提交修改意见、上传补充材料、下载交付文件
- **订单状态**：待确认 → 已确认 → 制作中 → 待验收 → 修改中 → 已完成 / 已取消，状态机校验，非法跳转拒绝
- **管理后台**：订单数、模拟营业额、待处理任务、订单趋势、服务销量；管理服务/价格、订单、客户、案例、优惠活动、首页内容、交付文件
- **支付**：模拟支付完整流程；微信/支付宝后端接口已预留（`/api/pay/wechat/create`、`/api/pay/alipay/create`），未配置商户信息时返回 501，不发起真实付款
- **安全**：bcrypt 密码哈希、令牌会话、角色权限、客户只能查看自己的订单与文件、上传格式与大小限制（≤20MB）、订单幂等防重复提交

## 技术架构

- 前端：Vue 3（本地 vendor 文件，无需联网 CDN）
- 后端：Node.js + Express
- 数据库：SQLite（Node 内置 `node:sqlite`，文件 `aurora.db`）
- 数据表：users / sessions / services / cases / promotions / contents / orders / order_events / files / feedback

## 启动

需要 Node.js 22+。

Windows：双击 `start-windows.bat`

Linux / macOS：

```bash
./start-linux.sh
# 或
npm install && npm run seed && npm start
```

打开 http://localhost:3210

## 测试账号（仅本地测试）

| 角色 | 用户名 | 密码 |
|---|---|---|
| 管理员 | admin | admin123 |
| 演示客户 | demo | demo123 |

正式使用前请修改默认密码（重新注册管理员或直接改数据库）。

## 测试

```bash
npm test
```

自动化验收 30 项，覆盖注册、报价、PDF 报价单、下单、模拟支付、管理员接单、上传交付、客户验收、错误密码、越权访问、重复提交、上传失败、异常状态、后台改价。结果见 `TEST_REPORT.md`。

## 目录

```
server.js            后端全部接口与报价逻辑
public/index.html    客户站 + 管理后台（Vue SPA）
scripts/seed.js      数据库初始化与演示数据
tests/api.test.js    自动化验收测试
screenshots/         页面截图
start-windows.bat    Windows 启动脚本
start-linux.sh       Linux 启动脚本
.env.example         环境变量示例
DEPLOY.md            Linux 服务器部署教程
```
