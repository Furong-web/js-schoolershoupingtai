# 在线笔记系统（Online Notes System）

基于 Node.js + Express + MySQL 的在线笔记平台：注册登录、笔记增删改查、收藏、评论、点赞、手写笔记（Canvas）与 PWA 支持。

> 本项目已做脱敏处理：仓库中**不包含**真实数据库密码、JWT/Session 密钥或个人账号，只保留占位符与配置模板。

---

## 一、目录结构

```
js-schoolershoupingtai/
├─ app.js                 # Express 入口
├─ config/db.js           # MySQL 连接池（从环境变量读取）
├─ routes/                # 用户、笔记路由
├─ controllers/           # 控制器
├─ models/                # 数据访问层
├─ services/              # 审核服务
├─ utils/                 # 鉴权、Token、响应工具
├─ views/                 # 页面模板
├─ public/                # CSS / JS / PWA 资源
├─ db.sql                 # 数据库建表脚本
├─ .env.example           # 环境变量模板
└─ docs/项目说明书.md      # 详细功能与接口说明
```

---

## 二、本地运行

### 1. 环境要求
- Node.js ≥ 14
- MySQL ≥ 5.7

### 2. 安装依赖
```bash
cd js-schoolershoupingtai
npm install
```

### 3. 初始化数据库
```bash
mysql -u root -p < db.sql
```

脚本会创建 `note_system` 数据库和所需表（users / notes / favorites / comments / likes / resources / permissions / audit_logs）。

### 4. 配置环境变量
复制 `.env.example` 为 `.env`：

```bash
cp .env.example .env      # Windows 可用：copy .env.example .env
```

按本机情况修改：

```ini
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=你的MySQL密码
DB_NAME=note_system
JWT_SECRET=自己生成的随机字符串
SESSION_SECRET=另一个随机字符串
PORT=3000
```

> `.env` 已被 `.gitignore` 忽略，不会被提交。不要使用示例里的占位密钥。

### 5. 启动
```bash
npm start
```

浏览器访问 <http://localhost:3000>。

### 6. 账号
仓库中不含任何真实账号。打开 `/register` 自行注册即可。
如需管理员权限，注册后在数据库中把该用户的 `role` 改为 `admin`。

---

## 三、PWA 安装

- Android / Chrome：右上角菜单 → 「添加到主屏幕」或「安装应用」
- iPhone / iPad：Safari 分享按钮 → 「添加到主屏幕」

---

## 四、安全说明

- 数据库密码、JWT 密钥、Session 密钥均通过环境变量读取，代码里只有占位符。
- 用户密码使用 `bcryptjs` 加密存储。
- 如需部署到公网，请务必修改 `JWT_SECRET` / `SESSION_SECRET`，并使用 HTTPS。

详细功能、表结构和接口列表见 `docs/项目说明书.md`。
