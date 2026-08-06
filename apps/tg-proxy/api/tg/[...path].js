export default async function handler(req, res) {
  try {
    const path = req.url.replace(/^\/api\/tg/, "") || "/";
    const target = "https://api.telegram.org" + path;
    const init = {
      method: req.method,
      headers: { "content-type": req.headers["content-type"] || "application/json" },
    };
    if (req.method !== "GET" && req.method !== "HEAD") {
      init.body = typeof req.body === "string" ? req.body : JSON.stringify(req.body ?? {});
    }
    const upstream = await fetch(target, init);
    const text = await upstream.text();
    res.status(upstream.status).setHeader("content-type", upstream.headers.get("content-type") || "application/json").send(text);
  } catch (e) {
    res.status(502).json({ ok: false, error: String(e) });
  }
}
