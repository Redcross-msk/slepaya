import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Icon } from "./components/Icons";
import { ZodiacScene } from "./components/ZodiacScene";
import { SectionState } from "./components/SectionState";
import { api, withDemo } from "./lib/api";
import { telegram } from "./lib/telegram";

const today = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", weekday: "long" }).format(new Date());
type Usage = { limit: number; used: number; remaining: number };
type User = { displayName?: string | null; zodiacSign?: string | null; birthDate?: string | null; birthTime?: string | null; timezone?: string; notifications?: Record<string, boolean>; subscriptionUntil?: string | null };
type Me = { user: User; premium: boolean; limits: { chat: Usage; dreams: Usage } };
type Horoscope = { sign: string; texts: Record<"general" | "finance" | "love", { body: string; ritualLine?: string | null } | null> };
type Dream = { id: string; title?: string | null; body: string; dreamDate: string; status: string; analysis?: unknown };
type Thread = { id: string; title?: string | null; updatedAt: string; messages?: { body: string }[] };
type Message = { id?: string; role: string; body: string };
type GameProfile = { xp: number; energy: number; maxEnergy: number; level: number; streak: number };

const demoMe: Me = { user: { displayName: "Марина", zodiacSign: "scorpio", timezone: "Europe/Moscow", notifications: { horoscope: true } }, premium: false, limits: { chat: { limit: 3, used: 0, remaining: 3 }, dreams: { limit: 3, used: 0, remaining: 3 } } };
const demoHoroscope: Horoscope = { sign: "scorpio", texts: { general: { body: "Сегодня не нужно торопить события. Одна спокойная пауза даст больше, чем десять объяснений.", ritualLine: "Вечером прислушайтесь к случайному приглашению." }, finance: { body: "День хорош для ревизии, но не для спешных покупок.", ritualLine: "Отложите решение до завтра." }, love: { body: "Мягкий вопрос окажется сильнее уверенного ответа.", ritualLine: "Позвольте человеку рядом договорить." } } };
const demoGame: GameProfile = { xp: 120, energy: 7, maxEnergy: 7, level: 2, streak: 1 };
const signNames: Record<string, string> = { aries: "Овен", taurus: "Телец", gemini: "Близнецы", cancer: "Рак", leo: "Лев", virgo: "Дева", libra: "Весы", scorpio: "Скорпион", sagittarius: "Стрелец", capricorn: "Козерог", aquarius: "Водолей", pisces: "Рыбы" };
const signDates: Record<string, string> = { aries: "21 марта — 20 апреля", taurus: "21 апреля — 21 мая", gemini: "22 мая — 21 июня", cancer: "22 июня — 22 июля", leo: "23 июля — 21 августа", virgo: "22 августа — 23 сентября", libra: "24 сентября — 23 октября", scorpio: "24 октября — 22 ноября", sagittarius: "23 ноября — 21 декабря", capricorn: "22 декабря — 20 января", aquarius: "21 января — 19 февраля", pisces: "20 февраля — 20 марта" };
const toDateInput = (value?: string | null) => value ? value.slice(0, 10) : "";
const toTimeInput = (value?: string | null) => value ? value.slice(11, 16) : "";
const analysisText = (analysis: unknown) => typeof analysis === "string" ? analysis : analysis && typeof analysis === "object" ? Object.values(analysis as Record<string, unknown>).filter((value) => typeof value === "string").join(" ") : "";
const entries = [
  { to: "/horoscope", icon: "star" as const, no: "01", title: "Звёзды на сегодня", text: "Ваш личный прогноз и знак дня" },
  { to: "/dreams", icon: "moon" as const, no: "02", title: "Тетрадь снов", text: "Запишите то, что помните" },
  { to: "/chat", icon: "chat" as const, no: "03", title: "Чат с Внучкой", text: "Когда нужен тихий ответ" },
  { to: "/game", icon: "game" as const, no: "04", title: "Книга судеб", text: "Прикоснитесь к странице" },
];

