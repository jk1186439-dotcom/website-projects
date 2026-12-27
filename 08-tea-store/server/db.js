const { DatabaseSync } = require('node:sqlite');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const DB_PATH = process.env.TEA_DB || path.join(__dirname, '..', 'data', 'tea.db');
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;');

function hashPassword(pw) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(pw, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}
function verifyPassword(pw, stored) {
  const [salt, hash] = String(stored || '').split(':');
  if (!salt || !hash) return false;
  const calc = crypto.scryptSync(pw, salt, 64);
  return crypto.timingSafeEqual(calc, Buffer.from(hash, 'hex'));
}

const CATEGORIES = ['人气推荐', '鲜果茶', '奶茶', '咖啡', '纯茶'];
// name, category, price, desc, color, emoji-free icon letter, stock, sales seed
const DRINKS = [
  ['见面第一杯·珍珠奶茶','人气推荐',16,'现煮黑糖珍珠配丝滑奶茶，招牌必点','#c98a4b','珍',60,1280],
  ['云朵奶盖乌龙','人气推荐',18,'咸香奶盖盖在清香乌龙上','#e8cfa0','云',50,986],
  ['青提茉莉冰茶','人气推荐',19,'阳光青提果肉加茉莉花茶，清爽爆汁','#a8d08d','提',45,874],
  ['杨枝甘露杯','人气推荐',21,'芒果、西柚、椰浆层层分明','#f2b04e','芒',40,763],
  ['草莓啵啵牛乳','人气推荐',20,'新鲜草莓捣泥配脆啵啵','#f28b9b','莓',42,701],
  ['西瓜椰椰冰','鲜果茶',17,'现切西瓜汁加椰子水','#ef7d7d','瓜',55,512],
  ['百香果双响炮','鲜果茶',16,'百香果、珍珠、椰果双重口感','#f0a13c','百',58,498],
  ['柠檬小青柑','鲜果茶',15,'香水柠檬手打，小青柑回甘','#c9d66b','柠',65,466],
  ['葡萄冻冻茶','鲜果茶',19,'巨峰葡萄果肉加茶冻','#9b7ec8','葡',38,431],
  ['橙香四季春','鲜果茶',16,'鲜橙片配四季春茶底','#f59a4e','橙',52,389],
  ['蜜桃乌龙冰茶','鲜果茶',17,'水蜜桃果肉，乌龙茶香','#f4a9a0','桃',48,377],
  ['芋泥波波奶茶','奶茶',19,'手捣芋泥挂壁，波波有嚼劲','#b79ad6','芋',44,655],
  ['黑糖脏脏茶','奶茶',18,'黑糖挂壁虎纹，鲜牛乳打底','#8a5a3b','黑',50,612],
  ['抹茶珍珠牛乳','奶茶',20,'宇治抹茶粉现打，微苦回甘','#7fae6e','抹',40,540],
  ['桂花酒酿奶茶','奶茶',18,'桂花蜜加酒酿，秋日限定感','#e3b959','桂',36,402],
  ['生椰拿铁','咖啡',19,'椰浆与浓缩的经典搭配','#a67c52','椰',60,823],
  ['焦糖海盐拿铁','咖啡',20,'焦糖酱加一撮海盐，甜咸平衡','#c98a4b','焦',55,690],
  ['橙C美式','咖啡',17,'鲜橙汁撞冰美式，清醒一整天','#e8843c','橙',58,644],
  ['桂花冰美式','咖啡',16,'桂花蜜打底的美式','#d9a441','桂',50,388],
  ['茉莉雪芽纯茶','纯茶',12,'高山茉莉，冷泡更清甜','#b5c99a','茉',80,356],
  ['鸭屎香单丛','纯茶',14,'潮州单丛，兰花香明显','#8fae7a','单',70,331],
  ['大红袍岩茶','纯茶',15,'武夷岩韵，炭火香','#9c6644','袍',65,298],
  ['白桃乌龙纯茶','纯茶',13,'白桃香气轻盈不腻','#f0c4b8','白',75,342],
  ['栀子绿茶','纯茶',12,'栀子花窨制绿茶','#a3c585','栀',72,287],
  ['凤梨百香绿','鲜果茶',18,'凤梨果肉加百香果，酸甜明亮','#eec25e','凤',46,365],
];

function init() {
  db.exec(`
  CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, username TEXT UNIQUE, password TEXT, role TEXT, nickname TEXT);
  CREATE TABLE IF NOT EXISTS products(id INTEGER PRIMARY KEY, name TEXT, category TEXT, price REAL, description TEXT, color TEXT, icon TEXT, stock INTEGER, on_sale INTEGER DEFAULT 1, sales INTEGER DEFAULT 0);
  CREATE TABLE IF NOT EXISTS coupons(id INTEGER PRIMARY KEY, code TEXT UNIQUE, title TEXT, type TEXT, value REAL, min_spend REAL, active INTEGER DEFAULT 1);
  CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY, pickup_no TEXT, customer_name TEXT, phone TEXT, status TEXT, total REAL, discount REAL, payable REAL, coupon_code TEXT, client_token TEXT UNIQUE, note TEXT, created_at TEXT, paid_at TEXT, refunded INTEGER DEFAULT 0);
  CREATE TABLE IF NOT EXISTS order_items(id INTEGER PRIMARY KEY, order_id INTEGER, product_id INTEGER, name TEXT, size TEXT, ice TEXT, sugar TEXT, toppings TEXT, unit_price REAL, qty INTEGER, note TEXT);
  `);
  const uc = db.prepare('SELECT COUNT(*) c FROM users').get().c;
  if (!uc) {
    const ins = db.prepare('INSERT INTO users(username,password,role,nickname) VALUES(?,?,?,?)');
    ins.run('customer', hashPassword('customer123'), 'customer', '演示顾客');
    ins.run('merchant', hashPassword('merchant123'), 'merchant', '店长');
  }
  const pc = db.prepare('SELECT COUNT(*) c FROM products').get().c;
  if (!pc) {
    const ins = db.prepare('INSERT INTO products(name,category,price,description,color,icon,stock,sales) VALUES(?,?,?,?,?,?,?,?)');
    DRINKS.forEach(d => ins.run(...d));
  }
  const cc = db.prepare('SELECT COUNT(*) c FROM coupons').get().c;
  if (!cc) {
    const ins = db.prepare('INSERT INTO coupons(code,title,type,value,min_spend) VALUES(?,?,?,?,?)');
    ins.run('NEW5', '新人立减5元', 'fixed', 5, 20);
    ins.run('TEA88', '全场88折', 'percent', 0.88, 30);
    ins.run('FREE3', '满15减3', 'fixed', 3, 15);
  }
}
init();
module.exports = { db, hashPassword, verifyPassword, CATEGORIES, DB_PATH };
