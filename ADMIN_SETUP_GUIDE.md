# 管理者帳號建立說明

## 目的

這份文件用來說明：

- 如何建立可登入的 Supabase 帳號
- 如何把該帳號升級成平台的 `system_admin`

---

## 1. 先建立登入帳號

你已經有登入頁，因此第一步直接做：

1. 啟動網站
2. 進入 `/login`
3. 使用「建立測試帳號」註冊一個帳號

註冊成功後，Supabase Auth 會建立：

- `auth.users` 裡的登入帳號

而在本專案提供的 schema 裡，也會透過 trigger 自動同步到：

- `public.users`

---

## 2. 建立正式資料表

到 Supabase 後台：

1. 打開 `SQL Editor`
2. 將 [supabase_schema.sql](C:\Users\user\Documents\1150604001\supabase_schema.sql:1) 全部貼上
3. 執行

執行後會建立：

- `users`
- `projects`
- `subprojects`
- `memberships`
- `budget_items`
- `expenses`
- `audit_logs`

以及：

- `app_role` 角色列舉
- 新註冊使用者同步 trigger
- 基本 RLS 政策

---

## 3. 把某個帳號設成 system_admin

1. 打開 [setup_first_admin.sql](C:\Users\user\Documents\1150604001\setup_first_admin.sql:1)
2. 將裡面的：

```sql
your-admin-email@school.edu.tw
```

改成你剛剛註冊的 email

3. 貼到 Supabase SQL Editor 執行

成功後，這個帳號就會在 `memberships` 裡取得：

- `role = system_admin`

---

## 4. 管理者帳號的定義

這個平台的「管理者」不是單純指能登入，而是：

- 已存在於 `auth.users`
- 已同步到 `public.users`
- 並且在 `memberships` 表中具有 `system_admin` 角色

也就是說：

- `登入帳號` = Supabase Auth 使用者
- `管理者帳號` = 有 `system_admin` 角色的登入帳號

---

## 5. 建議後續做法

完成第一個 `system_admin` 後，下一步建議：

1. 在後端加入「目前登入者是否為 system_admin」判斷
2. 建立管理者專用頁面
3. 讓管理者可以：
   - 建立計畫
   - 建立子計畫
   - 指派成員
   - 設定角色

---

## 6. 目前交付檔案

- [supabase_schema.sql](C:\Users\user\Documents\1150604001\supabase_schema.sql:1)
- [setup_first_admin.sql](C:\Users\user\Documents\1150604001\setup_first_admin.sql:1)
- [ADMIN_SETUP_GUIDE.md](C:\Users\user\Documents\1150604001\ADMIN_SETUP_GUIDE.md:1)