export function HomePage() {
  const [me, setMe] = useState<Me | null>(null);
  useEffect(() => { withDemo(() => api<Me>("/me"), demoMe).then(setMe); }, []);
  return <section className="page home-page fade-in">
    <div className="topline"><span className="brand">СЛЕПАЯ</span><Link to="/profile" aria-label="Открыть профиль"><Icon name="settings" /></Link></div>
    <header className="home-hero"><p className="eyebrow">Ваш вечерний ритуал</p><h1>Стол<br /><em>Слепой</em></h1><div className="candle-line"><i /><span>Тихий свет. Честные знаки.</span></div></header>
    <p className="greeting">Добрый вечер, <strong>{me?.user.displayName || "гость"}.</strong><br />Что привело вас к столу сегодня?</p>
    <div className="entry-list">{entries.map((entry) => <Link className="section-entry" to={entry.to} key={entry.to}>
      <span className="entry-number">{entry.no}</span><span className="entry-icon"><Icon name={entry.icon} /></span>
      <span className="entry-copy"><strong>{entry.title}</strong><small>{entry.text}</small></span><Icon name="arrow" className="entry-arrow" />
    </Link>)}</div>
  </section>;
}

export function HoroscopePage() {
  const [segment, setSegment] = useState<keyof Horoscope["texts"]>("general");
  const [data, setData] = useState<Horoscope | null>(null);
  const [error, setError] = useState(false);
  const load = useCallback(async () => {
    setError(false); setData(null);
    try { setData(await withDemo(() => api<Horoscope>("/horoscope/today"), demoHoroscope)); } catch { setError(true); }
  }, []);
  useEffect(() => { load(); }, [load]);
  if (error) return <section className="page"><SectionState state="error" title="Прогноз пока молчит" onRetry={load} /></section>;
  if (!data) return <section className="page"><SectionState state="loading" title="Загружаем прогноз" /></section>;
  const note = data.texts[segment] ?? { body: "Для этого раздела пока нет знака.", ritualLine: "" };
  const labels: Record<keyof Horoscope["texts"], string> = { general: "Общий", finance: "Финансы", love: "Любовь" };
  return <section className="page horoscope-page fade-in">
    <header className="page-header"><Link to="/">СЛЕПАЯ</Link><span>{today}</span></header>
    <ZodiacScene sign={data.sign} />
    <div className="horoscope-content"><p className="eyebrow">Ваш знак</p><h1>{signNames[data.sign] ?? data.sign}</h1><p className="sign-date">{signDates[data.sign] ?? ""}</p>
      <div className="segmented" role="tablist">{(Object.keys(labels) as (keyof Horoscope["texts"])[]).map((item) => <button role="tab" aria-selected={segment === item} className={segment === item ? "selected" : ""} onClick={() => setSegment(item)} key={item}>{labels[item]}</button>)}</div>
      <article className="oracle-card"><span className="card-label">Слово на сегодня</span><p>{note.body}</p>{note.ritualLine && <div><span>Ритуал <b>{note.ritualLine}</b></span></div>}</article>
    </div>
  </section>;
}

