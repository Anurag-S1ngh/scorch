# Devpost submission draft

**Name:** Scorch
**Tagline:** Heat-safe practices for Texas high school teams, without the clipboard.
**Track:** Healthcare & Environmental

## Inspiration

Exertional heatstroke is among the most preventable causes of death in high school athletics, and it keeps happening in August practices. In 2026 Texas UIL made WBGT heat rules mandatory: a reading within 15 minutes before every outdoor practice and every 30 minutes during it, with practice caps, rest breaks, equipment limits and a cold-water cooling zone that change by zone. Coaches are expected to do this with a meter or a website and a clipboard, while running practice. We wanted the rule to run itself.

## What it does

- **Plan:** for the team's own field, 10 Augusts of hourly weather show how often each start time reached red or black (Houston, 4 PM: 33% of days; 6 AM: 0%). The NWS forecast flags hot days this week and suggests a cooler start.
- **Alert:** a push notification 15 minutes before practice with the forecast zone and its rules.
- **Run:** zone display, work/rest break timer, automatic 30-minute re-checks, cooling-tub checklist, and a stop alert when the UIL cap is reached. Rules never loosen mid-practice.
- **Record:** an automatic, printable practice log for the athletic director.
- **Replay:** run any past day with that day's real weather, sped up (so the demo works in December).

## How we built it

- **WBGT:** we ported Argonne's Liljegren WBGT reference code (C) to TypeScript so it runs in the browser and on Cloudflare Workers, and checked it against a reference build: max difference 0.014 °C over 5,000 random inputs.
- **Data:** NWS gridpoint forecasts for live use (sky cover converted to sunlight the same way as the UNC/SERCC tool) and Open-Meteo historical weather for replay and pre-season stats.
- **Validation:** an hourly comparison with the UNC/SERCC WBGT tool that UIL links to (four Texas cities). We read about 1 °F low, so Scorch adds a +1 °F safety margin before choosing a zone. We deliberately did not validate against the NWS's own WBGT product, which published measurements show runs 4–6 °F cool.
- **Rules engine:** UIL Class 2 and 3 thresholds and activity rules, unit-tested at every boundary; a pure practice engine shared by live and replay modes.
- **Stack:** Next.js 16 PWA, Hono + oRPC on Cloudflare Workers with a cron trigger, Neon Postgres + Drizzle, WorkOS AuthKit sign-in, Web Push via PushForge, Bun, Better-T-Stack.

## Challenges

- Neon's HTTP driver built an endpoint hostname that doesn't exist for newer Neon hosts; we pointed it at the endpoint host directly.
- A flaky local DNS resolver dropped database requests; we added retries only for DNS failures (requests that never left the machine), and made the practice log queue and retry so a compliance record can never silently lose entries.
- Choosing the right reference: the obvious one (NWS WBGT) is a different model with a known cold bias.

## Accomplishments

- A WBGT implementation verified against the original science code, and an honest validation published in the app.
- A real 2026 heat day replay where the zone climbs yellow → orange → red and the app stops practice exactly when the UIL rule says to.

## What we learned

Heat safety is a scheduling problem as much as a measurement problem: in Houston the same 2-hour practice is red-or-black on 64% of August days at noon and 0% at 6 AM.

## What's next

- Repeat validation in summer and against on-site WBGT meters (Kestrel) at real schools.
- Athletic director view across teams; other states' rules (Georgia, North Carolina, Florida...).
- Practice-day schedules for alerts, and offline-first logging for fields with no signal.

## Built with

typescript, next.js, react, hono, orpc, cloudflare-workers, neon, postgresql, drizzle, workos, web-push, bun, tailwindcss, open-meteo, national-weather-service

## Links to fill in

- Demo video (YouTube/Vimeo, embedding on): …
- Code (public GitHub repo): https://github.com/Anurag-S1ngh/scorch
- Live app: https://scorch-web-prod-5chltek4inbagjfz.anuragsingh2313.workers.dev
