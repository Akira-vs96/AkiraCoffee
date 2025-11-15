# Material UI Setup Instructions

## Установка зависимостей

Выполните в терминале в папке `frontend`:

```bash
npm install
```

Это установит все необходимые пакеты Material UI:
- @mui/material
- @mui/icons-material
- @mui/lab
- @emotion/react
- @emotion/styled

## После установки

Перезапустите dev-сервер:

```bash
npm run dev
```

## Важные замечания

1. Material UI и Tailwind CSS работают вместе - MUI использует Emotion для стилей, а Tailwind для utility классов
2. Тема MUI настроена в `src/theme/theme.js`
3. Все MUI компоненты обернуты в ThemeProvider в `src/main.jsx`

## Если возникают проблемы

1. Удалите `node_modules` и `package-lock.json`
2. Выполните `npm install` заново
3. Перезапустите dev-сервер