export function DreamsPage() {
  const [writing, setWriting] = useState(false);
  const [dream, setDream] = useState("");
  const [dreams, setDreams] = useState<Dream[] | null>(null);
  const [saved, setSaved] = useState<Dream | null>(null);
  const [monthly, setMonthly] = useState<{ body?: string } | null>(null);
  const [error, setError] = useState(false);
  const load = useCallback(async () => {
    setError(false);
    try {
      const list = await withDemo(() => api<Dream[]>("/dreams"), []);
      setDreams(list);
      const month = new Date().toISOString().slice(0, 7);
      setMonthly(await withDemo(() => api<{ body?: string }>(`/dreams/monthly/${month}`), {}));
    } catch { setError(true); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const save = async (event: FormEvent) => {
    event.preventDefault(); if (dream.trim().length < 10) return;
    const created = await withDemo(() => api<Dream>("/dreams", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ body: dream }) }), { id: String(Date.now()), body: dream, dreamDate: new Date().toISOString(), status: "pending", title: "Новый сон" });
    setDreams((current) => [created, ...(current ?? [])]); setSaved(created); setDream(""); setWriting(false);
  };
  return <section className="page fade-in">
    <header className="page-header"><div><p className="eyebrow">Личный архив</p><h1>Тетрадь снов</h1></div><button className="icon-button" aria-label="Записать сон" onClick={() => setWriting(true)}><Icon name="plus" /></button></header>
    {writing && <form className="dream-form" onSubmit={save}>
      <label>Что осталось в памяти?<textarea autoFocus value={dream} onChange={(e) => setDream(e.target.value)} placeholder="Я шла по берегу и нашла..." /></label>
      <div><button type="button" className="button button-quiet" onClick={() => setWriting(false)}>Отмена</button><button className="button button-primary">Сохранить</button></div>
    </form>}
    {saved && <div className="analysis-block"><Icon name="spark" /><div><b>Сон принят</b><p>{analysisText(saved.analysis) || "Дайте образам немного времени — толкование появится здесь."}</p></div></div>}
    {error ? <SectionState state="error" title="Тетрадь пока недоступна" onRetry={load} /> : !dreams ? <SectionState state="loading" title="Открываем тетрадь" /> : <><div className="journal-heading"><span>Последние записи</span><span>{dreams.length} снов</span></div>
      {dreams.length ? <div className="journal-list">{dreams.map((item) => <article className="dream-row" key={item.id}><time>{new Intl.DateTimeFormat("ru-RU", { month: "short" }).format(new Date(item.dreamDate))}<br /><b>{new Date(item.dreamDate).getDate()}</b></time><div><h3>{item.title || "Сон без названия"}</h3><p>{item.body}</p><small>{analysisText(item.analysis) || (item.status === "ready" ? "Анализ готов" : "Анализируется")}</small></div><Icon name="arrow" /></article>)}</div> : <SectionState state="empty" title="Записей пока нет" />}
      {monthly?.body && <div className="monthly-link">Итоги месяца <span>{monthly.body}</span></div>}</>}
  </section>;
}

