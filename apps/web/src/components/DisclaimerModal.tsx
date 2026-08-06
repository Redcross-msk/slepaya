import { useEffect, useState } from "react";
import { Icon } from "./Icons";

export function DisclaimerModal() {
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(!localStorage.getItem("slepaya-disclaimer-seen")), []);
  const close = () => { localStorage.setItem("slepaya-disclaimer-seen", "1"); setOpen(false); };
  if (!open) return null;
  return <div className="modal-backdrop" role="presentation">
    <section className="modal" role="dialog" aria-modal="true" aria-labelledby="disclaimer-title">
      <div className="modal-mark"><Icon name="spark" /></div>
      <p className="eyebrow">Перед началом</p>
      <h2 id="disclaimer-title">Немного магии — для души</h2>
      <p>«Слепая» создана для развлечения и мягкой рефлексии. Не принимайте важных решений только на основе предсказаний.</p>
      <button className="button button-primary" onClick={close}>Понимаю</button>
    </section>
  </div>;
}
