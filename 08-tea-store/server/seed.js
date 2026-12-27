const { db } = require('./db');
console.log('products', db.prepare('SELECT COUNT(*) c FROM products').get().c);
console.log('users', db.prepare('SELECT username,role FROM users').all());
console.log('coupons', db.prepare('SELECT code,title FROM coupons').all());
