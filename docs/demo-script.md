# Demo video script (under 3 minutes)

Record at 1080p, browser at about 430 px wide (phone layout) for the practice screen. Sign in and set up the team **before** recording: name "Westfield HS Varsity Football", Houston, Class 3, Football, usual start 4:00 PM.

| Time | Screen | Say |
|---|---|---|
| 0:00–0:20 | Landing page | "Exertional heatstroke is one of the most preventable deaths in high school sports. Since August 2026, Texas requires a WBGT heat reading before and every 30 minutes during every outdoor practice, with rules that tighten as it gets hotter. Most coaches do that with a clipboard. Scorch does it for them." |
| 0:20–0:45 | /practice, pre-season card | "Before the season: ten Augusts of weather for this exact field. A 4 PM practice in Houston hit red or black on a third of August days. At 6 AM, zero. That's a schedule decision a coach can make in March." Point at the bars, then the "This week" card: "During the season, the NWS forecast suggests a cooler start time when a day looks hot." |
| 0:45–0:55 | Alerts card | "Fifteen minutes before practice, the coach's phone gets the zone and the rules. That is the UIL pre-practice reading, done automatically." (Optional: show a test alert arriving.) |
| 0:55–1:55 | Start replay: Aug 18 2026, 9:00 AM, 60× | "It's December, so let's replay a real August morning in Houston at 60 times speed." Show yellow zone, break timer, tick cooling-zone checkbox. "Three rest breaks an hour, four minutes each, and the cooling tub is required." At 9:30 the zone turns orange: "Thirty-minute re-check: orange. Practice is now capped at two hours, football drops to shells, four breaks an hour." At 10:30 red, replay pauses on the alert: "Red. The cap drops to one hour, and they've already been out ninety minutes, so Scorch says stop now." |
| 1:55–2:20 | End practice, report | "Every reading, zone change, break and cooling check was logged automatically. One click to print it for the athletic director." Scroll the timeline. |
| 2:20–2:45 | /methodology | "Under the hood: the Liljegren WBGT model, the same science as the UNC tool UIL recommends, ported and verified against the original code. We validated against that tool, found we read about a degree low, and add a one-degree safety margin. Every UIL threshold is tested." |
| 2:45–2:58 | Landing page | "Scorch: heat-safe practices without the clipboard." |

Tips: hide the Next.js dev badge by recording the production build (`bun run build` then `next start -p 3101` in `apps/web`), or a deployed URL.
