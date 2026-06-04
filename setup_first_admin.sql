-- 第一步：先到 /login 建立一個登入帳號
-- 第二步：登入 Supabase SQL Editor
-- 第三步：把下面的 email 換成你的帳號 email
-- 第四步：執行這段 SQL，把該帳號升級為 system_admin

with target_user as (
  select id, email
  from public.users
  where email = 'cshs211@ms.cshs.tc.edu.tw'
)
insert into public.memberships (
  user_id,
  project_id,
  subproject_id,
  role,
  created_by
)
select
  target_user.id,
  null,
  null,
  'system_admin'::public.app_role,
  target_user.id
from target_user
on conflict do nothing;

-- 驗證是否設定成功
select
  u.email,
  m.role,
  m.project_id,
  m.subproject_id,
  m.created_at
from public.memberships m
join public.users u on u.id = m.user_id
where u.email = 'cshs211@ms.cshs.tc.edu.tw';
