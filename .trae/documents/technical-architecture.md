## 1. 架构设计

```mermaid
graph TB
    subgraph "前端层"
        A["React + Vite + TailwindCSS"]
        A1["机房拓扑可视化"]
        A2["拖拽交互引擎"]
        A3["电力监控仪表盘"]
    end
    subgraph "后端层"
        B["Express.js + TypeScript"]
        B1["资产管理Controller"]
        B2["上架事务Service"]
        B3["电力计算Service"]
    end
    subgraph "数据层"
        C["MySQL 8.0"]
        C1["racks表"]
        C2["servers表"]
        C3["audit_log表"]
    end
    A -->|"REST API"| B
    B -->|"SQL事务"| C
    B2 --> B3
    B1 --> B2
```

## 2. 技术说明

- **前端**：React@18 + TailwindCSS@3 + Vite + Zustand（状态管理）+ @dnd-kit（拖拽库）
- **初始化工具**：vite-init（react-express-ts 模板）
- **后端**：Express@4 + TypeScript（ESM格式）
- **数据库**：MySQL 8.0
- **拖拽库**：@dnd-kit/core + @dnd-kit/sortable

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| / | 机房拓扑总览页（唯一主页面，含所有功能模块） |

## 4. API 定义

### 4.1 获取所有机柜信息

```
GET /api/racks
Response: {
  racks: Array<{
    id: number
    name: string
    total_units: number
    power_capacity: number
    current_power: number
    heat_dissipation: number
    used_units: number
    servers: Array<{
      id: number
      name: string
      model: string
      power_watts: number
      heat_watts: number
      start_unit: number
      unit_size: number
    }>
  }>
}
```

### 4.2 获取待上架服务器列表

```
GET /api/servers/unassigned
Response: {
  servers: Array<{
    id: number
    name: string
    model: string
    power_watts: number
    heat_watts: number
    unit_size: number
  }>
}
```

### 4.3 服务器上架（核心事务接口）

```
POST /api/servers/:id/mount
Body: {
  rack_id: number
  start_unit: number
}
Response (成功): {
  success: true
  rack: {
    id: number
    current_power: number
    power_capacity: number
    remaining_power: number
    heat_dissipation: number
    used_units: number
    total_units: number
  }
}
Response (超载): {
  success: false
  error: "POWER_OVERLOAD"
  message: "机柜总功率 8500W 超过额定上限 8000W，上架操作已回滚"
  current_power: 8500
  power_capacity: 8000
  excess: 500
}
```

### 4.4 服务器下架

```
POST /api/servers/:id/unmount
Response: {
  success: true
  rack: { ...同上架成功返回 }
}
```

### 4.5 获取总览统计

```
GET /api/stats
Response: {
  total_racks: number
  total_servers: number
  total_power: number
  total_capacity: number
  avg_pue: number
  alert_count: number
}
```

## 5. 服务端架构图

```mermaid
graph LR
    A["Router"] --> B["AssetController"]
    B --> C["MountService"]
    C --> D["PowerCalcService"]
    C --> E["MySQL Transaction"]
    D --> F["散热公式计算"]
    E --> G["BEGIN"]
    G --> H["UPDATE servers"]
    H --> I["SELECT SUM(power)"]
    I --> J{"≤ 8000W?"}
    J -- 是 --> K["COMMIT"]
    J -- 否 --> L["ROLLBACK"]
```

## 6. 数据模型

### 6.1 数据模型定义

```mermaid
erDiagram
    racks {
        int id PK
        varchar name
        int total_units
        decimal power_capacity
        datetime created_at
        datetime updated_at
    }
    servers {
        int id PK
        varchar name
        varchar model
        int unit_size
        decimal power_watts
        decimal heat_watts
        int rack_id FK
        int start_unit
        datetime created_at
        datetime updated_at
    }
    audit_log {
        int id PK
        varchar action
        int server_id FK
        int rack_id FK
        decimal power_before
        decimal power_after
        varchar result
        datetime created_at
    }
    racks ||--o{ servers : "contains"
    servers ||--o{ audit_log : "tracked"
    racks ||--o{ audit_log : "tracked"
```

