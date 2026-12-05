import { createClient } from 'jsr:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};
const DOMAIN = 'xlz.local';
const USER_RE = /^[A-Za-z0-9._-]{2,20}$/;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' }
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const url = Deno.env.get('SUPABASE_URL')!;
  const anon = Deno.env.get('SUPABASE_ANON_KEY')!;
  const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const authHeader = req.headers.get('Authorization') ?? '';

  const userClient = createClient(url, anon, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: authHeader } }
  });
  const { data: authData, error: authError } = await userClient.auth.getUser();
  if (authError || !authData.user) return json({ error: 'unauthorized' }, 401);

  const admin = createClient(url, service, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const { data: me } = await admin.from('profiles').select('id, role').eq('id', authData.user.id).maybeSingle();
  if (!me || me.role !== 'admin') return json({ error: 'forbidden' }, 403);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch (_) {
    return json({ error: 'bad_json' }, 400);
  }

  const action = String(body.action || '');
  const username = String(body.username || '').trim();
  const newUsername = String(body.newUsername || '').trim();
  const password = String(body.password || '');
  const userId = String(body.userId || '');

  try {
    if (action === 'create') {
      if (!USER_RE.test(username)) return json({ error: 'invalid_username' }, 400);
      if (password.length < 6) return json({ error: 'weak_password' }, 400);
      const { data: dup } = await admin.from('profiles').select('id').ilike('username', username).maybeSingle();
      if (dup) return json({ error: 'username_exists' }, 409);
      const { data, error } = await admin.auth.admin.createUser({
        email: `${username}@${DOMAIN}`,
        password,
        email_confirm: true,
        user_metadata: { username }
      });
      if (error) return json({ error: 'create_failed', message: error.message }, 400);
      return json({ ok: true, userId: data.user?.id, username });
    }

    if (action === 'delete') {
      if (!userId) return json({ error: 'missing_user' }, 400);
      if (userId === authData.user.id) return json({ error: 'cannot_delete_self' }, 400);
      const { count } = await admin.from('profiles').select('id', { count: 'exact', head: true });
      if ((count ?? 0) <= 1) return json({ error: 'last_admin' }, 400);
      const { error } = await admin.auth.admin.deleteUser(userId);
      if (error) return json({ error: 'delete_failed', message: error.message }, 400);
      return json({ ok: true });
    }

    if (action === 'rename') {
      if (!userId) return json({ error: 'missing_user' }, 400);
      if (!USER_RE.test(newUsername)) return json({ error: 'invalid_username' }, 400);
      const { data: target, error: targetError } = await admin.auth.admin.getUserById(userId);
      if (targetError || !target.user?.email) return json({ error: 'user_not_found' }, 404);
      const { data: dup } = await admin.from('profiles').select('id').ilike('username', newUsername).neq('id', userId).maybeSingle();
      if (dup) return json({ error: 'username_exists' }, 409);

      const verify = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
      const { error: pwdError } = await verify.auth.signInWithPassword({
        email: target.user.email,
        password
      });
      if (pwdError) return json({ error: 'wrong_password' }, 400);

      const { error: updateError } = await admin.auth.admin.updateUserById(userId, {
        email: `${newUsername}@${DOMAIN}`,
        email_confirm: true,
        user_metadata: { ...(target.user.user_metadata || {}), username: newUsername }
      });
      if (updateError) return json({ error: 'rename_failed', message: updateError.message }, 400);

      const { error: profileError } = await admin.from('profiles').update({ username: newUsername }).eq('id', userId);
      if (profileError) {
        await admin.auth.admin.updateUserById(userId, {
          email: target.user.email,
          email_confirm: true,
          user_metadata: { ...(target.user.user_metadata || {}), username: target.user.email.split('@')[0] }
        });
        return json({ error: 'rename_failed', message: profileError.message }, 400);
      }
      return json({ ok: true, userId, username: newUsername });
    }

    return json({ error: 'unknown_action' }, 400);
  } catch (e) {
    return json({ error: 'server_error', message: String((e as Error).message || e) }, 500);
  }
});
