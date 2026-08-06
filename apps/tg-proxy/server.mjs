import http from "node:http";
import fetch from "node-fetch";
import { SocksProxyAgent } from "socks-proxy-agent";

const socks = process.env.SOCKS_PROXY || "socks5h://tor:9050";
const agent = new SocksProxyAgent(socks);
const TARGET = "https://api.telegram.org";

http
  .createServer(async (req, res) => {
    try {
      const url = TARGET + (req.url || "/");
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const body = Buffer.concat(chunks);
      const headers = { ...req.headers, host: "api.telegram.org" };
      delete headers["content-length"];
      delete headers["connection"];
      const upstream = await fetch(url, {
        method: req.method,
        headers,
        body: ["GET", "HEAD"].includes(req.method || "GET") ? undefined : body,
        agent,
        timeout: 60000,
      });
      const buf = Buffer.from(await upstream.buffer());
      res.writeHead(upstream.status, {
        "content-type": upstream.headers.get("content-type") || "application/json",
      });
      res.end(buf);
    } catch (e) {
      res.writeHead(502, { "content-type": "application/json" });
      res.end(JSON.stringify({ ok: false, error: String(e) }));
    }
  })
  .listen(Number(process.env.PORT || 8089), "0.0.0.0", () =>
    console.log(`tg-proxy on ${process.env.PORT || 8089} via ${socks}`)
  );