### 6.2 数据定义语言

```sql
CREATE TABLE racks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  total_units INT NOT NULL DEFAULT 42,
  power_capacity DECIMAL(10,2) NOT NULL DEFAULT 8000.00,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE servers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  model VARCHAR(100) NOT NULL,
  unit_size INT NOT NULL DEFAULT 2,
  power_watts DECIMAL(10,2) NOT NULL,
  heat_watts DECIMAL(10,2) NOT NULL,
  rack_id INT DEFAULT NULL,
  start_unit INT DEFAULT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (rack_id) REFERENCES racks(id) ON DELETE SET NULL,
  CONSTRAINT chk_unit_size CHECK (unit_size > 0),
  CONSTRAINT chk_power CHECK (power_watts > 0),
  CONSTRAINT chk_heat CHECK (heat_watts > 0)
);

CREATE TABLE audit_log (
  id INT AUTO_INCREMENT PRIMARY KEY,
  action VARCHAR(20) NOT NULL,
  server_id INT NOT NULL,
  rack_id INT DEFAULT NULL,
  power_before DECIMAL(10,2) DEFAULT NULL,
  power_after DECIMAL(10,2) DEFAULT NULL,
  result VARCHAR(20) NOT NULL DEFAULT 'SUCCESS',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (server_id) REFERENCES servers(id),
  FOREIGN KEY (rack_id) REFERENCES racks(id)
);

CREATE INDEX idx_servers_rack ON servers(rack_id);
CREATE INDEX idx_audit_rack ON audit_log(rack_id);
CREATE INDEX idx_audit_created ON audit_log(created_at);

-- 初始数据：8个机柜
INSERT INTO racks (name, total_units, power_capacity) VALUES
('A01', 42, 8000), ('A02', 42, 8000), ('A03', 42, 8000), ('A04', 42, 8000),
('B01', 42, 8000), ('B02', 42, 8000), ('B03', 42, 8000), ('B04', 42, 8000);

-- 初始数据：12台预装服务器
INSERT INTO servers (name, model, unit_size, power_watts, heat_watts, rack_id, start_unit) VALUES
('SRV-001', 'Dell R750', 2, 800, 680, 1, 1),
('SRV-002', 'Dell R750', 2, 800, 680, 1, 3),
('SRV-003', 'HP DL380', 2, 650, 550, 2, 1),
('SRV-004', 'HP DL380', 2, 650, 550, 2, 3),
('SRV-005', 'Dell R940', 4, 1500, 1275, 3, 1),
('SRV-006', 'Lenovo SR650', 2, 700, 595, 4, 1),
('SRV-007', 'Lenovo SR650', 2, 700, 595, 4, 3),
('SRV-008', 'Dell R750', 2, 800, 680, 5, 1),
('SRV-009', 'HP DL580', 4, 1800, 1530, 6, 1),
('SRV-010', 'Dell R640', 2, 600, 510, 6, 5);

-- 初始数据：8台待上架服务器
INSERT INTO servers (name, model, unit_size, power_watts, heat_watts, rack_id, start_unit) VALUES
('SRV-011', 'Dell R750', 2, 800, 680, NULL, NULL),
('SRV-012', 'HP DL380', 2, 650, 550, NULL, NULL),
('SRV-013', 'Dell R940', 4, 1500, 1275, NULL, NULL),
('SRV-014', 'Lenovo SR650', 2, 700, 595, NULL, NULL),
('SRV-015', 'Dell R750', 2, 800, 680, NULL, NULL),
('SRV-016', 'HP DL580', 4, 1800, 1530, NULL, NULL),
('SRV-017', 'Dell R640', 2, 600, 510, NULL, NULL),
('SRV-018', 'Dell R640', 2, 600, 510, NULL, NULL);
```
