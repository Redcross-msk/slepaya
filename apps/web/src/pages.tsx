import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Icon } from "./components/Icons";
import { SectionState } from "./components/SectionState";
import { ZodiacOrb3D } from "./components/platform/ZodiacOrb3D";
import { DailyCardWidget } from "./components/platform/DailyCardWidget";
import { DreamAnalysisPanel } from "./components/dreams/DreamAnalysisPanel";
import { GameShell } from "./components/game/GameShell";
import { IdleGameScreen } from "./components/game/IdleGameScreen";
import { getConstellation, getNatalDailyEnergies, getZodiacName } from "./data/natal";
import { dreamMoods, generateDreamAnalysis } from "./data/dreams";
import { api, withDemo } from "./lib/api";
import { telegram } from "./lib/telegram";
import type { Dream as PanelDream, ZodiacSign } from "./types";

type Usage = { limit: number; used: number; remaining: number };
type User = {
  displayName?: string | null;
  zodiacSign?: string | null;
  birthDate?: string | null;
  birthTime?: string | null;
  timezone?: string;
  notifications?: Record<string, boolean>;
  subscriptionUntil?: string | null;
};
type Me = { user: User; premium: boolean; limits: { chat: Usage; dreams: Usage } };
type Energy = { label: string; value: number };
type DailyCard = { name: string; theme: string; meaning: string; slug: string };
type Horoscope = {
  sign: string;
  texts: Record<"general" | "finance" | "love", { body: string; ritualLine?: string | null } | null>;
  energies?: Energy[];
  dailyCard?: DailyCard;
  disclaimer?: string;
};
type ApiDream = {
  id: string;
  title?: string | null;
  body: string;
  dreamDate: string;
  status: string;
  atmosphere?: string | null;
  analysis?: unknown;
  matchedSymbols?: { keyword?: string; label?: string }[] | unknown;
};

const today = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", weekday: "long" }).format(new Date());
const demoMe: Me = {
  user: { displayName: "Марина", zodiacSign: "scorpio", birthDate: "1992-11-05", timezone: "Europe/Moscow", notifications: { horoscope: true } },
  premium: false,
  limits: { chat: { limit: 3, used: 0, remaining: 3 }, dreams: { limit: 3, used: 0, remaining: 3 } },
};
const demoHoroscope: Horoscope = {
  sign: "scorpio",
  texts: {
    general: { body: "Сегодня не нужно торопить события. Одна спокойная пауза даст больше, чем десять объяснений.", ritualLine: "Вечером прислушайтесь к случайному приглашению." },
    finance: { body: "День хорош для ревизии, но не для спешных покупок.", ritualLine: "Отложите решение до завтра." },
    love: { body: "Мягкий вопрос окажется сильнее уверенного ответа.", ritualLine: "Позвольте человеку рядом договорить." },
  },
  disclaimer: "Гороскоп носит развлекательный характер и не является рекомендацией или призывом к действию.",
};
const signDates: Record<string, string> = {
  aries: "21 марта — 20 апреля",
  taurus: "21 апреля — 21 мая",
  gemini: "22 мая — 21 июня",
  cancer: "22 июня — 22 июля",
  leo: "23 июля — 21 августа",
  virgo: "22 августа — 23 сентября",
  libra: "24 сентября — 23 октября",
  scorpio: "24 октября — 22 ноября",
  sagittarius: "23 ноября — 21 декабря",
  capricorn: "22 декабря — 20 января",
  aquarius: "21 января — 19 февраля",
  pisces: "20 февраля — 20 марта",
};
const signNames: Record<string, string> = {
  aries: "Овен", taurus: "Телец", gemini: "Близнецы", cancer: "Рак", leo: "Лев", virgo: "Дева",
  libra: "Весы", scorpio: "Скорпион", sagittarius: "Стрелец", capricorn: "Козерог", aquarius: "Водолей", pisces: "Рыбы",
};
const DISCLAIMER = "Гороскоп носит развлекательный характер и не является рекомендацией или призывом к действию.";

