/** Signing in the way the app does: the password is encrypted with the server's public key. */
export const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

export async function fetchPublicKey(origin) {
  const response = await fetch(`${origin}/api/auth/public-key`, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`Could not reach ${origin}: public key answered ${response.status}`);
  return (await response.json()).publicKey;
}

async function encryptPassword(password, pem) {
  const der = Buffer.from(pem.replace(/-----[^-]+-----/g, "").replace(/\s/g, ""), "base64");
  const key = await crypto.subtle.importKey("spki", der, { name: "RSA-OAEP", hash: "SHA-256" }, false, ["encrypt"]);
  const payload = new TextEncoder().encode(JSON.stringify({ p: password, t: Date.now() }));
  return Buffer.from(await crypto.subtle.encrypt({ name: "RSA-OAEP" }, key, payload)).toString("base64");
}

/** Adds `cookie` and `token` to the account. Returns null, or why it could not sign in. */
export async function signIn(origin, account, publicKey) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const response = await fetch(`${origin}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier: account.identifier, encryptedPassword: await encryptPassword(account.password, publicKey) }),
      signal: AbortSignal.timeout(30_000),
    });
    if (response.status === 429) {
      console.log("  sign-in limit reached, waiting a minute");
      await sleep(61_000);
      continue;
    }
    const cookies = response.headers.getSetCookie().map((c) => c.split(";")[0]);
    const token = cookies.find((c) => c.startsWith("access_token="))?.slice("access_token=".length);
    await response.arrayBuffer();
    if (!response.ok || !token) return `sign-in answered ${response.status}${token ? "" : " without a session cookie"}`;
    account.cookie = cookies.join("; ");
    account.token = token;
    return null;
  }
  return "still limited after several waits";
}
