# Instapreneur dashboard

Your own Instagram dashboard: your numbers against your own normal, what to fix first, your strategy and
voice, research, and the Instapreneur lessons. It runs on your own free Vercel account, so your data stays
with you. It only ever **reads** your Instagram numbers: it never posts, likes, follows, comments or sends
anything.

Suggestions, not promises. Make your own content.

## Set it up (about 30 minutes)

Follow the walkthrough: https://explainer.ainable.net/instapreneur-setup

1. **Instagram:** a professional account (Creator or Business, both free) and a token from your own Meta app.
2. **Deploy:** click the button, sign in to Vercel, and fill in two fields:
   `DASHBOARD_PASSWORD` (your login) and `CRON_SECRET` (any long random text). Vercel copies this
   template into your GitHub, makes a private storage space for your data and deploys it.

   [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FAlexthxmpson%2Finstapreneur-dashboard&project-name=instapreneur&repository-name=instapreneur-dashboard&env=DASHBOARD_PASSWORD%2CCRON_SECRET&envDescription=DASHBOARD_PASSWORD%20is%20your%20login.%20CRON_SECRET%20is%20any%20long%20random%20text%20that%20protects%20the%20daily%20pull.&envLink=https%3A%2F%2Fexplainer.ainable.net%2Finstapreneur-setup&stores=%5B%7B%22type%22%3A%22blob%22%7D%5D)

3. **Connect:** open your dashboard, log in, go to Setup and paste your Instagram token. It pulls your
   numbers straight away and then once a day.
4. **Your Claude:** in Settings, under Connect your Claude, add the dashboard to your own Claude
   (claude.ai, the Claude apps or Claude Code). Then ask Claude "how is my account doing?" or "write hooks for
   my next Reel". It reads your numbers and files and writes on your own Claude plan.

## Optional

| Variable | What |
|---|---|
| `ANTHROPIC_API_KEY` | Turns on the AI buttons inside the dashboard, billed to your own Anthropic account. Without it, use Connect your Claude or copy the prompts. |
| `ANTHROPIC_MODEL` | The model for those buttons. |
| `INSTAGRAM_USER_ID` | Only for a Facebook login token (starts with EAA). |
| `DEMO` | `1` shows a made-up demo account. |

## Run it on your computer

```bash
npm install
DASHBOARD_PASSWORD=pick-one npm run dev
```

Without a Blob store it keeps your data in a `.data` folder next to the code.
