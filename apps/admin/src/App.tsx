import { FormEvent, type ReactElement, useEffect, useState } from "react";

const API = import.meta.env.VITE_API_URL ?? "http://localhost:3000/v1";
type Page = "dashboard" | "users" | "broadcasts" | "settings";
type Api = <T>(path: string, init?: RequestInit) => Promise<T>;

function useApi(): Api {
  return async <T,>(path: string, init: RequestInit = {}) => {
    const token = localStorage.getItem("slepaya_admin_token");
    const response = await fetch(`${API}${path}`, {
      ...init,
      headers: { "content-type": "application/json", authorization: `Bearer ${token}`, ...init.headers },
    });
    if (!response.ok) {
      throw new Error((await response.json().catch(() => ({ message: response.statusText }))).message ?? "Ошибка API");
    }
    return response.json();
  };
}

function Login({ onDone }: { onDone: () => void }) {
  const [username, setUsername] = useState(""),
    [password, setPassword] = useState(""),
    [error, setError] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    try {
      const response = await fetch(`${API}/admin/login`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message ?? "Не удалось войти");
      localStorage.setItem("slepaya_admin_token", data.token);
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка входа");
    }
  }
  return (
    <main className="grid min-h-screen place-items-center p-4">
      <form onSubmit={submit} className="panel w-full max-w-sm p-6">
        <h1 className="mb-1 text-xl font-semibold">Слепая · админка</h1>
        <p className="mb-6 text-sm text-slate-500">Вход для команды проекта</p>
        <label className="mb-4 block text-sm">
          Логин
          <input className="field mt-1" placeholder="admin" value={username} onChange={(e) => setUsername(e.target.value)} required />
        </label>
        <label className="mb-4 block text-sm">
          Пароль
          <input className="field mt-1" value={password} onChange={(e) => setPassword(e.target.value)} type="password" required />
        </label>
        {error && <p className="mb-4 text-sm text-red-700">{error}</p>}
        <button className="btn w-full">Войти</button>
      </form>
    </main>
  );
}

