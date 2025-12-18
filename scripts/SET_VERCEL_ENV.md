# Set Vercel Environment Variables (commands)

This file contains quick copy/paste commands to add the required env vars to your Vercel project.

## Using the Vercel Dashboard (recommended)
1. Go to https://vercel.com and select your project.
2. Settings → Environment Variables → Add Variable.
3. Add `VITE_API_URL` = `https://spend-right-backend.vercel.app/api/v1` (Production/Preview as needed).
4. Add `VITE_AUTH_URL` = `https://spend-right-backend.vercel.app/api/v9/auth`.
5. Redeploy the project.

## Using Vercel CLI (interactive)
1. Install and login: `npm i -g vercel` then `vercel login`.
2. Run:

```bash
vercel env add VITE_API_URL production
# paste: https://spend-right-backend.vercel.app/api/v1

vercel env add VITE_AUTH_URL production
# paste: https://spend-right-backend.vercel.app/api/v9/auth
```

## Non-interactive / CI-friendly (PowerShell example)
This requires a Vercel personal token stored in environment variable `VERCEL_TOKEN`.

```powershell
# set env var in the current session (one-time):
# $env:VERCEL_TOKEN = 'your_token_here'

vercel env add VITE_API_URL production --value "https://spend-right-backend.vercel.app/api/v1" --token $env:VERCEL_TOKEN
vercel env add VITE_AUTH_URL production --value "https://spend-right-backend.vercel.app/api/v9/auth" --token $env:VERCEL_TOKEN
```

Note: you might need to specify `--scope <team>` or run `vercel` once interactively to link the project to your account/team. See https://vercel.com/docs/cli for details.