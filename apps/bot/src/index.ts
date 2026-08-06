import { Bot, Context, InlineKeyboard, Keyboard, webhookCallback } from "grammy";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";

const token = required("BOT_TOKEN");
const webAppUrl = process.env.WEBAPP_URL ?? "http://localhost:5173";
const apiUrl = process.env.INTERNAL_API_URL ?? "http://localhost:3000";
const apiKey = required("INTERNAL_API_KEY");
const webhookUrl = process.env.WEBHOOK_URL;
const telegramApiRoot = process.env.TELEGRAM_API_ROOT?.replace(/\/+$/, "");
const webhookReplyOnly = process.env.WEBHOOK_REPLY_ONLY === "1";

const botInfo = {
  id: 8898767852,
  is_bot: true as const,
  first_name: "Слепая",
  username: "Slepayia_bot",
  can_join_groups: true,
  can_read_all_group_messages: false,
  supports_inline_queries: false,
  supports_guest_queries: false,
  can_connect_to_business: false,
  has_main_web_app: false,
  has_topics_enabled: false,
  allows_users_to_create_topics: false,
  can_manage_bots: false,
  supports_join_request_queries: false,
} as const;

const bot = new Bot(token, {
  botInfo: botInfo as never,
  client: {
    ...(telegramApiRoot ? { apiRoot: telegramApiRoot } : {}),
    ...(webhookReplyOnly
      ? { canUseWebhookReply: (method: string) => method === "sendMessage" }
      : {}),
  },
});

type Zodiac =
  | "aries" | "taurus" | "gemini" | "cancer" | "leo" | "virgo"
  | "libra" | "scorpio" | "sagittarius" | "capricorn" | "aquarius" | "pisces";