const toDateInput = (value?: string | null) => (value ? value.slice(0, 10) : "");
const toTimeInput = (value?: string | null) => (value ? value.slice(11, 16) : "");
const analysisText = (analysis: unknown) =>
  typeof analysis === "string"
    ? analysis
    : analysis && typeof analysis === "object"
      ? Object.values(analysis as Record<string, unknown>).filter((v) => typeof v === "string").join(" ")
      : "";

function isZodiacSign(value?: string | null): value is ZodiacSign {
  return Boolean(value && value in signNames);
}

function mapApiDream(item: ApiDream): PanelDream {
  const symbols = Array.isArray(item.matchedSymbols)
    ? (item.matchedSymbols as { keyword?: string; label?: string }[])
        .map((s) => s.keyword ?? s.label ?? "")
        .filter(Boolean)
    : [];
  const base: Partial<PanelDream> = {
    id: item.id,
    title: item.title || "Сон без названия",
    description: item.body,
    date: item.dreamDate.slice(0, 10),
    mood: item.atmosphere || "neutral",
    characters: [],
    places: [],
    symbols,
    recurring: false,
    personalNote: "",
  };
  const generated = generateDreamAnalysis(base);
  const apiSummary = analysisText(item.analysis);
  return {
    ...(base as PanelDream),
    analysis: {
      ...generated,
      summary: apiSummary || generated.summary,
    },
  };
}

const entries = [
  { to: "/horoscope", icon: "star" as const, no: "01", title: "Звёзды на сегодня", text: "Ваш личный прогноз и знак дня" },
  { to: "/dreams", icon: "moon" as const, no: "02", title: "Тетрадь снов", text: "Запишите то, что помните" },
  { to: "/chat", icon: "chat" as const, no: "03", title: "Чат с Внучкой", text: "Когда нужен тихий ответ" },
  { to: "/game", icon: "game" as const, no: "04", title: "Книга судеб", text: "Прикоснитесь к странице" },
];

export function HomePage() {
  const [me, setMe] = useState<Me | null>(null);
  useEffect(() => {
    withDemo(() => api<Me>("/me"), demoMe).then(setMe);
  }, []);
  return (
    <section className="page home-page fade-in">
      <div className="topline">
        <span className="brand">СЛЕПАЯ</span>
        <Link to="/profile" aria-label="Открыть профиль">
          <Icon name="settings" />
        </Link>
      </div>
      <header className="home-hero">
        <p className="eyebrow">Ваш вечерний ритуал</p>
        <h1>
          Стол
          <br />
          <em>Слепой</em>
        </h1>
        <div className="candle-line">
          <i />
          <span>Тихий свет. Честные знаки.</span>
        </div>
      </header>
      <p className="greeting">
        Добрый вечер, <strong>{me?.user.displayName || "гость"}.</strong>
        <br />
        Что привело вас к столу сегодня?
      </p>
      <div className="entry-list">
        {entries.map((entry) => (
          <Link className="section-entry" to={entry.to} key={entry.to}>
            <span className="entry-number">{entry.no}</span>
            <span className="entry-icon">
              <Icon name={entry.icon} />
            </span>
            <span className="entry-copy">
              <strong>{entry.title}</strong>
              <small>{entry.text}</small>
            </span>
            <Icon name="arrow" className="entry-arrow" />
          </Link>
        ))}
      </div>
    </section>
  );
}

