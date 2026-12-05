-- Edge Function 使用 service_role 维护 profiles，需要有表权限。
-- 在 Supabase SQL Editor 执行这一小段即可。

grant usage on schema public to service_role;
grant select, insert, update, delete on public.profiles to service_role;
grant select, insert, update, delete on public.categories to service_role;
grant select, insert, update, delete on public.color_dict to service_role;
grant select, insert, update, delete on public.products to service_role;
grant select, insert, update, delete on public.settings to service_role;
