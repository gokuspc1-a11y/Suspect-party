// Optional single-instance storage for hosts without a persistent volume.
export async function connectCloud(db, env = process.env, request = fetch) {
  const url = env.PARTY_SUPABASE_URL,
    secret = env.PARTY_SUPABASE_SECRET;
  if (!url && !secret) return null;
  if (!secret || !url || !url.startsWith("https://"))
    throw Error("Missing HTTPS Supabase URL or server key");
  const endpoint = new URL("/rest/v1/party_profiles", url);
  const headers = { apikey: secret, "Content-Type": "application/json" };
  if (secret.startsWith("eyJ")) headers.Authorization = "Bearer " + secret;
  async function rest(query, options = {}) {
    const response = await request(endpoint + query, {
      headers,
      signal: AbortSignal.timeout(9000),
      redirect: "error",
      ...options,
    });
    if (!response.ok) throw Error("Supabase HTTP " + response.status);
    return response;
  }
  const restore = db.prepare(
    "INSERT INTO profiles(token,id,body) VALUES(?,?,?)",
  );
  const login = db.prepare("INSERT INTO accounts VALUES (?,?,?,?)");
  let offset = 0;
  for (;;) {
    const rows = await (
      await rest("?select=*&order=id&limit=250&offset=" + offset)
    ).json();
    if (!rows.length) break;
    for (const { id, body, credentials } of rows) {
      if (id !== body.id) throw Error("Profile mismatch");
      restore.run(body.token, id, JSON.stringify(body));
      if (credentials)
        login.run(
          credentials.login,
          id,
          credentials.salt,
          Buffer.from(credentials.digest, "hex"),
        );
    }
    offset += rows.length;
  }
  const pending = new Map();
  let sending = null;
  async function flush() {
    if (sending) return sending;
    sending = (async () => {
      while (pending.size) {
        const batch = Array.from(pending.values()).slice(0, 30);
        await rest("?on_conflict=id", {
          method: "POST",
          headers: {
            ...headers,
            Prefer: "resolution=merge-duplicates,return=minimal",
          },
          body: JSON.stringify(batch),
        });
        for (const row of batch)
          if (pending.get(row.id) === row) pending.delete(row.id);
      }
    })().finally(() => {
      sending = null;
    });
    return sending;
  }
  let retry;
  function push() {
    if (!pending.size || sending || retry) return;
    flush().catch((e) => {
      console.error("Remote save pending:", e.message);
      retry = setTimeout(() => {
        retry = null;
        push();
      }, 4000);
    });
  }
  return {
    flush,
    save(p) {
      const auth = db
        .prepare("SELECT * FROM accounts WHERE player=?")
        .get(p.id);
      const credentials = auth
        ? {
            login: auth.login,
            salt: auth.salt,
            digest: Buffer.from(auth.digest).toString("hex"),
          }
        : null;
      pending.set(p.id, { id: p.id, body: structuredClone(p), credentials });
      push();
    },
  };
}
