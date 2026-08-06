/**
 * Cloudflare Worker: прокси к api.telegram.org
 * Бот на REG VPS ходит сюда, Worker — уже к Telegram.
 */
export default {
  async fetch(request) {
    const incoming = new URL(request.url);
    const target = new URL(request.url);
    target.hostname = "api.telegram.org";
    target.protocol = "https:";
    target.port = "";

    const headers = new Headers(request.headers);
    headers.delete("host");
    headers.delete("cf-connecting-ip");
    headers.delete("cf-ray");

    const init = {
      method: request.method,
      headers,
      redirect: "follow",
    };
    if (request.method !== "GET" && request.method !== "HEAD") {
      init.body = await request.arrayBuffer();
    }

    const response = await fetch(target.toString(), init);
    const outHeaders = new Headers(response.headers);
    outHeaders.set("access-control-allow-origin", "*");
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: outHeaders,
    });
  },
};
