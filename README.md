# 企业级智能机房资产电力监控系统

基于 React + Express + MySQL 的机房资产电力监控系统，支持服务器拖拽上架、电力实时计算、SQL事务保证电力安全。

## 技术栈

- **前端**: React 18 + TypeScript + Vite + TailwindCSS + Zustand
- **后端**: Express.js + TypeScript + MySQL2
- **数据库**: MySQL 8.0
- **特性**: SQL事务保证上架安全性、拖拽式交互、实时电力监控

## 功能特性

- ✅ 机柜拓扑可视化，展示每台机柜的U位占用和功率负载
- ✅ 服务器拖拽式上架，支持精确到U位的放置
- ✅ **SQL事务保证电力安全**：上架时自动计算总功率，超过8000W自动回滚
- ✅ 实时电力监控，显示每台机柜的已用功率、剩余容量、散热功耗
- ✅ 超载告警系统，明确提示超载数值
- ✅ 服务器下架功能
- ✅ 整体机房统计仪表盘

## 数据库配置

### 1. 创建数据库

```sql
CREATE DATABASE datacenter_monitor CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 2. 配置环境变量

编辑 `.env` 文件，配置数据库连接信息：

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=datacenter_monitor
PORT=3001
```

### 3. 运行数据库迁移

```bash
npx tsx api/scripts/migrate.ts
```

迁移脚本会自动创建表结构并插入初始数据：
- 8个机柜（A01-A04, B01-B04），每台额定功率8000W
- 10台预装服务器
- 8台待上架服务器

## 启动项目

```bash
# 安装依赖
npm install

# 启动开发服务器（前端+后端）
npm run dev

# 仅启动前端
npm run client:dev

# 仅启动后端
npm run server:dev
```

## 核心业务逻辑

### 服务器上架流程（事务保护）

1. 前端拖拽服务器到目标机柜U位
2. 后端开启MySQL事务
3. 更新服务器位置信息
4. 计算目标机柜总功率
5. **关键校验**: 如果总功率 > 8000W → 回滚事务，返回超载错误
6. 如果总功率 ≤ 8000W → 提交事务，返回成功

### 电力计算公式

- 机柜总功率 = Σ(所有已上架服务器的 power_watts)
- 机柜散热功耗 = Σ(所有已上架服务器的 heat_watts)
- 剩余功率 = 额定容量 - 已用功率

## API 接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/racks` | 获取所有机柜信息（含服务器列表和电力数据） |
| GET | `/api/servers/unassigned` | 获取待上架服务器列表 |
| POST | `/api/servers/:id/mount` | 服务器上架（含事务和电力校验） |
| POST | `/api/servers/:id/unmount` | 服务器下架 |
| GET | `/api/stats` | 获取机房整体统计数据 |

## 项目结构

```
├── api/                    # 后端代码
│   ├── config/            # 配置文件（数据库连接等）
│   ├── controllers/       # API控制器
│   ├── routes/            # 路由定义
│   ├── services/          # 业务逻辑（PowerCalcService, MountService）
│   └── scripts/           # 脚本（数据库迁移）
├── migrations/            # SQL迁移文件
├── src/                   # 前端代码
│   ├── components/        # React组件
│   ├── store/             # Zustand状态管理
│   ├── types/             # TypeScript类型定义
│   └── pages/             # 页面组件
└── .env                   # 环境变量配置
```