type Draft = {
  step: "disclaimer" | "name" | "date" | "zodiac" | "time" | "timezone" | "confirm";
  name?: string; birthDate?: string; zodiac?: Zodiac; birthTime?: string | null; timezone?: string;
};
const drafts = new Map<number, Draft>();
const zodiacLabels: Record<Zodiac, string> = {
  aries: "Овен", taurus: "Телец", gemini: "Близнецы", cancer: "Рак", leo: "Лев", virgo: "Дева",
  libra: "Весы", scorpio: "Скорпион", sagittarius: "Стрелец", capricorn: "Козерог",
  aquarius: "Водолей", pisces: "Рыбы",
};

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required`);
  return value;
}
function userId(ctx: Context): number | undefined {
  return ctx.from?.id;
}
function screenUrl(screen: string) {
  return `${webAppUrl}${webAppUrl.includes("?") ? "&" : "?"}screen=${screen}`;
}

/** Кнопка «МЕНЮ» внизу слева — открывает разделы */
function menuButton() {
  return new Keyboard().text("МЕНЮ").resized().persistent();
}

/** Меню разделов: сразу Mini App без лишнего «Открыть» */
function sectionsMenu() {
  return new InlineKeyboard()
    .webApp("Гороскоп", screenUrl("horoscope"))
    .webApp("Сны", screenUrl("dreams"))
    .row()
    .webApp("Чат", screenUrl("chat"))
    .webApp("Игра", screenUrl("game"));
}

function zodiacKeyboard() {
  const k = new Keyboard();
  Object.entries(zodiacLabels).forEach(([, label], i) => {
    k.text(label);
    if (i % 3 === 2) k.row();
  });
  return k.resized().oneTime();
}

async function internal(path: string, init: RequestInit = {}) {
  const response = await fetch(`${apiUrl}${path}`, {
    ...init,
    headers: { "content-type": "application/json", "x-internal-api-key": apiKey, ...init.headers },
  });
  if (!response.ok) throw new Error(`Internal API ${response.status}: ${await response.text()}`);
  return response.status === 204 ? undefined : response.json();
}

function zodiacFromDate(value: string): Zodiac | undefined {
  const match = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(value);
  if (!match) return undefined;
  const day = Number(match[1]), month = Number(match[2]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return undefined;
  const md = month * 100 + day;
  if (md >= 321 && md <= 419) return "aries"; if (md <= 520) return "taurus";
  if (md <= 620) return "gemini"; if (md <= 722) return "cancer";
  if (md <= 822) return "leo"; if (md <= 922) return "virgo";
  if (md <= 1022) return "libra"; if (md <= 1121) return "scorpio";
  if (md <= 1221) return "sagittarius"; if (md <= 1231 || md <= 119) return "capricorn";
  if (md <= 218) return "aquarius"; return "pisces";
}
function isoDate(value: string) {
  const [d, m, y] = value.split(".");
  return `${y}-${m}-${d}`;
}

async function begin(ctx: Context) {
  const id = userId(ctx);
  if (!id) return;
  const profile = await internal(`/internal/bot/users/${id}`).catch(() => undefined) as
    | { onboardingCompletedAt?: string; onboardingDraft?: Draft }
    | undefined;
  if (profile?.onboardingCompletedAt) {
    await ctx.reply("Рада тебя видеть. Я рядом.", { reply_markup: menuButton() });
    return;
  }
  drafts.set(id, profile?.onboardingDraft ?? { step: "disclaimer" });
  await resume(ctx);
}

async function resume(ctx: Context) {
  const id = userId(ctx);
  const draft = id ? drafts.get(id) : undefined;
  if (!draft) return;
  if (draft.step === "disclaimer") {
    await ctx.reply(
      "Я Внучка Слепой. Здесь можно спокойно прислушаться к себе.\n\nКонтент развлекательный: это не медицинская, финансовая, юридическая или психологическая консультация.",
      { reply_markup: new Keyboard().text("Понятно").resized().oneTime() },
    );
  }
  if (draft.step === "name") await ctx.reply("Как мне к тебе обращаться?");
  if (draft.step === "date") await ctx.reply("Когда ты родилась? Напиши дату в формате ДД.ММ.ГГГГ.");
  if (draft.step === "zodiac") {
    await ctx.reply(`По дате вижу: ${zodiacLabels[draft.zodiac!]}. Если нужно, поправь.`, {
      reply_markup: zodiacKeyboard(),
    });
  }
  if (draft.step === "time") {
    await ctx.reply("Знаешь время рождения? Напиши ЧЧ:ММ или выбери кнопку.", {
      reply_markup: new Keyboard().text("Не знаю").resized().oneTime(),
    });
  }
  if (draft.step === "timezone") {
    await ctx.reply(
      "Часовой пояс оставим Europe/Moscow? Можно написать город или IANA-зону, например Asia/Yekaterinburg.",
      { reply_markup: new Keyboard().text("Europe/Moscow").resized().oneTime() },
    );
  }
  if (draft.step === "confirm") {
    await ctx.reply(
      `Проверь, пожалуйста:\nИмя: ${draft.name}\nДата: ${draft.birthDate}\nЗнак: ${zodiacLabels[draft.zodiac!]}\nВремя: ${draft.birthTime ?? "не знаю"}\nЧасовой пояс: ${draft.timezone}`,
      { reply_markup: new Keyboard().text("Сохранить").text("Начать заново").resized().oneTime() },
    );
  }
}

async function persistDraft(ctx: Context, draft: Draft) {
  const id = userId(ctx);
  if (!id) return;
  drafts.set(id, draft);
  await internal(`/internal/bot/users/${id}/onboarding`, {
    method: "PUT",
    body: JSON.stringify({ draft, telegram: ctx.from }),
  }).catch(console.error);
}

bot.command("start", begin);

bot.hears("МЕНЮ", async (ctx) => {
  await ctx.reply("Выбери раздел:", {
    reply_markup: sectionsMenu(),
  });
});

bot.on("message:text", async (ctx) => {
  const id = userId(ctx);
  const text = ctx.message.text.trim();
  if (!id || text.startsWith("/") || text === "МЕНЮ") return;
  const draft = drafts.get(id);
  if (!draft) return;
  if (draft.step === "disclaimer" && text === "Понятно") {
    draft.step = "name";
    await persistDraft(ctx, draft);
    return resume(ctx);
  }
  if (draft.step === "name" && text.length >= 2 && text.length <= 50) {
    draft.name = text;
    draft.step = "date";
    await persistDraft(ctx, draft);
    return resume(ctx);
  }
  if (draft.step === "date") {
    const zodiac = zodiacFromDate(text);
    if (!zodiac) return void ctx.reply("Напиши дату так: 05.11.1992.");
    draft.birthDate = text;
    draft.zodiac = zodiac;
    draft.step = "zodiac";
    await persistDraft(ctx, draft);
    return resume(ctx);
  }
  if (draft.step === "zodiac") {
    const entry = Object.entries(zodiacLabels).find(([, label]) => label === text);
    if (!entry) return void ctx.reply("Выбери знак кнопкой.");
    draft.zodiac = entry[0] as Zodiac;
    draft.step = "time";
    await persistDraft(ctx, draft);
    return resume(ctx);
  }
  if (draft.step === "time") {
    if (text !== "Не знаю" && !/^([01]\d|2[0-3]):[0-5]\d$/.test(text)) {
      return void ctx.reply("Напиши время в формате ЧЧ:ММ или выбери «Не знаю».");
    }
    draft.birthTime = text === "Не знаю" ? null : text;
    draft.step = "timezone";
    await persistDraft(ctx, draft);
    return resume(ctx);
  }
  if (draft.step === "timezone") {
    draft.timezone = text === "Europe/Moscow" || text.includes("/") ? text : "Europe/Moscow";
    draft.step = "confirm";
    await persistDraft(ctx, draft);
    return resume(ctx);
  }
  if (draft.step === "confirm" && text === "Начать заново") {
    drafts.set(id, { step: "disclaimer" });
    return resume(ctx);
  }
  if (draft.step === "confirm" && text === "Сохранить") {
    await internal(`/internal/bot/users/${id}`, {
      method: "PUT",
      body: JSON.stringify({
        telegram: ctx.from,
        displayName: draft.name,
        birthDate: isoDate(draft.birthDate!),
        zodiacSign: draft.zodiac,
        birthTime: draft.birthTime,
        timezone: draft.timezone,
        onboardingCompleted: true,
      }),
    });
    drafts.delete(id);
    await ctx.reply(`${draft.name}, готово. Буду рядом, когда захочется заглянуть в день.`, {
      reply_markup: menuButton(),
    });
  }
});

/** UTF-8 webhook server — иначе кириллица в кнопках превращается в ??? */
function createUtf8WebhookServer() {
  const handle = webhookCallback(bot, "http");
  return createServer((req: IncomingMessage, res: ServerResponse) => {
    const originalEnd = res.end.bind(res);
    res.end = ((chunk?: unknown, encoding?: BufferEncoding | (() => void), cb?: () => void) => {
      if (!res.getHeader("content-type")) {
        res.setHeader("content-type", "application/json; charset=utf-8");
      }
      if (typeof chunk === "string") {
        const buf = Buffer.from(chunk, "utf8");
        return originalEnd(buf, cb ?? (typeof encoding === "function" ? encoding : undefined));
      }
      if (typeof encoding === "function") return originalEnd(chunk as never, encoding);
      return originalEnd(chunk as never, encoding as BufferEncoding, cb);
    }) as typeof res.end;
    return handle(req, res);
  });
}

async function run() {
  const skipSetWebhook = process.env.SKIP_SET_WEBHOOK === "1";
  if (webhookUrl) {
    if (!skipSetWebhook) {
      try {
        await bot.api.setWebhook(webhookUrl);
      } catch (error) {
        console.error("setWebhook failed, continuing to listen anyway:", error);
      }
    } else {
      console.log("SKIP_SET_WEBHOOK=1 — listening only");
    }
    createUtf8WebhookServer().listen(Number(process.env.PORT ?? 3001), () =>
      console.log("Bot webhook server started on", process.env.PORT ?? 3001),
    );
  } else {
    await bot.api.deleteWebhook({ drop_pending_updates: false });
    await bot.start();
    console.log("Bot polling started");
  }
}
run().catch((error) => {
  console.error(error);
  process.exit(1);
});