export function ChatPage() {
  const [drawer, setDrawer] = useState(false);
  const [paywall, setPaywall] = useState(false);
  const [threads, setThreads] = useState<Thread[]>([]);
  const [threadId, setThreadId] = useState<string>();
  const [messages, setMessages] = useState<Message[]>([{ role: "assistant", body: "Я здесь. Расскажите, что сейчас не даёт вам покоя?" }]);
  const [usage, setUsage] = useState<Usage>(demoMe.limits.chat);
  const [text, setText] = useState("");
  const load = useCallback(async () => {
    const [threadList, me] = await Promise.all([withDemo(() => api<Thread[]>("/chat/threads"), []), withDemo(() => api<Me>("/me"), demoMe)]);
    setThreads(threadList); setUsage(me.limits.chat);
    if (threadList[0]) {
      const thread = await withDemo(() => api<{ id: string; messages: Message[] }>(`/chat/threads/${threadList[0].id}`), { id: threadList[0].id, messages: [] });
      setThreadId(thread.id); if (thread.messages.length) setMessages(thread.messages);
    }
  }, []);
  useEffect(() => { load(); }, [load]);
  const selectThread = async (id: string) => {
    const thread = await withDemo(() => api<{ id: string; messages: Message[] }>(`/chat/threads/${id}`), { id, messages: [] });
    setThreadId(thread.id); setMessages(thread.messages.length ? thread.messages : []); setDrawer(false);
  };
  const send = async () => {
    if (!text.trim()) return;
    if (!usage.remaining) { setPaywall(true); return; }
    const body = text.trim(); setText(""); telegram.haptic("light");
    try {
      const reply = await api<{ threadId: string; answer: string; usage: Usage }>("/chat/messages", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ threadId, body }) });
      setThreadId(reply.threadId); setMessages((items) => [...items, { role: "user", body }, { role: "assistant", body: reply.answer }]); setUsage(reply.usage); load();
    } catch (error) {
      if ((error as Error & { status?: number }).status === 429) { setPaywall(true); return; }
      const reply = await withDemo(async () => { throw error; }, { threadId: threadId ?? "demo", answer: "Я слышу вас. Не ищите ответ снаружи, пока не задали себе самый простой вопрос.", usage: { ...usage, remaining: Math.max(0, usage.remaining - 1), used: usage.used + 1 } });
      setThreadId(reply.threadId); setMessages((items) => [...items, { role: "user", body }, { role: "assistant", body: reply.answer }]); setUsage(reply.usage);
    }
  };
  return <section className="page chat-page fade-in">
    <header className="chat-header"><button className="text-button" onClick={() => setDrawer(true)}>Беседы</button><div className="oracle-presence"><i /><span>Внучка Слепой</span><small>внимательно слушает</small></div><span className="chat-limit">{usage.remaining} / {usage.limit}</span></header>
    <div className="message-list">{messages.map((message, i) => <div className={`message ${message.role === "user" ? "mine" : ""}`} key={message.id ?? i}>{message.body}</div>)}</div>
    <div className="chat-compose"><div className="chips"><button onClick={() => setText("Что мне важно услышать сегодня?")}>Что мне важно услышать?</button><button onClick={() => setText("Как отпустить тревогу?")}>Как отпустить тревогу?</button></div><div className="input-row"><input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} placeholder="Напишите Внучке..." /><button onClick={send} aria-label="Отправить"><Icon name="arrow" /></button></div></div>
    {drawer && <aside className="drawer"><button className="close" onClick={() => setDrawer(false)}>Закрыть</button><p className="eyebrow">Ваши беседы</p><h2>Нити разговора</h2><button className="thread active" onClick={() => { setThreadId(undefined); setMessages([]); setDrawer(false); }}>Новая беседа <span>Начать сначала</span></button>{threads.map((thread) => <button className={`thread ${thread.id === threadId ? "active" : ""}`} onClick={() => selectThread(thread.id)} key={thread.id}>{thread.title || "Беседа"}<span>{new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "short" }).format(new Date(thread.updatedAt))}</span></button>)}</aside>}
    {paywall && <div className="sheet-backdrop"><section className="paywall-sheet"><Icon name="lock" /><p className="eyebrow">Лимит на сегодня</p><h2>Пусть разговор продолжится</h2><p>С премиумом Слепая будет рядом без ограничений.</p><button className="button button-primary">Открыть премиум</button><button className="text-button" onClick={() => setPaywall(false)}>Позже</button></section></div>}
  </section>;
}

export function GamePage() {
  const [profile, setProfile] = useState<GameProfile | null>(null);
  const [quote, setQuote] = useState("Прикоснитесь к книге, когда будете готовы.");
  const pendingTaps = useRef(0);
  const flushTimer = useRef<number | undefined>(undefined);
  useEffect(() => { withDemo(() => api<GameProfile>("/game/profile"), demoGame).then(setProfile); }, []);
  const flushTaps = useCallback(async () => {
    flushTimer.current = undefined;
    const taps = pendingTaps.current; pendingTaps.current = 0;
    if (!taps) return;
    const latest = profile;
    if (!latest) return;
    const next = await withDemo(() => api<GameProfile>("/game/tap", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ taps }) }), { ...latest, energy: Math.max(0, latest.energy - taps), xp: latest.xp + taps });
    setProfile(next);
  }, [profile]);
  useEffect(() => () => { if (flushTimer.current) window.clearTimeout(flushTimer.current); }, []);
  const tap = () => {
    if (!profile?.energy) return;
    pendingTaps.current += 1;
    setProfile((current) => current ? { ...current, energy: Math.max(0, current.energy - 1), xp: current.xp + 1 } : current);
    setQuote(["Вы уже знаете, чего хотите.", "Не каждая тишина просит ответа.", "Ваш путь не обязан быть прямым."][(profile.xp + 1) % 3]);
    if (!flushTimer.current) flushTimer.current = window.setTimeout(flushTaps, 300);
    telegram.haptic("medium");
  };
  if (!profile) return <section className="page"><SectionState state="loading" title="Открываем книгу" /></section>;
  return <section className="page game-page fade-in"><header className="page-header"><div><p className="eyebrow">Ночная практика</p><h1>Книга судеб</h1></div><span className="xp">XP {profile.xp}</span></header>
    <div className="game-hud"><span>Энергия <b>{profile.energy} / {profile.maxEnergy}</b></span><div><i style={{ width: `${(profile.energy / profile.maxEnergy) * 100}%` }} /></div></div>
    <button className="book-object" onClick={tap} aria-label="Открыть книгу"><span className="book-cover"><Icon name="book" /><small>КНИГА<br />СУДЕБ</small></span><span className="book-pages" /></button>
    <p className="game-quote">«{quote}»</p><p className="tap-note">Уровень {profile.level} · серия {profile.streak}</p>
  </section>;
}

