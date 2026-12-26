// ─── The door ───────────────────────────────────────────────────────────────
// This is a private proposal, so the live site asks for a password before it hands out anything:
// the page, the covers, the scripts. Vercel runs this in front of every request. The password is
// not kept here but in the project's settings, as SITE_PASSWORD. Without one nobody gets in.
export const config = { matcher: "/(.*)" };

const COOKIE = "sa-door", DAYS = 30;
const hex = async (text: string) =>
  [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`sa|${text}`)))].map((b) => b.toString(16).padStart(2, "0")).join("");

const PRIVATE = { "x-robots-tag": "noindex, nofollow, noarchive", "cache-control": "private, no-store" };

const page = (note = "") => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow, noarchive"><title>Private preview</title>
<style>
  body { margin: 0; min-height: 100svh; display: grid; place-content: center; justify-items: center; gap: 26px; padding: 24px; box-sizing: border-box; background: #16211d; color: #ecefe8; font: 400 16px/1.55 system-ui, sans-serif; text-align: center; }
  h1 { margin: 0; font-size: 34px; font-weight: 500; letter-spacing: -0.03em; line-height: 1.1; }
  form { display: flex; flex-wrap: wrap; justify-content: center; gap: 16px; }
  input { width: 220px; height: 48px; background: none; color: inherit; border: 0; border-bottom: 1px solid #ecefe866; font: inherit; font-size: 18px; text-align: center; }
  input:focus { outline: none; border-color: currentColor; box-shadow: 0 1px 0 currentColor; }
  button { height: 48px; padding: 0 26px; border: 0; border-radius: 99px; background: #ecefe8; color: #16211d; font: inherit; font-weight: 500; cursor: pointer; }
  p { margin: 0; min-height: 1.55em; } small { opacity: 0.75; font-size: 14px; }
</style></head><body>
<h1>Private preview</h1>
<form method="post"><input type="password" name="password" aria-label="Password" placeholder="Password" autocomplete="current-password" required autofocus><button>Open</button></form>
<p role="status">${note}</p><small>Concept, not an official site.</small>
</body></html>`;
const ask = (status: number, note?: string) => new Response(page(note), { status, headers: { ...PRIVATE, "content-type": "text/html; charset=utf-8" } });

export default async function middleware(request: Request): Promise<Response> {
  const password = process.env.SITE_PASSWORD;
  if (!password) return ask(503, "This preview is not open yet.");
  const key = await hex(password);
  if (request.method === "POST") {
    const typed = String((await request.formData().catch(() => new FormData())).get("password") ?? "");
    if ((await hex(typed)) !== key) {
      await new Promise((r) => setTimeout(r, 700)); // guessing is slow work
      return ask(401, "That is not it. Try again.");
    }
    return new Response(null, { status: 303, headers: { ...PRIVATE, location: new URL(request.url).pathname, "set-cookie": `${COOKIE}=${key}; Path=/; Max-Age=${DAYS * 86400}; HttpOnly; Secure; SameSite=Lax` } });
  }
  const has = (request.headers.get("cookie") ?? "").split(/;\s*/).includes(`${COOKIE}=${key}`);
  return has ? new Response(null, { headers: { "x-middleware-next": "1" } }) : ask(401); // "1": carry on to the file that was asked for
}
