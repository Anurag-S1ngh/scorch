# Production notes — Scorch demo video

## Central story

A 2026 Texas rule makes WBGT readings and escalating safety limits mandatory
for every outdoor high-school practice. Coaches are expected to run practice
*and* do the paperwork. Scorch does the readings, applies the rules, runs the
timer and — the point — **writes the compliance record by itself**. The
compliance record writing itself is the spine of the video: every scene
either sets it up (pre-season insight), proves it (replay) or pays it off
(the finished log).

## Core value proposition

"Heat-safe practices, without the clipboard." A coach puts the phone down;
Scorch enforces the UIL plan and produces the record the athletic director
asks for.

## Target audience

Hackathon judges (Healthcare & Environmental track), secondarily Texas
coaches, athletic trainers and band directors.

## Strongest differentiator

The combination of:
1. a **verified** physics-based WBGT estimate (Liljegren port, checked against
   the UNC/SERCC tool UIL links to, with a +1 °F safety margin), and
2. an **automatic, timestamped compliance record**, produced while the coach
   runs practice — proven on-screen with a real 2026 heat-day replay.

## Verified technical details (safe to state)

- WBGT model: Liljegren et al. (2008), ported from Argonne's reference C code
  to TypeScript. Test: 5,000 random inputs agree with the original algorithm;
  observed max difference 0.0137 °C (the test asserts < 0.1 °C; the README's
  0.014 °C is the observed maximum).
- Validation: hourly comparison with the UNC/SERCC tool (4 Texas cities);
  Scorch reads ≈ 1 °F low, so it adds `SAFETY_MARGIN_F = 1.0` before choosing
  a zone. Chart lives on `/methodology`.
- Rules: UIL Class 2 (79.7 / 84.7 / 87.7 / 89.8 °F) and Class 3
  (82.0 / 87.0 / 90.1 / 92.1 °F) thresholds, every boundary unit-tested
  (40 tests pass in `packages/api`).
- Replay: the practice engine is one pure state machine shared by live and
  replay modes; the Aug 18 2026 Houston replay escalates Yellow (84.9) →
  Orange (87.6, 2 h cap) → Red (90.0, 1 h cap) and pauses on the time-limit
  alert at 1:30:00 elapsed.
- Stack (mention selectively): Next.js PWA, Hono + oRPC on Cloudflare
  Workers (cron for the pre-practice push), Neon Postgres + Drizzle, WorkOS
  AuthKit, Web Push via PushForge, Bun.

## Do not claim

- Hardware WBGT sensing; on-site meters are better (stated in the app's own limits).
- "Works offline" — the PWA claim exists in the README but was not demonstrated; leave it out of this video.
- Coach/user validation — none was obtained.
- Any AI/LLM capability — the product deliberately has none.

## Pronunciation guidance

- **WBGT** — spoken as letters: "double-you-bee-gee-tee" (expand once: "wet-bulb globe temperature").
- **Liljegren** — "LIL-yeh-gren" (hard g).
- **UIL** — letters: "you-eye-ell".
- **Argonne** — "AR-gon".
- **Hono** — "HOH-noh". Only name it if the judge cares about stack; it is not in the narration.
- **Neon / Drizzle / WorkOS** — plain English names, no emphasis needed.

## Narration tone and pacing

- Measured, warm, matter-of-fact; a coach explaining to another coach, not a hype reel.
- The script is **236 words ≈ 112 s of speech at 126 wpm**; with the scripted pauses it lands at ~120 s. To keep headroom, deliver at 130–135 wpm; the first line to drop if running long is "And it still happens in August practice." (the hook still works without it), then "Coaches do it with a clipboard mid-practice."
- Emphasis beats: "33%… zero" (beat 1); "stop now" (beat 2); "already written" (beat 3); "hundredth of a degree" (tech).
- Let the red stop alert land in silence for ~0.7 s before the narration resumes.
- Slight smile on the closing line; no upward inflection on "Scorch".

## Music and sound design

- Music: light, optimistic, mid-tempo (≈ 95–105 BPM), marimba/mallets + soft
  strings, −18 dB under VO; a subtle riser into the red-zone moment and a
  release when the alert appears.
- Duck music fully for the "stop now" line and the 0.7 s hold.
- UI sounds only: a soft tick per zone change, one soft "confirm" click on the
  cooling check and on End practice, a quiet printer/page whoosh for the print
  preview. Keep everything at −6 dB or lower.
- Ambient field bed under the first two scenes: light wind, distant whistle,
  low in the mix; fade out at the solution scene.
- No narration during the final logo hold.

## Deliverable

1080×1920 (vertical) or 1920×1080 (horizontal) 1080p export; captions burned
in or as a sidecar SRT from this script.
