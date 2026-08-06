import { Client } from "ssh2";

const c = new Client();
await new Promise((r, j) =>
  c.on("ready", r).on("error", j).connect({
    host: "194.67.111.193",
    port: 22,
    username: "root",
    password: "ItTe0joc5o9uYgcI",
  }),
);

const cmd = `for u in https://slepaya-tg-proxy.delightful-rotate.workers.dev https://httpbingo.org/get https://postman-echo.com/get https://1.1.1.1; do
  code=$(curl -4 -sS --max-time 12 -o /tmp/out -w "%{http_code}" "$u" || echo fail)
  echo "CODE=$code URL=$u"
  head -c 120 /tmp/out; echo; echo ---
done`;

await new Promise((resolve, reject) => {
  c.exec(cmd, (e, s) => {
    if (e) return reject(e);
    s.on("data", (d) => process.stdout.write(d));
    s.stderr.on("data", (d) => process.stderr.write(d));
    s.on("close", (code) => {
      c.end();
      resolve(code);
    });
  });
});
