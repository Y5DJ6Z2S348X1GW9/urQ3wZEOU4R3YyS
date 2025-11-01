# Supabase 数据库 SQL 代码

复制以下代码到 Supabase SQL 编辑器中运行：

```sql
-- 创建用户表
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  username TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建房间表
CREATE TABLE IF NOT EXISTS rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_code TEXT UNIQUE NOT NULL,
  creator_id UUID REFERENCES users(id) ON DELETE CASCADE,
  player1_id UUID REFERENCES users(id) ON DELETE SET NULL,
  player2_id UUID REFERENCES users(id) ON DELETE SET NULL,
  status TEXT DEFAULT 'waiting',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  started_at TIMESTAMP WITH TIME ZONE,
  finished_at TIMESTAMP WITH TIME ZONE
);

-- 创建游戏状态表
CREATE TABLE IF NOT EXISTS game_states (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID REFERENCES rooms(id) ON DELETE CASCADE,
  board_state JSONB NOT NULL,
  current_player TEXT NOT NULL,
  move_history JSONB DEFAULT '[]'::jsonb,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建移动记录表
CREATE TABLE IF NOT EXISTS moves (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID REFERENCES rooms(id) ON DELETE CASCADE,
  player_id UUID REFERENCES users(id) ON DELETE SET NULL,
  from_position TEXT NOT NULL,
  to_position TEXT NOT NULL,
  piece TEXT NOT NULL,
  captured_piece TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建聊天消息表
CREATE TABLE IF NOT EXISTS chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  username TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 启用行级安全
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE game_states ENABLE ROW LEVEL SECURITY;
ALTER TABLE moves ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

-- 用户表策略
DROP POLICY IF EXISTS "Users can view all users" ON users;
CREATE POLICY "Users can view all users" ON users FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can insert own profile" ON users;
CREATE POLICY "Users can insert own profile" ON users 
  FOR INSERT 
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON users;
CREATE POLICY "Users can update own profile" ON users 
  FOR UPDATE 
  USING (auth.uid() = id);

-- 房间表策略
DROP POLICY IF EXISTS "Anyone can view rooms" ON rooms;
CREATE POLICY "Anyone can view rooms" ON rooms FOR SELECT USING (true);

DROP POLICY IF EXISTS "Authenticated users can create rooms" ON rooms;
CREATE POLICY "Authenticated users can create rooms" ON rooms FOR INSERT WITH CHECK (auth.uid() = creator_id);

DROP POLICY IF EXISTS "Room participants can update room" ON rooms;
CREATE POLICY "Room participants can update room" ON rooms FOR UPDATE USING (
  auth.uid() = creator_id OR auth.uid() = player1_id OR auth.uid() = player2_id
);

-- 游戏状态表策略
DROP POLICY IF EXISTS "Room participants can view game state" ON game_states;
CREATE POLICY "Room participants can view game state" ON game_states FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM rooms 
    WHERE rooms.id = game_states.room_id 
    AND (auth.uid() = rooms.player1_id OR auth.uid() = rooms.player2_id)
  )
);

DROP POLICY IF EXISTS "Room participants can manage game state" ON game_states;
CREATE POLICY "Room participants can manage game state" ON game_states FOR ALL USING (
  EXISTS (
    SELECT 1 FROM rooms 
    WHERE rooms.id = game_states.room_id 
    AND (auth.uid() = rooms.player1_id OR auth.uid() = rooms.player2_id)
  )
);

-- 移动记录表策略
DROP POLICY IF EXISTS "Room participants can view moves" ON moves;
CREATE POLICY "Room participants can view moves" ON moves FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM rooms 
    WHERE rooms.id = moves.room_id 
    AND (auth.uid() = rooms.player1_id OR auth.uid() = rooms.player2_id)
  )
);

DROP POLICY IF EXISTS "Players can insert moves" ON moves;
CREATE POLICY "Players can insert moves" ON moves FOR INSERT WITH CHECK (auth.uid() = player_id);

-- 聊天消息表策略
DROP POLICY IF EXISTS "Users can view chat messages" ON chat_messages;
CREATE POLICY "Users can view chat messages" ON chat_messages FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can send chat messages" ON chat_messages;
CREATE POLICY "Users can send chat messages" ON chat_messages FOR INSERT WITH CHECK (auth.uid() = user_id);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_rooms_room_code ON rooms(room_code);
CREATE INDEX IF NOT EXISTS idx_rooms_creator ON rooms(creator_id);
CREATE INDEX IF NOT EXISTS idx_rooms_status ON rooms(status);
CREATE INDEX IF NOT EXISTS idx_game_states_room ON game_states(room_id);
CREATE INDEX IF NOT EXISTS idx_moves_room ON moves(room_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_room ON chat_messages(room_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_created ON chat_messages(created_at);
```
