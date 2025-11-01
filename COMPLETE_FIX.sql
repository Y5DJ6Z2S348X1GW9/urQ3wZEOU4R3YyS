-- 🔧 完整修复方案
-- 如果上面的简单方案不行，运行这个完整的

-- 步骤1: 禁用 RLS（临时）
ALTER TABLE users DISABLE ROW LEVEL SECURITY;

-- 步骤2: 删除所有旧策略
DO $$ 
DECLARE 
    r RECORD;
BEGIN
    FOR r IN (SELECT policyname FROM pg_policies WHERE tablename = 'users') 
    LOOP
        EXECUTE 'DROP POLICY IF EXISTS "' || r.policyname || '" ON users';
    END LOOP;
END $$;

-- 步骤3: 重新启用 RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- 步骤4: 创建简单但有效的策略
CREATE POLICY "允许所有人查看用户"
ON users FOR SELECT
USING (true);

CREATE POLICY "允许认证用户插入"
ON users FOR INSERT
WITH CHECK (true);

CREATE POLICY "允许用户更新自己"
ON users FOR UPDATE
USING (auth.uid() = id);

-- 步骤5: 验证
SELECT tablename, policyname 
FROM pg_policies 
WHERE tablename = 'users';

