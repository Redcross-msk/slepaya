import { Icon } from "./Icons";

type State = "loading" | "empty" | "error";

export function SectionState({ state, title, onRetry }: { state: State; title: string; onRetry?: () => void }) {
  const detail = state === "loading" ? "Собираем знаки…" : state === "empty" ? "Здесь пока тихо. Начните с первого шага." : "Не удалось услышать ответ. Попробуйте ещё раз.";
  return <div className={`section-state ${state}`}>
    <Icon name={state === "error" ? "spark" : state === "empty" ? "book" : "star"} />
    <h2>{state === "loading" ? "Слушаем тишину" : title}</h2>
    <p>{detail}</p>
    {state === "error" && <button className="button button-quiet" onClick={onRetry}>Повторить</button>}
  </div>;
}
