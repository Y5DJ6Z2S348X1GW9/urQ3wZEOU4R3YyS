-- 修复用户表的 RLS 策略
-- 如果注册仍然失败，请在 Supabase SQL 编辑器中运行此代码

-- 1. 删除所有现有的 users 表策略
DROP POLICY IF EXISTS "Users can view all users" ON users;
DROP POLICY IF EXISTS "Users can insert own profile" ON users;
DROP POLICY IF EXISTS "Users can update own profile" ON users;
DROP POLICY IF EXISTS "Enable insert for authenticated users" ON users;
DROP POLICY IF EXISTS "Enable read access for all users" ON users;
DROP POLICY IF EXISTS "Enable update for users based on id" ON users;

-- 2. 创建新的策略

-- 允许所有人查看用户（用于显示玩家信息）
CREATE POLICY "Anyone can view users" 
ON users 
FOR SELECT 
USING (true);

-- 允许认证用户插入自己的记录（注册时）
CREATE POLICY "Authenticated users can insert own profile" 
ON users 
FOR INSERT 
TO authenticated
WITH CHECK (auth.uid() = id);

-- 允许用户更新自己的记录
CREATE POLICY "Users can update own profile" 
ON users 
FOR UPDATE 
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- 3. 验证 RLS 是否启用
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- 4. 检查策略（可选，用于调试）
SELECT schemaname, tablename, policyname, roles, cmd, qual, with_check 
FROM pg_policies 
WHERE tablename = 'users';

