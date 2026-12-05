# XLZ Supabase 后端

## 1. 建表

Supabase Dashboard → SQL Editor，依次执行：

1. `migrations/001_init.sql`
2. `migrations/002_service_role_grants.sql`（Edge Function 维护账号所需）

## 2. 第一个管理员

Authentication → Users → Add user：

- Email：`admin@xlz.local`
- 设置密码，勾选 Auto Confirm

用户名取邮箱 `@` 前的部分，即 `admin`。

建完后到 Authentication → Providers → Email，关闭公开 Signup，避免他人注册。

## 3. 部署 Edge Function

Dashboard → Edge Functions → 新建 `admin-users`，粘贴 `functions/admin-users/index.ts`。

`SUPABASE_URL`、`SUPABASE_ANON_KEY`、`SUPABASE_SERVICE_ROLE_KEY` 由 Supabase 自动注入，无需写进代码。

或使用 CLI：

```bash
supabase link --project-ref nkjsohutepepzifiatwq
supabase functions deploy admin-users
```

## 4. 规则

- 公开读取：上架产品、品类、颜色词典、店铺设置。
- 登录管理员：可读写全部数据、上传 Storage。
- 管理员账号：`username@xlz.local`，用户名 2–20 位，仅字母数字 `._-`。
- Storage：`product-images`、`brand-assets` 公共读，管理员写。
