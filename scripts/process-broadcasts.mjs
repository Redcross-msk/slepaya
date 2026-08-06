import { createHmac } from "node:crypto";

/**
 * Runs on GitHub Actions (or any host that can reach api.telegram.org).
 * VPS in RU often cannot — this relay delivers admin broadcasts.
 *
 * Env:
 *   BOT_TOKEN
 *   INTERNAL_API_URL  e.g. https://xn--80aaakgo7a.xn--p1ai/internal/bot
 *   INTERNAL_API_KEY
 */
const token = process.env.BOT_TOKEN;
const api = (process.env.INTERNAL_API_URL || "").replace(/\/+$/, "");
const key = process.env.INTERNAL_API_KEY;

if (!token || !api || !key) {
  console.error("BOT_TOKEN, INTERNAL_API_URL, INTERNAL_API_KEY required");
  process.exit(1);
}

const headers = {
  "content-type": "application/json",
  "x-internal-api-key": key,
};

const pending = await fetch(`${api}/broadcasts/pending`, { headers }).then((r) => {
  if (!r.ok) throw new Error(`pending ${r.status}`);
  return r.json();
});

const items = pending.items ?? [];
console.log(`Pending: ${items.length}`);

for (const job of items) {
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        chat_id: job.telegramId,
        text: job.text,
        disable_notification: false,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      throw new Error(data.description || `HTTP ${res.status}`);
    }
    await fetch(`${api}/broadcasts/${job.id}/ack`, {
      method: "POST",
      headers,
      body: JSON.stringify({ ok: true }),
    });
    console.log("OK", job.id, job.telegramId);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await fetch(`${api}/broadcasts/${job.id}/ack`, {
      method: "POST",
      headers,
      body: JSON.stringify({ ok: false, error: message }),
    });
    console.error("FAIL", job.id, message);
  }
}

// silence unused import if tree-shaken oddly
void createHmac;
