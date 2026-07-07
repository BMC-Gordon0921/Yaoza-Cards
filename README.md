# 曜杂牌 (Yaoza Cards)

多人卡牌游戏后端 + 前端。基于干瞪眼变体规则，支持多副牌混用和可插拔模组系统。

## 项目结构

```
yaozacards/
├── backend/              # FastAPI 后端 (Python 3.14+)
│   ├── main.py           # 应用入口
│   ├── schemas.py        # 数据模型
│   ├── game.py           # 牌堆 + 规则引擎
│   ├── game_service.py   # 游戏流程编排
│   ├── room_manager.py   # 房间管理
│   ├── ws_handler.py     # WebSocket 端点
│   ├── messages.py       # 消息模型
│   ├── mods/             # 模组系统
│   └── static/           # 静态文件
├── frontend/             # Next.js 前端
│   └── src/
│       ├── app/          # 路由页面
│       ├── components/   # UI 组件
│       ├── hooks/        # 自定义 Hooks
│       ├── stores/       # Zustand 状态管理
│       ├── lib/          # 工具函数
│       └── types/        # TypeScript 类型
├── CLAUDE.md             # AI 编码指导
└── README.md             # 本文件
```

## 快速开始

### 环境要求

- **后端**: Python 3.14+, [uv](https://docs.astral.sh/uv/)
- **前端**: Node.js 20+, npm

### 1. 启动后端

```bash
cd backend

# 安装依赖
uv sync

# 启动开发服务器 (http://localhost:8000)
uv run python main.py
```

### 2. 启动前端

```bash
cd frontend

# 安装依赖
npm install

# 启动开发服务器 (http://localhost:3000)
npm run dev
```

### 3. 开始游戏

1. 打开浏览器访问 http://localhost:3000
2. 输入角色名
3. 创建房间或加入已有房间
4. 等待玩家到齐后，房主点击"开始游戏"
5. 按回合出牌，先出完手牌者获胜

## 环境变量

前端 `.env.local`:

```
NEXT_PUBLIC_WS_URL=ws://localhost:8000/ws
```

## 游戏规则

### 基本规则

- **牌面大小**: 3 < 4 < 5 < 6 < 7 < 8 < 9 < 10 < J < Q < K < A < 2 < 小王 < 大王
- **牌型**: 单张、对子、三张、炸弹(四张)、顺子(≥3张)、特殊牌
- **核心规则**: 出牌必须比上一手同类型牌恰好大一级
- **炸弹**: 可以压任何非炸弹牌型
- **百搭牌** (大小王): 可作为 wildcard 参与对子/三张/炸弹/顺子，不可单独打出

### 房间配置

| 参数 | 说明 | 默认值 |
|------|------|--------|
| players_count | 玩家人数 | 4 |
| hand_size | [曜] 起始手牌数 | 6 |
| virtual_hand_size | [虚] 起始手牌数 | 5 |
| deck_count | 牌副数 (1-4) | 1 |
| include_jokers | 包含百搭牌 | true |
| active_mods | 激活的模组列表 | ["basic_specials"] |
| password | 房间密码 (可选) | null |
| invite_code | 自定义邀请码 (可选) | null |

### 特殊牌 (basic_specials 模组)

| ID | 名称 | 效果 |
|----|------|------|
| A1 | 乾坤大挪移 | 所有玩家手牌顺时针交换 |
| A2 | 挪移大乾坤 | 所有玩家手牌逆时针交换 |
| A3 | 追踪牌 | 牌库顶摸3选1 |
| A4 | 武器牌 | 超级炸弹，压制所有非炸弹+普通炸弹 |
| A5 | 篡改牌 | 抽对方1张+给对方1张 |
| A6 | 查询牌 | 查看目标3张手牌 |
| A7 | 时间管理大师 | 弃牌堆随机抽2张 |
| A8 | 能量守恒定律 | 全体弃1或全体抽1 |
| A9 | 自爆卡车 | 自弃1张 |
| A10 | 传奇 | 猜胜负赢下局奖励 |
| A11 | 任意牌 | 视为任意非特殊牌 |
| A12 | 清扫者 | 全服弃同点数牌 |

## WebSocket API

端点: `ws://localhost:8000/ws`

### 客户端 → 服务端

| Action | 说明 | 参数 |
|--------|------|------|
| create_room | 创建房间 | player_name, config |
| join_room | 加入房间 | room_id, player_name, password? |
| start_game | 开始游戏 | — |
| play_cards | 出牌 | cards[] |
| pass | 过牌 | — |
| list_mods | 列出模组 | — |
| respond_action | 特殊牌选择响应 | action_type, response |
| check_room | 查询房间 | room_id |
| ping | 心跳 | — |

### 服务端 → 客户端

| Type | 说明 |
|------|------|
| room_created | 房间已创建 |
| joined | 已加入房间 |
| player_joined | 新玩家加入 |
| player_offline | 玩家离线 |
| game_started | 游戏开始 |
| your_turn | 轮到你 |
| play_result | 出牌结果 |
| pass_draw | 过牌(摸牌) |
| pass_no_draw | 过牌(无牌可摸) |
| special_played | 特殊牌打出 |
| special_result | 特殊牌效果结果 |
| action_required | 需要客户端交互 |
| game_over | 游戏结束 |
| game_state | 重连状态恢复 |
| error | 错误消息 |
| room_info | 房间信息查询结果 |
| pong | 心跳响应 |
| mod_list | 可用模组列表 |

## 技术栈

### 后端
- Python 3.14 + FastAPI
- WebSocket (原生 asyncio)
- Pydantic v2
- uv 包管理

### 前端
- React 19 + Next.js 16 (App Router)
- Tailwind CSS 4
- Base UI + shadcn/ui 组件
- Zustand 状态管理
- next-themes 主题切换
- Framer Motion 动画
- Sonner Toast 通知

## 开发

```bash
# 后端: 检查导入完整性
cd backend && uv run python -c "from mods import mod_registry; from mods.basic_specials import BasicSpecialsMod; from messages import *; print('OK')"

# 前端: TypeScript 类型检查
cd frontend && npx tsc -p tsconfig.json --noEmit

# 前端: 生产构建
cd frontend && npm run build
```
