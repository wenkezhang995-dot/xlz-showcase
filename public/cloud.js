(function () {
  const cfg = window.XLZ_SUPABASE || {};
  if (!cfg.url || !cfg.key || !window.supabase) {
    window.XLZCloud = { enabled: false };
    return;
  }

  const client = window.supabase.createClient(cfg.url, cfg.key, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }
  });
  let profile = null;
  let chain = Promise.resolve();
  const DOMAIN = cfg.domain || 'xlz.local';

  function errText(e) {
    if (!e) return 'unknown';
    return String(e.message || e.error_description || e.error || e);
  }
  function notify(e) {
    if (window.XLZCloud.onError) window.XLZCloud.onError(errText(e));
  }
  function queue(fn) {
    chain = chain.then(fn, fn);
    chain = chain.catch((e) => notify(e));
    return chain;
  }
  async function fetchProfile(id) {
    const { data, error } = await client.from('profiles').select('id,username,role,created_at').eq('id', id).maybeSingle();
    if (error) throw error;
    return data || null;
  }
  async function invoke(body) {
    const { data, error } = await client.functions.invoke('admin-users', { body });
    if (error) {
      let msg = errText(error);
      try {
        const j = await error.context.json();
        if (j && j.error) msg = j.error;
      } catch (_) { /* ignore */ }
      throw new Error(msg);
    }
    if (data && data.error) throw new Error(data.error);
    return data;
  }

  function productRow(p) {
    const w = p.wholesale && p.wholesale.value != null ? Number(p.wholesale.value) : null;
    const ts = Number(p.createdAt) || Date.now();
    return {
      id: p.id,
      category_id: p.category,
      name_zh: (p.name && p.name.zh) || '',
      name_pt: (p.name && p.name.pt) || '',
      model: p.model || '',
      price: Number(p.price) || 0,
      wholesale: w != null && isFinite(w) ? w : null,
      sizes: Array.isArray(p.sizes) ? p.sizes : [],
      colors: Array.isArray(p.colors) ? p.colors : [],
      images: Array.isArray(p.images) ? p.images : [],
      on_shelf: !!p.onShelf,
      is_new: !!p.isNew,
      starred: !!p.starred,
      created_at: new Date(ts).toISOString()
    };
  }

  window.XLZCloud = {
    enabled: true,
    client,
    onError: null,
    get profile() { return profile; },
    get userId() { return profile ? profile.id : null; },

    async init() {
      const { data } = await client.auth.getSession();
      if (!data.session) { profile = null; return null; }
      profile = await fetchProfile(data.session.user.id);
      if (!profile) {
        await client.auth.signOut();
        return null;
      }
      return profile;
    },

    async signIn(username, password) {
      const email = String(username || '').trim().toLowerCase() + '@' + DOMAIN;
      const { data, error } = await client.auth.signInWithPassword({ email, password });
      if (error) throw error;
      profile = await fetchProfile(data.user.id);
      if (!profile) {
        await client.auth.signOut();
        throw new Error('no_profile');
      }
      return profile;
    },

    async signOut() {
      await client.auth.signOut();
      profile = null;
    },

    async load() {
      const reqs = [
        client.from('categories').select('id,zh,pt,sort').order('sort', { ascending: true }),
        client.from('color_dict').select('id,zh,pt,hex,sort').order('sort', { ascending: true }),
        client.from('settings').select('data').eq('id', 'main').maybeSingle(),
        client.from('products').select('*').order('created_at', { ascending: true })
      ];
      if (profile) {
        reqs.push(client.from('profiles').select('id,username,role,created_at').order('created_at', { ascending: true }));
      }
      const out = await Promise.all(reqs);
      out.forEach((r) => { if (r.error) throw r.error; });
      return {
        cats: out[0].data || [],
        colorDict: out[1].data || [],
        settings: out[2].data ? out[2].data.data : null,
        products: out[3].data || [],
        profiles: profile ? (out[4].data || []) : []
      };
    },

    async listProfiles() {
      const { data, error } = await client.from('profiles').select('id,username,role,created_at').order('created_at', { ascending: true });
      if (error) throw error;
      return data || [];
    },

    saveProducts(products) {
      const rows = (products || []).map(productRow);
      const ids = rows.map((r) => r.id);
      return queue(async () => {
        if (rows.length) {
          const { error } = await client.from('products').upsert(rows, { onConflict: 'id' });
          if (error) throw error;
        }
        let q = client.from('products').delete();
        if (ids.length) {
          q = q.not('id', 'in', '(' + ids.map((id) => '"' + String(id).replace(/"/g, '') + '"').join(',') + ')');
        } else {
          q = q.neq('id', '');
        }
        const { error } = await q;
        if (error) throw error;
      });
    },

    saveCats(cats) {
      const rows = (cats || []).map((c, i) => ({ id: c.id, zh: c.zh || '', pt: c.pt || '', sort: i + 1 }));
      const ids = rows.map((r) => r.id);
      return queue(async () => {
        if (rows.length) {
          const { error } = await client.from('categories').upsert(rows, { onConflict: 'id' });
          if (error) throw error;
        }
        let q = client.from('categories').delete();
        if (ids.length) {
          q = q.not('id', 'in', '(' + ids.map((id) => '"' + String(id).replace(/"/g, '') + '"').join(',') + ')');
        } else {
          q = q.neq('id', '');
        }
        const { error } = await q;
        if (error) throw error;
      });
    },

    saveColorDict(dict) {
      const rows = (dict || []).map((c, i) => ({ id: c.id, zh: c.zh || '', pt: c.pt || '', hex: c.hex || '#000000', sort: i + 1 }));
      const ids = rows.map((r) => r.id);
      return queue(async () => {
        if (rows.length) {
          const { error } = await client.from('color_dict').upsert(rows, { onConflict: 'id' });
          if (error) throw error;
        }
        let q = client.from('color_dict').delete();
        if (ids.length) {
          q = q.not('id', 'in', '(' + ids.map((id) => '"' + String(id).replace(/"/g, '') + '"').join(',') + ')');
        } else {
          q = q.neq('id', '');
        }
        const { error } = await q;
        if (error) throw error;
      });
    },

    saveSettings(settings) {
      return queue(async () => {
        const { error } = await client.from('settings').upsert({ id: 'main', data: settings || {} });
        if (error) throw error;
      });
    },

    async uploadDataUrl(dataUrl, bucket, prefix) {
      if (!dataUrl || String(dataUrl).indexOf('data:') !== 0) return dataUrl;
      const m = String(dataUrl).match(/^data:([^;,]+)(;base64)?,(.*)$/);
      if (!m) return dataUrl;
      const mime = m[1];
      const bin = m[2] ? atob(m[3]) : decodeURIComponent(m[3]);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : mime === 'image/jpeg' ? 'jpg' : 'bin';
      const path = prefix + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.' + ext;
      const { error } = await client.storage.from(bucket).upload(path, new Blob([bytes], { type: mime }), { contentType: mime, upsert: false });
      if (error) throw error;
      return client.storage.from(bucket).getPublicUrl(path).data.publicUrl;
    },

    async createAdmin(username, password) {
      await invoke({ action: 'create', username, password });
      return this.listProfiles();
    },

    async renameAdmin(userId, newUsername, password) {
      await invoke({ action: 'rename', userId, newUsername, password });
      return this.listProfiles();
    },

    async deleteAdmin(userId) {
      await invoke({ action: 'delete', userId });
      return this.listProfiles();
    },

    async setPassword(userId, newPassword) {
      await invoke({ action: 'password', userId, newPassword });
    },

    async changeOwnPassword(current, next) {
      const { data } = await client.auth.getUser();
      if (!data.user || !data.user.email) throw new Error('no_session');
      const check = await client.auth.signInWithPassword({ email: data.user.email, password: current });
      if (check.error) throw new Error('wrong_password');
      const { error } = await client.auth.updateUser({ password: next });
      if (error) throw error;
    }
  };
})();
