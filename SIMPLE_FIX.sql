-- 🚀 超简单修复方案 - 直接禁用 users 表的 RLS
-- 复制下面这行，在 Supabase SQL 编辑器运行即可

ALTER TABLE users DISABLE ROW LEVEL SECURITY;