export function ProfilePage() {
  const [saved, setSaved] = useState(false);
  const [me, setMe] = useState<Me | null>(null);
  const [error, setError] = useState(false);
  const load = useCallback(async () => { setError(false); try { setMe(await withDemo(() => api<Me>("/me"), demoMe)); } catch { setError(true); } }, []);
  useEffect(() => { load(); }, [load]);
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); const data = new FormData(event.currentTarget);
    const updated = await withDemo(() => api<User>("/profile", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ displayName: data.get("displayName"), zodiacSign: data.get("zodiacSign"), birthDate: data.get("birthDate") || undefined, birthTime: data.get("birthTime") || null, timezone: data.get("timezone"), notifications: { horoscope: data.get("notifications") === "on" } }) }), me!.user);
    setMe((current) => current ? { ...current, user: updated } : current); setSaved(true);
  };
  if (error) return <section className="page"><SectionState state="error" title="Профиль пока недоступен" onRetry={load} /></section>;
  if (!me) return <section className="page"><SectionState state="loading" title="Открываем профиль" /></section>;
  const user = me.user;
  return <section className="page profile-page fade-in"><header className="page-header"><div><p className="eyebrow">Ваше пространство</p><h1>Профиль</h1></div></header>
    <section className="profile-card"><div className="avatar">{(user.displayName || "Г").slice(0, 1)}</div><div><b>{user.displayName || "гость"}</b><p>{signNames[user.zodiacSign ?? ""] || "Знак не указан"} · {user.timezone || "Часовой пояс не указан"}</p></div>{me.premium && <span className="premium-tag">Премиум</span>}</section>
    <form className="profile-form" onSubmit={save}>
      <label>Имя<input name="displayName" defaultValue={user.displayName ?? ""} /></label><label>Знак<select name="zodiacSign" defaultValue={user.zodiacSign ?? ""}><option value="">Не указан</option>{Object.entries(signNames).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label><div className="form-grid"><label>Дата рождения<input name="birthDate" type="date" defaultValue={toDateInput(user.birthDate)} /></label><label>Время<input name="birthTime" type="time" defaultValue={toTimeInput(user.birthTime)} /></label></div><label>Часовой пояс<select name="timezone" defaultValue={user.timezone ?? "Europe/Moscow"}><option value="Europe/Moscow">Москва (UTC+3)</option><option value="Asia/Yekaterinburg">Екатеринбург (UTC+5)</option><option value="Asia/Novosibirsk">Новосибирск (UTC+7)</option></select></label><label className="toggle-label">Напоминать о прогнозе <input name="notifications" type="checkbox" defaultChecked={user.notifications?.horoscope ?? false} /><span /></label><button className="button button-primary">Сохранить изменения</button>{saved && <small className="success">Изменения сохранены</small>}</form>
    <section className="limits"><p className="eyebrow">Бесплатные лимиты</p><div><span>Чат <b>{me.limits.chat.remaining} из {me.limits.chat.limit} / сутки</b></span><span>Сны <b>{me.limits.dreams.remaining} из {me.limits.dreams.limit} / месяц</b></span></div></section>
  </section>;
}

export function NotFoundPage() { return <section className="page state-page"><Icon name="spark" /><h1>Эта дверь ведёт в тишину</h1><p>Попробуйте вернуться к столу.</p><Link className="button button-primary" to="/">К столу</Link></section>; }
