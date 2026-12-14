# Scorch

**Heat-safe practices for Texas high school teams, without the clipboard.**

**Live:** https://scorch-web-prod-5chltek4inbagjfz.anuragsingh2313.workers.dev: sign in with Google, GitHub, Microsoft or Apple, set up a team, and try **Replay** (Houston, Aug 18 2026, 9 AM).

From August 1, 2026, Texas UIL **requires** wet bulb globe temperature (WBGT) readings within 15 minutes before and every 30 minutes during every outdoor athletic and marching band practice, with practice limits, rest breaks, equipment rules and a cold-water cooling zone that tighten as it gets hotter. Exertional heatstroke is a leading cause of preventable death in high school sports.

Scorch turns that rule into something that runs itself on the coach's phone:

- **Plan**: 10 Augusts of weather for your field show which start times run hot ("your 4:00 PM slot hit red or black on 33% of August days; 6:00 AM, 0%"). The NWS forecast flags a hot day this week and suggests a cooler start.
- **Alert**: 15 minutes before practice, a push notification with the forecast zone and its rules.
- **Run**: big zone display, work/rest break timer, automatic re-checks every 30 minutes, cooling-tub checklist, and a stop alert when the UIL time limit is reached.
- **Record**: every reading, zone change, break and cooling check is logged automatically; print it for the athletic director.
- **Replay**: run a practice on any past day with that day's real weather, sped up, which is how you can try it in December.

## How the numbers work

- **WBGT model**: Liljegren et al. (2008), ported from Argonne's reference C code to TypeScript ([`packages/api/src/wbgt.ts`](packages/api/src/wbgt.ts)). It matches the original to within 0.014 °C on 5,000 random inputs ([`wbgt.test.ts`](packages/api/src/wbgt.test.ts)).
- **Inputs**: National Weather Service gridpoint forecasts (live, alerts) and Open-Meteo historical weather (replay, pre-season stats).
- **Validation**: compared hour by hour with the UNC/SERCC WBGT tool that UIL links to ([`scripts/validate-wbgt.ts`](packages/api/scripts/validate-wbgt.ts)). Scorch reads about 1 °F low, so it adds a **+1 °F safety margin** before picking a zone.
- **Rules**: the UIL Class 2 and Class 3 WBGT Activity Guidelines, encoded in [`packages/api/src/uil.ts`](packages/api/src/uil.ts) and tested at every boundary.

Full details, the validation chart and limitations are on the in-app **/methodology** page.

## Stack

Better-T-Stack monorepo, Bun.

| Part | Tech |
|---|---|
| Web | Next.js 16 (`apps/web`), Tailwind, installable PWA with Web Push |
| API | Hono + oRPC on Cloudflare Workers (`apps/server`), cron trigger for alerts |
| Shared logic | `packages/api`: WBGT model, UIL rules, practice engine, planning |
| Database | Neon Postgres + Drizzle (`packages/db`) |
| Auth | WorkOS AuthKit (Google, Microsoft, GitHub, Apple sign-in) |
| Push | PushForge (Web Push over Web Crypto) |
| Deploy | Cloudflare via Alchemy (`packages/infra`) |

## Run locally

```bash
bun install
bun run dev:local      # web on http://localhost:3101, API on http://localhost:3100
```

Environment (all git-ignored):

- `apps/server/.env`: `DATABASE_URL` (Neon), `CORS_ORIGIN=http://localhost:3101`, `WORKOS_CLIENT_ID`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` (P-256 JWK JSON), optional `VAPID_CONTACT`
- `apps/web/.env`: `NEXT_PUBLIC_SERVER_URL=http://localhost:3100`
- `apps/web/.env.local`: `WORKOS_CLIENT_ID`, `WORKOS_COOKIE_PASSWORD` (32+ chars), `NEXT_PUBLIC_WORKOS_REDIRECT_URI=http://localhost:3101/callback`. Do **not** set `WORKOS_API_KEY`: AuthKit runs as a public client.

Database: `bun run db:migrate`. Tests: `cd packages/api && bun test` (WBGT, UIL rules, practice engine, planning, alerts), `cd apps/server && bun test` (token verification). WBGT validation against UNC: `cd packages/api && bun run validate:wbgt`.

`bun run dev` runs everything through Alchemy and needs a Cloudflare account (`cd packages/infra && bunx alchemy profile edit`). `bun run deploy:prod` deploys web and API to Cloudflare (stage `prod`); production public URLs live in `apps/web/.env.production`.

## Limits

Scorch estimates conditions for a forecast grid cell, not a specific field; turf, shade and local wind matter, and an on-site WBGT meter is better when available. It is decision support for heat-safety rules, not medical advice.

## Credits and licenses

- Liljegren, J. C., Carhart, R. A., Lawday, P., Tschopp, S., Sharp, R. (2008). Modeling the Wet Bulb Globe Temperature Using Standard Meteorological Measurements. *Journal of Occupational and Environmental Hygiene* 5(10).
- **This product includes software produced by UChicago Argonne, LLC under Contract No. DE-AC02-06CH11357 with the Department of Energy.** WBGT v1.1, Copyright © 2008 UChicago Argonne, LLC; solar position routine by Nels Larson, PNNL. License text and modification notes are in [`packages/api/src/wbgt.ts`](packages/api/src/wbgt.ts).
- Clark, J., Konrad, C. (2020). Accuracy Assessment of Experimental WBGT Forecasts. NOAA SERCC / CISA.
- Texas UIL, Heat Stress & Athletic Participation plan.
- Weather data: National Weather Service (public domain); [Open-Meteo](https://open-meteo.com/) (CC BY 4.0).
