# Linux 服务器部署教程

> 本项目未公开部署、未购买域名/服务器。以下为自行部署时的参考步骤。

## 1. 环境

- Linux 服务器（Ubuntu 22.04+ 等），Node.js 22+，可选 Nginx

## 2. 上传与安装

```bash
unzip 10-aurora-studio.zip
cd 10-aurora-studio
cp .env.example .env   # 按需修改 PORT 等
npm install --omit=dev
node scripts/seed.js
```

## 3. 进程守护（pm2 示例）

```bash
npm install -g pm2
PORT=3210 pm2 start server.js --name aurora-studio
pm2 save && pm2 startup
```

## 4. Nginx 反向代理（示例）

```nginx
server {
    listen 80;
    server_name your-domain.example;
    client_max_body_size 25m;
    location / {
        proxy_pass http://127.0.0.1:3210;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

配置 HTTPS 建议使用 certbot 申请免费证书。

## 5. 上线前必做

- 修改默认管理员密码（admin/admin123 仅供本地测试）
- 备份 `aurora.db`、`uploads/`、`deliveries/`
- 如需真实收款：申请微信支付/支付宝商户号后，在 `.env` 填入配置并实现 `server.js` 中预留的支付接口签名与回调验签，未配置前系统不会发起真实付款
