export default {
  async fetch(request, env) {
    const secret = request.headers.get("x-proxy-secret");
    if (!env.PROXY_SECRET || secret !== env.PROXY_SECRET) {
      return new Response("unauthorized", { status: 401 });
    }
    const url = new URL(request.url);
    // /bot<token>/<method>  OR  /<method> with token in header
    const path = url.pathname.replace(/^\/+/, "");
    const target = `https://api.telegram.org/${path}${url.search}`;
    const init = {
      method: request.method,
      headers: { "content-type": "application/json" },
      body: request.method === "GET" || request.method === "HEAD" ? undefined : await request.text(),
    };
    const res = await fetch(target, init);
    const text = await res.text();
    return new Response(text, {
      status: res.status,
      headers: { "content-type": "application/json; charset=utf-8" },
    });
  },
};