export function HoroscopePage() {
  const [segment, setSegment] = useState<keyof Horoscope["texts"]>("general");
  const [data, setData] = useState<Horoscope | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    setError(false);
    setData(null);
    try {
      const [horoscope, profile] = await Promise.all([
        withDemo(() => api<Horoscope>("/horoscope/today"), demoHoroscope),
        withDemo(() => api<Me>("/me"), demoMe),
      ]);
      setMe(profile);
      setData(horoscope);
    } catch {
      setError(true);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const sign = (data?.sign || me?.user.zodiacSign || "scorpio") as ZodiacSign;
  const birthDate = toDateInput(me?.user.birthDate) || sign;
  const energies = useMemo(() => {
    if (data?.energies?.length) return data.energies;
    return getNatalDailyEnergies(sign, birthDate);
  }, [data?.energies, sign, birthDate]);

  if (error) return <section className="page"><SectionState state="error" title="Прогноз пока молчит" onRetry={load} /></section>;
  if (!data) return <section className="page"><SectionState state="loading" title="Загружаем прогноз" /></section>;

  const note = data.texts[segment] ?? { body: "Для этого раздела пока нет знака.", ritualLine: "" };
  const labels: Record<keyof Horoscope["texts"], string> = { general: "Общий", finance: "Финансы", love: "Любовь" };
  const constellation = getConstellation(sign);

  return (
    <section className="page horoscope-page fade-in">
      <header className="page-header horoscope-title-block">
        <div>
          <p className="eyebrow">{today}</p>
          <h1>{getZodiacName(sign)}</h1>
          <p className="sign-date">{signDates[sign] ?? ""}</p>
        </div>
      </header>

      <ZodiacOrb3D constellation={constellation} className="horoscope-orb" />

      <div className="energy-bars" aria-label="Энергии дня">
        {energies.map((item) => (
          <div className="energy-bar" key={item.label}>
            <div className="energy-bar-meta">
              <span>{item.label}</span>
              <b>{item.value}%</b>
            </div>
            <div className="energy-bar-track">
              <i style={{ width: `${Math.min(100, Math.max(0, item.value))}%` }} />
            </div>
          </div>
        ))}
      </div>

      <div className="horoscope-content">
        <div className="segmented" role="tablist">
          {(Object.keys(labels) as (keyof Horoscope["texts"])[]).map((item) => (
            <button
              role="tab"
              aria-selected={segment === item}
              className={segment === item ? "selected" : ""}
              onClick={() => setSegment(item)}
              key={item}
            >
              {labels[item]}
            </button>
          ))}
        </div>
        <article className="oracle-card">
          <span className="card-label">ГОРОСКОП НА СЕГОДНЯ</span>
          <p>{note.body}</p>
          {note.ritualLine && (
            <div>
              <span>
                Ритуал <b>{note.ritualLine}</b>
              </span>
            </div>
          )}
        </article>
        <p className="horoscope-disclaimer">{data.disclaimer || DISCLAIMER}</p>
      </div>

      <div className="daily-card-slot">
        <DailyCardWidget zodiacSign={isZodiacSign(sign) ? sign : undefined} />
      </div>
    </section>
  );
}

export function DreamsPage() {
  const navigate = useNavigate();
  const [writing, setWriting] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [atmosphere, setAtmosphere] = useState<string>(dreamMoods[0].id);
  const [dreams, setDreams] = useState<ApiDream[] | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [limitMsg, setLimitMsg] = useState("");
  const [error, setError] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setError(false);
    try {
      const [list, profile] = await Promise.all([
        withDemo(() => api<ApiDream[]>("/dreams"), []),
        withDemo(() => api<Me>("/me"), demoMe),
      ]);
      setDreams(list);
      setMe(profile);
    } catch {
      setError(true);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (title.trim().length < 2) return;
    setSaving(true);
    setLimitMsg("");
    try {
      const created = await api<ApiDream>("/dreams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim(), body: body.trim() || title.trim(), atmosphere }),
      });
      setDreams((current) => [created, ...(current ?? [])]);
      setTitle("");
      setBody("");
      setAtmosphere(dreamMoods[0].id);
      setWriting(false);
    } catch (err) {
      const status = (err as Error & { status?: number; body?: { error?: string; nextAt?: string } }).status;
      const payload = (err as Error & { body?: { error?: string; nextAt?: string } }).body;
      if (status === 429 || payload?.error === "daily_limit") {
        const next = payload?.nextAt ? new Date(payload.nextAt) : null;
        const nextLabel = next
          ? new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(next)
          : "05:00";
        setLimitMsg(`Лимит на сегодня исчерпан. Следующая запись будет доступна после 5:00 (${nextLabel}).`);
        return;
      }
      const created = await withDemo(
        async () => {
          throw err;
        },
        {
          id: String(Date.now()),
          title: title.trim(),
          body: body.trim() || title.trim(),
          atmosphere,
          dreamDate: new Date().toISOString(),
          status: "ready",
        }
      );
      setDreams((current) => [created, ...(current ?? [])]);
      setTitle("");
      setBody("");
      setWriting(false);
    } finally {
      setSaving(false);
    }
  };

  const latest = (dreams ?? []).slice(0, 3);
  const panelDreams = (dreams ?? []).map(mapApiDream);

  return (
    <section className="page fade-in">
      <header className="page-header">
        <div>
          <h1>Тетрадь снов</h1>
        </div>
      </header>

      <button className="button button-primary dream-add-btn" type="button" onClick={() => setWriting(true)}>
        ДОБАВИТЬ СОН
      </button>

      {writing && (
        <form className="dream-form" onSubmit={save}>
          <label>
            Название
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Например: Дверь в тумане" required minLength={2} />
          </label>
          <label>
            Что осталось в памяти?
            <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Я шла по берегу и нашла..." />
          </label>
          <label>
            Атмосфера
            <select value={atmosphere} onChange={(e) => setAtmosphere(e.target.value)}>
              {dreamMoods.map((mood) => (
                <option value={mood.id} key={mood.id}>
                  {mood.emoji} {mood.name}
                </option>
              ))}
            </select>
          </label>
          {limitMsg && <p className="dream-limit-msg">{limitMsg}</p>}
          <div>
            <button type="button" className="button button-quiet" onClick={() => setWriting(false)}>
              Отмена
            </button>
            <button className="button button-primary" disabled={saving || title.trim().length < 2}>
              Сохранить
            </button>
          </div>
        </form>
      )}

      {limitMsg && !writing && <p className="dream-limit-msg">{limitMsg}</p>}

      {error ? (
        <SectionState state="error" title="Тетрадь пока недоступна" onRetry={load} />
      ) : !dreams ? (
        <SectionState state="loading" title="Открываем тетрадь" />
      ) : (
        <>
          <div className="journal-heading">
            <span>Последние записи</span>
            <span>{dreams.length} снов</span>
          </div>
          {latest.length ? (
            <div className="journal-list">
              {latest.map((item) => (
                <Link className="dream-row" to={`/dreams/${item.id}`} key={item.id}>
                  <time>
                    {new Intl.DateTimeFormat("ru-RU", { month: "short" }).format(new Date(item.dreamDate))}
                    <br />
                    <b>{new Date(item.dreamDate).getDate()}</b>
                  </time>
                  <div>
                    <h3>{item.title || "Сон без названия"}</h3>
                    <p>{item.body}</p>
                    <small>{analysisText(item.analysis) || (item.status === "ready" ? "Анализ готов" : "Анализируется")}</small>
                  </div>
                  <Icon name="arrow" />
                </Link>
              ))}
            </div>
          ) : (
            <SectionState state="empty" title="Записей пока нет" />
          )}
          {dreams.length > 0 && (
            <Link className="button button-quiet see-all-dreams" to="/dreams/all">
              Смотреть все сны
            </Link>
          )}
        </>
      )}

      <div className="dream-analysis-slot">
        <DreamAnalysisPanel
          dreams={panelDreams}
          isPremium={Boolean(me?.premium)}
          onSubscribe={() => navigate("/subscription")}
        />
      </div>
    </section>
  );
}

