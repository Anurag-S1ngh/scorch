# Fact-check — Scorch demo video

Every claim in `narration-script.md`, with its verification source.
Checked 2026-12-15 against the working tree (commit `8e29cbc`) and the live
deployment (https://scorch.anuragsingh2313.workers.dev).

| # | Claim in the script | Verified by |
|---|---|---|
| 1 | "Exertional heatstroke is one of the most preventable deaths in high school sports" | README.md line 7 ("Exertional heatstroke is a leading cause of preventable death in high school sports") and docs/devpost.md "Inspiration". Backed by the UIL heat-stress plan linked from the methodology page. |
| 2 | "Since August 2026, Texas UIL requires a WBGT reading before practice and every thirty minutes during it… rules that tighten" | README.md lines 9–11; docs/devpost.md; `packages/api/src/uil.ts` header comment ( UIL plan, effective Aug 1 2026). |
| 3 | "Scorch… checks the weather, applies the UIL thresholds, runs the break timer, and writes the compliance log — automatically" | `packages/api/src/practice.ts` (engine + log events), `apps/web/src/components/practice-run.tsx` (auto logging), `apps/server/src/scheduled.ts` (cron alert). Executed end to end on 2026-12-14 (replay produced a 19-row log). |
| 4 | "replays ten Augusts of weather for your exact field" | `packages/api/src/planning.ts` line 1 ("10 years of history"); in-app card shows "August 2017–2026". |
| 5 | "In Houston, a 4 PM practice hit red or black on 33% of August days. At 6 AM — zero" | Live pre-season card for the Houston field (UIL Class 3): "4:00 PM 33%", "6:00 AM 0%"; `apps/web/src/components/home/mocks.tsx` ScreenPlan uses the same numbers. Source data: Open-Meteo, 2017–2026. |
| 6 | "August 18 in Houston, replayed at 120 times speed" | `/practice` start panel defaults: Houston field, Tue Aug 18 2026, 9:00 AM, speed options 30×/60×/120×. Executed 2026-12-14. |
| 7 | "starts yellow — three breaks an hour, cooling tub required" | Replay log row "8:45 AM WBGT reading 84.9 Yellow" + `packages/api/src/uil.ts` `rulesFor("yellow")`: `breaks: {perHour: 3, minutesEach: 4}`, `coolingZoneRequired: true`. |
| 8 | "the 9:30 check climbs to orange: practice capped at two hours" | Replay log rows "9:30 AM WBGT reading 87.6 Orange" and "9:30 AM Zone changed"; `rulesFor("orange")`: `maxPracticeMinutes: 120`. Observed live on 2026-12-14. |
| 9 | "At 10:30 it hits red — one hour max — and they've already been out ninety minutes. So Scorch says stop now" | Replay log rows "10:30 AM WBGT reading 90.0 Red", "Practice ended"; stop alert `role="alert"`: "Practice time limit reached — UIL limits practice to 60 min… End practice now." Replay paused itself at 1:30:00 elapsed. Observed live on 2026-12-14. |
| 10 | "Every reading, zone change, break and cooling check — timestamped, ready to print" | Practice log page tiles ("WBGT readings 4", "Rest breaks / cooling checks 5 / 1"), 19 timestamped rows, Print button + print stylesheet (`print:max-w-none`). |
| 11 | "Liljegren WBGT model… ported from Argonne's reference code and verified to within a hundredth of a degree" | `packages/api/src/wbgt.ts` (Argonne C port, license header); `wbgt.test.ts`: 5,000 random inputs vs the reference algorithm, max |diff| 0.0137 °C (printed at test time; test asserts < 0.1 °C). README.md line 19. |
| 12 | "same science as the tool UIL recommends" | README.md line 25 and /methodology §1: the UNC/SERCC tool UIL links to uses the Liljegren method (Clark & Konrad 2020). |
| 13 | "Against the UNC tool, our estimate reads about a degree low… adds a one-degree margin" | `scripts/validate-wbgt.ts` output + /methodology §3 ("Bias −1.1 °F", "Safety margin: … +1°F"); `packages/api/src/uil.ts` `SAFETY_MARGIN_F = 1.0`. |
| 14 | "every zone boundary is unit-tested" | `packages/api/src/uil.test.ts` (boundary tests for 79.7 / 82.0 / 84.7 / 87.0 / 87.7 / 89.8 / 90.1 / 92.1); 42 tests pass (40 in `packages/api`, 2 in `apps/server`) — run 2026-12-14. |
| 15 | "on the phone already in the coach's pocket" (closing) | PWA installability: `apps/web/pwa.config.ts`, manifest, mobile layout tested at 360–430 px on 2026-12-15. The script does not claim offline functionality. |

## Claims deliberately NOT made (and why)

- **"Works offline"** — README states the timer keeps counting offline, but this was not demonstrated on video. Excluded from the script.
- **Push alerts arrive on the coach's phone** — implemented (`apps/server` cron + PushForge) but not demonstrated; the script mentions no alerts beyond the in-app ones shown.
- **Coach/user validation** — no coach quote exists. Do not imply one.
- **Performance numbers** — none were measured beyond the WBGT accuracy figures above. Do not invent response times or accuracy percentages.
- **Hardware WBGT sensing** — explicitly out of scope (README "Limits").
- **AI features** — the product has none by design (README "Not Doing").

## Numbers shown on screen, all from the live app

33% / 0% (pre-season tiles) · 84.9 °F yellow · 87.6 °F orange · 90.0 °F red ·
1:30:00 elapsed · 4 readings · 5 breaks / 1 cooling check · 0.014 °C (methodology).
