# F1 Analytics OS

The Next.js dashboard and its API routes run together. Run these commands from the repository's `f1-analytics-os/` directory with Node.js 22 LTS or newer.

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Open [localhost:3000](http://localhost:3000). To check and run a production build, use `npm run lint`, `npm run build`, then `npm start`. Jolpica standings and results, and Open-Meteo weather require network access and no credentials. The dashboard also contains demo and calculated content.

## Race telemetry

Open **Race Telemetry** and choose a season, Grand Prix, driver, and timed lap. The dashboard requests historical car data from [OpenF1](https://openf1.org/docs/) for completed races from 2023 onward. Historical access requires no API key. Charts show recorded speed, throttle, brake activation, gear, and RPM. Missing timings or samples are shown as unavailable.

## Optional credentials

Set values in `.env.local` or in the hosting project's server environment. Restart the local server after changes. In Vercel, set the root directory to `f1-analytics-os` and redeploy after changing environment variables.

| Variable | Feature |
| --- | --- |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Strategic alerts and streamed Copilot responses |
| `YOUTUBE_API_KEY` | YouTube Data API v3 channels and videos |
| `GNEWS_API_KEY`, `NEWSDATA_API_KEY` | News feeds. Either provider can be used independently. |
| `REST_COUNTRIES_API_KEY` | REST Countries v5 market data. Uses bundled reference data without a key. |
| `EXCHANGE_RATE_API_KEY` | ExchangeRate-API live currency rates |
| `HUGGINGFACE_API_KEY` | Hugging Face token with Inference Providers permission |
| `CRON_SECRET` | Bearer secret for the Vercel daily refresh |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY` | Optional persistent cache |
| `F1_SEASON` | Optional Jolpica season override, such as `2026` |

The production project also accepts its existing server-only `F1` secret as a fallback for `GEMINI_API_KEY`. Replace `NEXT_PUBLIC_GEMINI_API_KEY` with `GEMINI_API_KEY`. Revoke the old Google key if a client build ever included it, and deploy with a fresh key. Local development enables Copilot when a key is configured. Production requires `ENABLE_PUBLIC_COPILOT=true`. On an internet-facing deployment, configure authentication or a platform rate limit for `POST /api/copilot` before enabling it to protect the Gemini quota.

The refresh endpoint requires `Authorization: Bearer <CRON_SECRET>`. Vercel sends this header when the variable is configured. The app also fetches data on demand.

### Supabase cache

Set `SUPABASE_URL` to your project URL. A legacy project can use `SUPABASE_SERVICE_ROLE_KEY` instead of `SUPABASE_SECRET_KEY`. In the SQL editor, create the cache table and remove the old public write policy if present.

```sql
create table if not exists public.f1_cache (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.f1_cache enable row level security;
drop policy if exists "Allow anon access" on public.f1_cache;
grant select, insert, update on public.f1_cache to service_role;
```

### Python sample API

The separate `f1-analytics-api/` folder serves bundled sample data. The dashboard uses its built-in Next.js routes. To run the Python API independently, install `fastapi` and `uvicorn` in a virtual environment, then run `python -m uvicorn --app-dir f1-analytics-api main:app --port 8000` from the repository root.
