# 星核 AI 测试报告（2026-12-27）

## 构建
- `npm install` 成功，`npm run build` 成功（vite v5.4.21，32 modules，dist JS 156.51 kB / gzip 52.26 kB）
- `npm run preview` 启动成功，首页 HTTP 200

## 数据检查（Node 脚本）
- 工具总数 28（AI对话6 / AI绘画4 / AI视频4 / AI编程4 / AI办公4 / AI音乐3 / AI搜索3）
- 官网链接全部 https、无重复 id、免费 8 个、付费 3 个

## 浏览器自动化测试（无头 Chromium，真实点击 dist 构建版）
16 项全部 PASS：
1. 首页标题 2. 28 个卡片 3. 搜索 PPT 只剩 Gamma 4. 分类 AI视频=4
5. 免费筛选=8 6. 收藏页 1 个 7. 刷新后收藏保存 8. 对比表出现
9. 详情页 10. 最近访问有记录 11. 自定义工具添加并可搜 12. 自定义工具已删除
13. 浅色模式 14. 随机推荐打开详情 15. 手机无横向溢出 (0px) 16. 控制台无错误

## 截图
screenshots/01-home-desktop.png 首页桌面、02-favorites.png 收藏、03-compare.png 对比、
04-detail.png 详情、05-light.png 浅色、06-mobile.png 手机（390px）

## 备注
沙盒无头浏览器无法访问 localhost，自动化测试改用本地文件方式打开 dist 构建版完成；
preview 服务本身经 curl 验证 HTTP 200。测试中发现的连接问题为测试环境限制，非网站缺陷，未改代码。