export function DreamsAllPage() {
  const [dreams, setDreams] = useState<ApiDream[] | null>(null);
  const [error, setError] = useState(false);
  const load = useCallback(async () => {
    setError(false);
    try {
      setDreams(await withDemo(() => api<ApiDream[]>("/dreams"), []));
    } catch {
      setError(true);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  return (
    <section className="page fade-in">
      <header className="page-header">
        <div>
          <p className="eyebrow">Архив</p>
          <h1>Все сны</h1>
        </div>
        <Link to="/dreams" className="text-button">
          Назад
        </Link>
      </header>
      {error ? (
        <SectionState state="error" title="Не удалось загрузить сны" onRetry={load} />
      ) : !dreams ? (
        <SectionState state="loading" title="Открываем архив" />
      ) : dreams.length === 0 ? (
        <SectionState state="empty" title="Записей пока нет" />
      ) : (
        <div className="journal-list">
          {dreams.map((item) => (
            <Link className="dream-row" to={`/dreams/${item.id}`} key={item.id}>
              <time>
                {new Intl.DateTimeFormat("ru-RU", { month: "short" }).format(new Date(item.dreamDate))}
                <br />
                <b>{new Date(item.dreamDate).getDate()}</b>
              </time>
              <div>
                <h3>{item.title || "Сон без названия"}</h3>
                <p>{item.body}</p>
                <small>{item.atmosphere ? dreamMoods.find((m) => m.id === item.atmosphere)?.name : "—"}</small>
              </div>
              <Icon name="arrow" />
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

export function DreamDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [dream, setDream] = useState<ApiDream | null>(null);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    setError(false);
    try {
      setDream(await withDemo(() => api<ApiDream>(`/dreams/${id}`), {
        id,
        title: "Сон",
        body: "Подробности сна появятся здесь.",
        dreamDate: new Date().toISOString(),
        status: "ready",
        atmosphere: "mysterious",
        analysis: { text: "Образы ещё складываются." },
      }));
    } catch {
      setError(true);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (error) return <section className="page"><SectionState state="error" title="Сон не найден" onRetry={load} /></section>;
  if (!dream) return <section className="page"><SectionState state="loading" title="Открываем запись" /></section>;

  const mood = dreamMoods.find((m) => m.id === dream.atmosphere);

  return (
    <section className="page fade-in">
      <header className="page-header">
        <div>
          <p className="eyebrow">
            {new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", year: "numeric" }).format(new Date(dream.dreamDate))}
          </p>
          <h1>{dream.title || "Сон без названия"}</h1>
        </div>
        <Link to="/dreams" className="text-button">
          Назад
        </Link>
      </header>
      {mood && (
        <p className="dream-mood-badge">
          {mood.emoji} {mood.name}
        </p>
      )}
      <article className="oracle-card dream-detail-body">
        <p>{dream.body}</p>
      </article>
      <div className="analysis-block">
        <Icon name="spark" />
        <div>
          <b>Толкование</b>
          <p>{analysisText(dream.analysis) || "Дайте образам немного времени — толкование появится здесь."}</p>
        </div>
      </div>
    </section>
  );
}

export function ChatPage() {
  const navigate = useNavigate();
  const [paywall, setPaywall] = useState(false);
  const [threadId, setThreadId] = useState<string>();
  const [messages, setMessages] = useState<{ id?: string; role: string; body: string }[]>([
    { role: "assistant", body: "Я здесь. Расскажите, что сейчас не даёт вам покоя?" },
  ]);
  const [usage, setUsage] = useState<Usage>(demoMe.limits.chat);
  const [premium, setPremium] = useState(false);
  const [text, setText] = useState("");

  const load = useCallback(async () => {
    const [threadList, me] = await Promise.all([
      withDemo(() => api<{ id: string; title?: string | null; updatedAt: string }[]>("/chat/threads"), []),
      withDemo(() => api<Me>("/me"), demoMe),
    ]);
    setUsage(me.limits.chat);
    setPremium(me.premium);
    if (threadList[0]) {
      const thread = await withDemo(
        () => api<{ id: string; messages: { id?: string; role: string; body: string }[] }>(`/chat/threads/${threadList[0].id}`),
        { id: threadList[0].id, messages: [] }
      );
      setThreadId(thread.id);
      if (thread.messages.length) setMessages(thread.messages);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const send = async () => {
    if (!text.trim()) return;
    if (!premium && !usage.remaining) {
      setPaywall(true);
      return;
    }
    const body = text.trim();
    setText("");
    telegram.haptic("light");
    try {
      const reply = await api<{ threadId: string; answer: string; usage: Usage }>("/chat/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ threadId, body }),
      });
      setThreadId(reply.threadId);
      setMessages((items) => [...items, { role: "user", body }, { role: "assistant", body: reply.answer }]);
      setUsage(reply.usage);
    } catch (error) {
      if ((error as Error & { status?: number }).status === 429) {
        setPaywall(true);
        return;
      }
      const reply = await withDemo(
        async () => {
          throw error;
        },
        {
          threadId: threadId ?? "demo",
          answer: "Я слышу вас. Не ищите ответ снаружи, пока не задали себе самый простой вопрос.",
          usage: { ...usage, remaining: Math.max(0, usage.remaining - 1), used: usage.used + 1 },
        }
      );
      setThreadId(reply.threadId);
      setMessages((items) => [...items, { role: "user", body }, { role: "assistant", body: reply.answer }]);
      setUsage(reply.usage);
    }
  };

  const limitLabel = premium || usage.limit >= 9999 ? "∞" : `${usage.remaining} / ${usage.limit}`;

  return (
    <section className="page chat-page chat-page-fixed fade-in">
      <header className="chat-header chat-header-sticky">
        <div className="oracle-presence">
          <i />
          <span>Внучка Слепой</span>
          <small>внимательно слушает</small>
        </div>
        <span className="chat-limit">{limitLabel}</span>
      </header>
      <div className="message-list">
        {messages.map((message, i) => (
          <div className={`message ${message.role === "user" ? "mine" : ""}`} key={message.id ?? i}>
            {message.body}
          </div>
        ))}
      </div>
      <div className="chat-compose chat-compose-sticky">
        <div className="chips">
          <button type="button" onClick={() => setText("Что мне важно услышать сегодня?")}>
            Что мне важно услышать?
          </button>
          <button type="button" onClick={() => setText("Как отпустить тревогу?")}>
            Как отпустить тревогу?
          </button>
        </div>
        <div className="input-row">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()}
            placeholder="Напишите Внучке..."
          />
          <button type="button" onClick={send} aria-label="Отправить">
            <Icon name="arrow" />
          </button>
        </div>
      </div>
      {paywall && (
        <div className="sheet-backdrop">
          <section className="paywall-sheet">
            <Icon name="lock" />
            <p className="eyebrow">Лимит на сегодня</p>
            <h2>Пусть разговор продолжится</h2>
            <p>С премиумом Слепая будет рядом без ограничений.</p>
            <button className="button button-primary" type="button" onClick={() => navigate("/subscription")}>
              Открыть премиум
            </button>
            <button className="text-button" type="button" onClick={() => setPaywall(false)}>
              Позже
            </button>
          </section>
        </div>
      )}
    </section>
  );
}

export function GamePage() {
  const [me, setMe] = useState<Me | null>(null);
  useEffect(() => {
    withDemo(() => api<Me>("/me"), demoMe).then(setMe);
  }, []);
  if (!me) return <section className="page"><SectionState state="loading" title="Открываем кабинет" /></section>;
  return (
    <GameShell isPremium={me.premium}>
      <IdleGameScreen />
    </GameShell>
  );
}

export function ProfilePage() {
  const [saved, setSaved] = useState(false);
  const [me, setMe] = useState<Me | null>(null);
  const [error, setError] = useState(false);
  const load = useCallback(async () => {
    setError(false);
    try {
      setMe(await withDemo(() => api<Me>("/me"), demoMe));
    } catch {
      setError(true);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const updated = await withDemo(
      () =>
        api<User>("/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            displayName: data.get("displayName"),
            zodiacSign: data.get("zodiacSign"),
            birthDate: data.get("birthDate") || undefined,
            birthTime: data.get("birthTime") || null,
            timezone: data.get("timezone"),
            notifications: { horoscope: data.get("notifications") === "on" },
          }),
        }),
      me!.user
    );
    setMe((current) => (current ? { ...current, user: updated } : current));
    setSaved(true);
  };
  if (error) return <section className="page"><SectionState state="error" title="Профиль пока недоступен" onRetry={load} /></section>;
  if (!me) return <section className="page"><SectionState state="loading" title="Открываем профиль" /></section>;
  const user = me.user;
  return (
    <section className="page profile-page fade-in">
      <header className="page-header">
        <div>
          <p className="eyebrow">Ваше пространство</p>
          <h1>Профиль</h1>
        </div>
      </header>
      <section className="profile-card">
        <div className="avatar">{(user.displayName || "Г").slice(0, 1)}</div>
        <div>
          <b>{user.displayName || "гость"}</b>
          <p>
            {signNames[user.zodiacSign ?? ""] || "Знак не указан"} · {user.timezone || "Часовой пояс не указан"}
          </p>
        </div>
        {me.premium && <span className="premium-tag">Премиум</span>}
      </section>
      <form className="profile-form" onSubmit={save}>
        <label>
          Имя
          <input name="displayName" defaultValue={user.displayName ?? ""} />
        </label>
        <label>
          Знак
          <select name="zodiacSign" defaultValue={user.zodiacSign ?? ""}>
            <option value="">Не указан</option>
            {Object.entries(signNames).map(([value, label]) => (
              <option value={value} key={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <div className="form-grid">
          <label>
            Дата рождения
            <input name="birthDate" type="date" defaultValue={toDateInput(user.birthDate)} />
          </label>
          <label>
            Время
            <input name="birthTime" type="time" defaultValue={toTimeInput(user.birthTime)} />
          </label>
        </div>
        <label>
          Часовой пояс
          <select name="timezone" defaultValue={user.timezone ?? "Europe/Moscow"}>
            <option value="Europe/Moscow">Москва (UTC+3)</option>
            <option value="Asia/Yekaterinburg">Екатеринбург (UTC+5)</option>
            <option value="Asia/Novosibirsk">Новосибирск (UTC+7)</option>
          </select>
        </label>
        <label className="toggle-label">
          Напоминать о прогнозе <input name="notifications" type="checkbox" defaultChecked={user.notifications?.horoscope ?? false} />
          <span />
        </label>
        <button className="button button-primary">Сохранить изменения</button>
        {saved && <small className="success">Изменения сохранены</small>}
      </form>
      <section className="limits">
        <p className="eyebrow">Бесплатные лимиты</p>
        <div>
          <span>
            Чат <b>{me.premium ? "∞" : `${me.limits.chat.remaining} из ${me.limits.chat.limit} / сутки`}</b>
          </span>
          <span>
            Сны <b>1 в сутки (с 05:00)</b>
          </span>
        </div>
        <Link className="button button-quiet" to="/subscription" style={{ marginTop: 12, display: "inline-block" }}>
          О премиуме
        </Link>
      </section>
    </section>
  );
}

export function SubscriptionPage() {
  return (
    <section className="page fade-in subscription-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Премиум</p>
          <h1>Подписка</h1>
        </div>
        <Link to="/" className="text-button">
          Назад
        </Link>
      </header>
      <article className="oracle-card">
        <span className="card-label">Что открывает премиум</span>
        <ul className="subscription-list">
          <li>Безлимитный чат с Внучкой</li>
          <li>Полный анализ снов и статистика</li>
          <li>Улучшения и привилегии в игре</li>
        </ul>
        <p className="subscription-note">Оплата через Telegram Stars скоро появится. Пока премиум можно получить у администратора.</p>
        <Link className="button button-primary" to="/profile">
          К профилю
        </Link>
      </article>
    </section>
  );
}

export function NotFoundPage() {
  return (
    <section className="page state-page">
      <Icon name="spark" />
      <h1>Эта дверь ведёт в тишину</h1>
      <p>Попробуйте вернуться к столу.</p>
      <Link className="button button-primary" to="/">
        К столу
      </Link>
    </section>
  );
}
