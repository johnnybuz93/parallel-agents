# Деплой на Vercel — Полная инструкция

## Структура проекта (готова для Vercel)
```
parallel-agents-vercel/
├── vercel.json          ← конфиг роутинга
├── package.json
├── public/
│   └── index.html       ← фронтенд (статика)
└── api/
    └── agent.js         ← serverless функция (DeepSeek API)
```

---

## Шаг 1: GitHub репозиторий

```bash
cd parallel-agents-vercel
git init
git add .
git commit -m "Parallel Agents — Grok Build Arena"
```

Создай репо на GitHub → push:
```bash
git remote add origin https://github.com/ТВОЙ_ЮЗЕР/parallel-agents.git
git branch -M main
git push -u origin main
```

---

## Шаг 2: Vercel

1. Зайди → **https://vercel.com**
2. Нажми **"Add New Project"**
3. **Import** свой GitHub репозиторий `parallel-agents`
4. Настройки оставь по умолчанию (Vercel сам найдёт `vercel.json`)
5. **⚠️ ВАЖНО — Environment Variables:**
   - Нажми **"Environment Variables"**
   - Добавь:
     ```
     Name:  DEEPSEEK_API_KEY
     Value: sk-твой-ключ-от-deepseek
     ```
   - (Получить ключ: https://platform.deepseek.com/api_keys)
6. Нажми **"Deploy"**

Через 30 секунд → сайт живой на `https://parallel-agents-xxx.vercel.app`

---

## Шаг 3: Свой домен

1. В Vercel → зайди в проект → **Settings** → **Domains**
2. Введи свой домен (например `arena.mysite.com`)
3. Vercel покажет DNS записи — добавь их у своего регистратора:

**Для корневого домена** (mysite.com):
```
Type: A
Name: @
Value: 76.76.21.21
```

**Для поддомена** (arena.mysite.com):
```
Type: CNAME
Name: arena
Value: cname.vercel-dns.com
```

4. Подожди 1-5 минут → SSL автоматически
5. Готово → `https://arena.mysite.com`

---

## Как работает на Vercel

- `public/index.html` → статика, CDN Vercel (edge, быстро)
- `/api/agent` → serverless функция (Node.js), вызывается 8 раз параллельно
- Каждый вызов: фронт → `/api/agent` → DeepSeek API → код + score → фронт
- Логин сохраняется в localStorage
- Без API ключа работает с fallback-кодом

---

## Обновление

Push в main → Vercel автоматически деплоит:
```bash
git add .
git commit -m "update"
git push
```
