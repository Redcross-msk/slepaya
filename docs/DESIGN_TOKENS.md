# Токены дизайна

Источник: BRIEF §14. Это токены клиентского Mini App; админка намеренно светлая и нейтральная.

```css
:root {
  --bg-deep: #0B0A0F;
  --bg-panel: #14121A;
  --bg-elevated: #1C1824;
  --text-primary: #F3EDE3;
  --text-muted: #A89B8C;
  --accent: #C6A35A;
  --accent-soft: #8A6A3B;
  --candle: #E4B07A;
  --danger: #B45A5A;
  --focus-ring: #C6A35A;
  --radius-s: 8px;
  --radius-m: 14px;
  --font-display: "Cormorant Garamond", "Times New Roman", serif;
  --font-body: "Manrope", system-ui, sans-serif;
}
```

Направление: тёплый свет в холодной темноте, титры вечернего эфира, тактильная книга и карты. Не используем неон, фиолетово-розовые AI-градиенты, glassmorphism на всём, emoji как навигационные иконки, круглые pill-кластеры и тяжёлые многослойные тени.

Минимальная высота кнопки — 44px; контраст текста — не ниже 4.5:1. Учитываем safe-area Telegram и `prefers-reduced-motion`.
