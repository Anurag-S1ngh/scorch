import { buttonVariants } from "@scorch/ui/components/button";
import { BellRing, CalendarClock, ClipboardCheck, Timer } from "lucide-react";
import Link from "next/link";

import { HomeCta } from "@/components/home-cta";
import { ZoneChip } from "@/components/zone";

const STEPS = [
	{
		Icon: CalendarClock,
		title: "Plan",
		text: "Ten Augusts of weather for your field show which start times run hot. The NWS forecast flags a hot day and suggests a cooler slot.",
	},
	{
		Icon: BellRing,
		title: "Alert",
		text: "15 minutes before practice, your phone gets the zone and its rules. That's the UIL pre-practice reading, done for you.",
	},
	{
		Icon: Timer,
		title: "Run",
		text: "Big zone display, a work/rest break timer, re-checks every 30 minutes, the cooling-tub checklist, and a stop alert at the time limit.",
	},
	{
		Icon: ClipboardCheck,
		title: "Record",
		text: "Every reading, zone change and break is logged automatically. Print it for your athletic director.",
	},
] as const;

export default function Home() {
	return (
		<main className="container mx-auto grid max-w-3xl gap-12 px-4 py-12">
			<section className="grid gap-5">
				<p className="text-sm font-medium text-orange-500">
					For Texas high school coaches and band directors
				</p>
				<h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
					Heat-safe practices, without the clipboard.
				</h1>
				<p className="text-muted-foreground max-w-2xl text-lg">
					From August 2026, Texas UIL requires WBGT heat readings before and
					every 30 minutes during outdoor practice, with rules that tighten as
					it gets hotter. Scorch does the readings, applies the rules and keeps
					the log.
				</p>
				<HomeCta />
			</section>

			<section className="grid gap-3 border p-5" aria-labelledby="stat">
				<h2
					id="stat"
					className="text-muted-foreground text-xs font-medium tracking-wide uppercase"
				>
					Houston, August, 2017–2026
				</h2>
				<p className="text-xl">
					A 2-hour practice starting at <b>4:00 PM</b> reached{" "}
					<ZoneChip zone="red" /> or <ZoneChip zone="black" /> on{" "}
					<b className="text-red-500">33%</b> of days. Starting at{" "}
					<b>6:00 AM</b>: <b>0%</b>.
				</p>
				<p className="text-muted-foreground text-xs">
					Scorch&apos;s WBGT estimate from Open-Meteo historical weather, UIL
					Class 3 thresholds. Every team gets this for its own field.
				</p>
			</section>

			<section className="grid gap-4 sm:grid-cols-2">
				{STEPS.map(({ Icon, title, text }) => (
					<div key={title} className="grid content-start gap-2 border p-4">
						<Icon aria-hidden className="size-5 text-orange-500" />
						<h3 className="font-medium">{title}</h3>
						<p className="text-muted-foreground text-sm">{text}</p>
					</div>
				))}
			</section>

			<section className="grid gap-2">
				<h2 className="font-medium">Built on the same science UIL points to</h2>
				<p className="text-muted-foreground text-sm">
					Scorch uses the Liljegren WBGT model (also used by the UNC/SERCC tool
					UIL links to), National Weather Service forecasts, and the exact UIL
					Class 2 and Class 3 thresholds, with a +1°F safety margin.
				</p>
				<Link
					href="/methodology"
					className={buttonVariants({
						variant: "outline",
						className: "justify-self-start",
					})}
				>
					How it works and how we validated it
				</Link>
			</section>
		</main>
	);
}
