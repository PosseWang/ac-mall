# 企业内部福利商城

基于 Vue 3 + Express.js + SQLite 的企业内部福利商城系统

## 项目结构

```
InternalMall-main/
├── spec/                   # 项目规格文档
│   ├── Me2AI/             # 人类维护的设计文档
│   │   ├── 需求描述.md
│   │   ├── 技术约束.md
│   │   └── 任务规划.md
│   └── AI2AI/             # AI维护的架构文档
│       ├── 前端架构信息.md
│       ├── 后端架构信息.md
│       └── 协议和数据.md
├── backend/               # 后端服务
│   ├── src/
│   │   ├── config/       # 配置文件
│   │   ├── middleware/   # 中间件
│   │   ├── utils/        # 工具函数
│   │   ├── scripts/      # 脚本文件
│   │   ├── app.js        # Express应用
│   │   └── server.js     # 服务器入口
│   ├── database/         # SQLite数据库
│   ├── uploads/          # 上传文件目录
│   └── package.json
└── frontend/             # 前端应用
    ├── src/
    │   ├── api/          # API接口
    │   ├── utils/        # 工具函数
    │   ├── router/       # 路由配置
    │   ├── views/        # 页面组件
    │   ├── App.vue       # 根组件
    │   └── main.js       # 入口文件
    └── package.json
```

## 技术栈

### 前端
- Vue 3 (Composition API)
- Vue Router (路由管理)
- Pinia (状态管理)
- Element Plus (UI组件库)
- Axios (HTTP客户端)
- Vite (构建工具)

### 后端
- Node.js + Express.js
- SQLite (数据库)
- JWT (身份认证)
- bcryptjs (密码加密)
- multer (文件上传)

## 快速开始

### 1. 初始化数据库
```bash
cd backend
npm install
npm run init-db
```

### 2. 启动后端服务
```bash
cd backend
npm run dev
# 服务运行在 http://localhost:3000
```

### 3. 启动前端服务
```bash
cd frontend
npm install
npm run dev
# 服务运行在 http://localhost:5173
```

## 测试账号

### 用户账号
- 账号1：user1 / password1（积分：100）
- 账号2：user2 / password2（积分：200）
- 账号3：user3 / password3（积分：150）

### 管理员账号
- 账号：admin / admin123

## API接口

### 测试接口
- `GET /api/health` - 健康检查
- `GET /api/test/database` - 数据库连接测试

## 开发进度

- [x] 项目初始化和基础环境搭建
- [x] 数据库设计和初始化
- [x] 服务连通性测试
- [ ] 用户登录功能
- [ ] 管理员登录功能
- [ ] 商品管理功能
- [ ] 购物车功能
- [ ] 订单管理功能

## 开发规范

本项目采用双层Spec驱动的AICoding开发方式：
- Me2AI：人类维护设计意图和技术约束
- AI2AI：AI维护代码状态的结构化总结

详见 `spec/` 目录下的文档。