function Dashboard({ api }: { api: Api }) {
  const [range, setRange] = useState<"today" | "month" | "all">("today");
  const [stats, setStats] = useState<Record<string, number>>({});
  useEffect(() => {
    api<Record<string, number>>(`/admin/dashboard?range=${range}`)
      .then(setStats)
      .catch(() =>
        setStats({
          usersTotal: 0,
          usersNew: 0,
          usersActive: 0,
          premiumActive: 0,
          dreamsInRange: 0,
          messagesInRange: 0,
          broadcastErrors: 0,
        })
      );
  }, [api, range]);

  const labels: Record<string, string> = {
    usersTotal: "Всего пользователей",
    usersNew: "Новые",
    usersActive: "Активные",
    premiumActive: "Premium",
    dreamsInRange: "Сны",
    messagesInRange: "Сообщения",
    broadcastErrors: "Ошибки рассылок",
  };

  return (
    <>
      <h1>Дашборд</h1>
      <p className="muted">Сводка по сервису.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {(
          [
            ["today", "Сегодня"],
            ["month", "Месяц"],
            ["all", "Всё время"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={range === id ? "btn" : "btn-secondary"}
            onClick={() => setRange(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {Object.entries(labels).map(([key, label]) => (
          <section className="panel p-4" key={key}>
            <p className="text-sm text-slate-500">{label}</p>
            <strong className="mt-2 block text-3xl">{stats[key] ?? "—"}</strong>
          </section>
        ))}
      </div>
    </>
  );
}

function Users({ api }: { api: Api }) {
  const [query, setQuery] = useState(""),
    [users, setUsers] = useState<any[]>([]),
    [days, setDays] = useState("30"),
    [notice, setNotice] = useState("");

  async function load(q = query) {
    const path = q ? `/admin/users?q=${encodeURIComponent(q)}` : "/admin/users";
    setUsers(await api<any[]>(path));
  }

  useEffect(() => {
    load("").catch(() => setUsers([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api]);

  async function search(e?: FormEvent) {
    e?.preventDefault();
    await load(query);
  }

  async function premium(id: string, action: "grant" | "revoke") {
    await api(`/admin/users/${id}/premium`, { method: "POST", body: JSON.stringify({ action, days: Number(days) }) });
    setNotice(action === "grant" ? "Premium выдан." : "Premium снят.");
    await load();
  }

  return (
    <>
      <h1>Пользователи</h1>
      <form onSubmit={search} className="mt-4 flex gap-2">
        <input
          className="field max-w-lg"
          placeholder="Имя, @username или Telegram ID"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button className="btn">Найти</button>
      </form>
      {notice && <p className="mt-3 text-sm text-green-700">{notice}</p>}
      <div className="panel mt-5 overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr>
              <th>Пользователь</th>
              <th>Telegram ID</th>
              <th>Premium до</th>
              <th>Действие</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td>
                  <b>{user.displayName}</b>
                  <br />
                  <span className="text-slate-500">@{user.username ?? "—"}</span>
                </td>
                <td>{user.telegramId}</td>
                <td>{user.subscriptionUntil ? new Date(user.subscriptionUntil).toLocaleDateString("ru-RU") : "Free"}</td>
                <td className="flex gap-2">
                  <input className="field w-18" aria-label="Дней premium" value={days} onChange={(e) => setDays(e.target.value)} />
                  <button className="btn" onClick={() => premium(user.id, "grant")}>
                    Выдать
                  </button>
                  <button className="btn-secondary" onClick={() => premium(user.id, "revoke")}>
                    Снять
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {users.length === 0 && <p className="p-4 text-sm text-slate-500">Пользователей пока нет.</p>}
      </div>
    </>
  );
}

function Broadcasts({ api }: { api: Api }) {
  const [items, setItems] = useState<any[]>([]),
    [title, setTitle] = useState(""),
    [body, setBody] = useState(""),
    [segment, setSegment] = useState("all"),
    [notice, setNotice] = useState("");
  const load = () => api<{ items: any[] }>("/admin/broadcasts").then((r) => setItems(r.items)).catch(() => setItems([]));
  useEffect(() => {
    load();
  }, []);
  async function create(e: FormEvent) {
    e.preventDefault();
    setNotice("");
    await api("/admin/broadcasts", { method: "POST", body: JSON.stringify({ title, body, segment }) });
    setTitle("");
    setBody("");
    setNotice("Рассылка в очереди. Сообщения придут пользователям в Telegram в течение 1–2 минут.");
    load();
    // подтянуть статусы через минуту
    window.setTimeout(() => load(), 60_000);
  }
  return (
    <>
      <h1>Рассылки</h1>
      <form className="panel mt-4 max-w-2xl p-4" onSubmit={create}>
        <label className="block text-sm">
          Получатели
          <select className="field mt-1" value={segment} onChange={(e) => setSegment(e.target.value)}>
            <option value="all">Все</option>
            <option value="free">Free</option>
            <option value="premium">Premium</option>
          </select>
        </label>
        <label className="mt-3 block text-sm">
          Заголовок
          <input className="field mt-1" value={title} onChange={(e) => setTitle(e.target.value)} required />
        </label>
        <label className="mt-3 block text-sm">
          Текст
          <textarea className="field mt-1 min-h-28" required value={body} onChange={(e) => setBody(e.target.value)} />
        </label>
        <button className="btn mt-3">Отправить</button>
        {notice && <p className="mt-3 text-sm text-green-700">{notice}</p>}
      </form>
      <List title="Последние кампании" items={items} fields={["title", "createdAt", "segment", "status", "recipients", "delivered", "failed"]} />
    </>
  );
}

function Settings({ api }: { api: Api }) {
  const [settings, setSettings] = useState<Record<string, unknown>>({}),
    [status, setStatus] = useState("");
  useEffect(() => {
    api<{ settings: Record<string, unknown> }>("/admin/settings").then((response) => setSettings(response.settings));
  }, [api]);
  return (
    <>
      <h1>Лимиты и настройки</h1>
      <textarea
        className="field mt-4 min-h-80 font-mono text-xs"
        value={JSON.stringify(settings, null, 2)}
        onChange={(e) => {
          try {
            setSettings(JSON.parse(e.target.value));
          } catch {
            /* continue editing invalid JSON */
          }
        }}
      />
      <button
        className="btn mt-3"
        onClick={async () => {
          await api("/admin/settings", { method: "PUT", body: JSON.stringify(settings) });
          setStatus("Сохранено.");
        }}
      >
        Сохранить
      </button>
      {status && <span className="ml-3 text-sm text-green-700">{status}</span>}
    </>
  );
}

function List({ title, items, fields }: { title: string; items: any[]; fields: string[] }) {
  const value = (item: any, field: string) => {
    const aliases: Record<string, string[]> = {
      delivered: ["delivered", "deliveredCount"],
      failed: ["failed", "failedCount"],
      recipients: ["recipients", "total", "jobsCount"],
    };
    const found = [field, ...(aliases[field] ?? [])].map((key) => item[key]).find((v) => v !== undefined);
    return typeof found === "object" ? JSON.stringify(found) : String(found ?? "—");
  };
  return (
    <section className="panel mt-5 overflow-x-auto">
      {title && <h2 className="px-4 pt-4 font-semibold">{title}</h2>}
      <table className="w-full">
        <thead>
          <tr>
            {fields.map((f) => (
              <th key={f}>{f}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.map((item, i) => (
            <tr key={item.id ?? i}>
              {fields.map((f) => (
                <td key={f}>{value(item, f)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {items.length === 0 && <p className="p-4 text-sm text-slate-500">Данных пока нет.</p>}
    </section>
  );
}

export function App() {
  const [loggedIn, setLoggedIn] = useState(Boolean(localStorage.getItem("slepaya_admin_token"))),
    [page, setPage] = useState<Page>("dashboard");
  const api = useApi();
  if (!loggedIn) return <Login onDone={() => setLoggedIn(true)} />;
  const pages: Record<Page, ReactElement> = {
    dashboard: <Dashboard api={api} />,
    users: <Users api={api} />,
    broadcasts: <Broadcasts api={api} />,
    settings: <Settings api={api} />,
  };
  return (
    <div className="min-h-screen md:flex">
      <aside className="bg-slate-900 p-4 text-slate-100 md:min-h-screen md:w-60">
        <div className="mb-6 text-lg font-semibold">
          Слепая <span className="text-slate-400">admin</span>
        </div>
        <nav className="grid gap-1">
          {(
            [
              ["dashboard", "Дашборд"],
              ["users", "Пользователи"],
              ["broadcasts", "Рассылки"],
              ["settings", "Настройки"],
            ] as [Page, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setPage(id)}
              className={`rounded px-3 py-2 text-left text-sm ${page === id ? "bg-blue-700" : "hover:bg-slate-800"}`}
            >
              {label}
            </button>
          ))}
        </nav>
        <button
          className="mt-8 text-sm text-slate-400 hover:text-white"
          onClick={() => {
            localStorage.removeItem("slepaya_admin_token");
            setLoggedIn(false);
          }}
        >
          Выйти
        </button>
      </aside>
      <main className="min-w-0 flex-1 p-5 md:p-8">{pages[page]}</main>
    </div>
  );
}
