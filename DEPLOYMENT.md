# DEPLOYMENT

## GitHub

```bash
gh auth login
gh repo create strategy-diary --private --source=. --remote=origin --push
git checkout -b develop && git push -u origin develop
```

Ветки: `main` (стабильная), `develop`, `feature/*`, `fix/*`. Включите защиту `main` с обязательным CI (если позволяет тариф).

## Vercel

```bash
npm i -g vercel
vercel login
vercel link
vercel deploy            # Preview
# проверка Preview: PLAYWRIGHT_BASE_URL=<preview-url> npx playwright test
vercel deploy --prod
```

Проект — статический (`output: export`, каталог `out`). Секретов нет.
Закрытый репозиторий ≠ закрытый сайт: включите Vercel Deployment Protection, если нужен ограниченный доступ.

## CI/CD

`.github/workflows/ci.yml`: install → lint → format → typecheck → unit → build → Playwright. Для CI-деплоя добавьте секреты `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` в GitHub Secrets (не в код).
