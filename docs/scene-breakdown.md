# Scene breakdown — Scorch demo (≈ 115 s)

Production plan for the video agent. Narration matches `narration-script.md`
(~233 words). Every interaction below exists and was run against the live
deployment on 2026-12-15; the replay flow was executed end to end on local
dev on 2026-12-14.

Live URLs:
- Web: https://scorch.anuragsingh2313.workers.dev
- API: https://scorch-server-prod-dfeaediu7rexfjn6.anuragsingh2313.workers.dev

| Timestamp | Visual direction | Voiceover | On-screen text |
|---|---|---|---|
| 0:00–0:09 | Open on the home page hero at 1280×800, centered on the headline. Push in slowly (~5% scale) for 3 s, hold 2 s. The illustration clusters are already animating (bob, coin spin) — do not stop them. | Exertional heatstroke is one of the most preventable deaths in high school sports — and it still happens in August practice. | "Exertional heatstroke — one of the most preventable deaths in high school sports" (lower third, fade in at 0:03) |
| 0:09–0:26 | Cut to a stock aerial photo of a high-school practice field in Texas sun. Overlay three text chips in sequence as each requirement is spoken. At 0:20 cut back to the web app at 430 px wide (phone layout) on `/practice`, framing the big zone badge. | Since August 2026, Texas UIL requires WBGT readings before and every thirty minutes during outdoor practice, with rules that tighten as it gets hotter. Coaches do it with a clipboard mid-practice. | Chips: "reading before + every 30 min" · "limits by zone" · "breaks tighten as it heats" |
| 0:26–0:40 | Back to the hero. Slow lateral drift left→right across the two illustration clusters. Cut to the four step cards (Plan / Alert / Run / Record) as each clause is spoken; highlight each card's visual ~1 s. | Scorch runs that rule for the coach: it checks the weather, applies the UIL thresholds, runs the timer, and writes the compliance log. | "Scorch — heat-safe practices, without the clipboard" |
| 0:40–0:55 | Sign in off-camera (do not show sign-in on screen). Open `/practice`. The pre-season card is in view: highlight the "Your usual start · 4:00 PM 33%" tile, then the "Coolest start · 6:00 AM 0%" tile, then a vertical sweep down the zone bars, pausing on the ringed 4:00 PM row. | Before the season, Scorch replays ten Augusts for your field. In Houston, a 4 PM practice hit red or black on 33% of August days. At 6 AM — zero. | "10 Augusts · your field · 33% vs 0%" |
| 0:55–1:15 | On `/practice`, set Speed to **120× (2 h in 1 min)** and click **Start replay** (defaults: Tue Aug 18 2026, 9:00 AM). Record ~45 s of real time. Do not cut: viewers see the zone banner change Yellow → Orange (≈25 s real) → Red (≈52 s real), the timers running and the log filling underneath. On the red "Practice time limit reached" alert, zoom to the alert box; the replay pauses itself. If timing is tight, speed-ramp the middle segment 1.2–1.4× but keep every zone change visible at normal speed. | Now a real heat day: August 18, Houston, sped up 120 times. It starts yellow — three breaks an hour. The 9:30 check: orange, two-hour cap. At 10:30, red — one hour max — and they've been out ninety minutes. Scorch says stop now. | "Yellow → Orange → Red · stop at the UIL time limit" (appears with the red alert) |
| 1:15–1:25 | Click **End practice**; the practice log page (`/practices/…`) loads. Scroll the event table top→bottom (~4 s), then open the browser print preview (⌘P) and show the one-page record; close it. | End practice, and the record is already written — every reading, break and cooling check, ready to print for the athletic director. | "0 paperwork" (lower third) |
| 1:25–1:45 | Cut to `/methodology`. Flash the "4. Texas UIL rules applied" zone table (~2 s), then scroll to the validation scatter chart and hold 3 s on the shaded ±1.5 °F band. Optional 1 s code overlay: `packages/api/src/uil.test.ts` passing (40 tests). | Scorch runs the Liljegren WBGT model — the same science as the tool UIL recommends — ported from Argonne's reference code, verified to a hundredth of a degree. It reads a degree low, so we add a one-degree margin. Every boundary is unit-tested. | "Liljegren model · verified to 0.014 °C · +1 °F safety margin · every boundary tested" |
| 1:45–2:00 | Return to the home hero (scroll to top in one smooth motion). Push in on the headline for 3 s, hold. Fade to the logo lockup with the live URL. | Heat safety is a scheduling problem as much as a measurement problem — and Scorch solves both. Heat-safe practices, without the clipboard. | Logo + "scorch · heat-safe practices, without the clipboard" + live URL |

## Notes for the recording agent

- Record the **production** deployment, not dev (no Next.js dev badge).
- Phone framing for the practice screen: browser window ≈ 430 px wide, 1080p recording, or the deployed URL on a real phone.
- The replay's zone changes land at **real times**: Orange at 9:30 AM (≈25 s into a 120× run), Red + stop alert at 10:30 AM (≈52 s). Build the edit around those two moments; the stretch between them can be gently sped up.
- The log table in Beat 3 has 19 rows for the Aug 18 replay; scrolling top→bottom at normal speed takes ~4 s.
- Do not show the sign-in flow; sign in before recording. Do not show any personal email in the avatar.
- The "Turn on alerts" button and the account menu exist but are not part of the story — keep them out of frame.
