// 初始化数据库与演示数据（启动服务时也会自动种子）
process.env.DB_PATH = process.env.DB_PATH || require('path').join(__dirname,'..','aurora.db');
require('../server');
console.log('数据库初始化完成，演示账号 admin/admin123、demo/demo123（仅本地测试）');
