# ⚠️ УСТАНОВКА MATERIAL UI

## Проблема
Пакеты Material UI не установлены, поэтому возникают ошибки импорта.

## Решение

Выполните следующие команды в терминале (в папке `frontend`):

### Windows (CMD или PowerShell):
```cmd
cd frontend
npm install
```

### Или установите пакеты по отдельности:
```cmd
npm install @mui/material @emotion/react @emotion/styled
npm install @mui/icons-material @mui/lab
```

### После установки:
1. Перезапустите dev-сервер (Ctrl+C, затем `npm run dev`)
2. Все ошибки должны исчезнуть

## Альтернативный способ

Если npm install не работает, попробуйте:

1. Удалите `node_modules` и `package-lock.json`:
   ```cmd
   rm -r node_modules
   del package-lock.json
   ```

2. Переустановите все пакеты:
   ```cmd
   npm install
   ```

3. Перезапустите сервер

## Проверка установки

После установки проверьте, что папка `node_modules/@mui` существует:
```cmd
dir node_modules\@mui
```

Должны быть папки:
- material
- icons-material
- lab



