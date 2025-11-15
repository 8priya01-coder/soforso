-- Check if feedback table exists and its structure
\d feedback;

-- If the table exists, check its columns
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'feedback' 
ORDER BY ordinal_position;

-- Check if RLS is enabled
SELECT tablename, relname, relrowsecurity 
FROM pg_tables t 
JOIN pg_class c ON t.tablename = c.relname 
WHERE t.tablename = 'feedback';

-- Check existing policies
SELECT policyname, permissive, roles, cmd, qual, with_check 
FROM pg_policy p 
JOIN pg_class c ON p.polrelid = c.oid 
WHERE c.relname = 'feedback';