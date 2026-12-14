import { buttonVariants } from "@scorch/ui/components/button";
import { cn } from "@scorch/ui/lib/utils";
import {
	ArrowRight,
	BellRing,
	CalendarClock,
	ClipboardCheck,
	Timer,
} from "lucide-react";
import Link from "next/link";

import {
	HeroArtLeft,
	HeroArtRight,
	ScienceArt,
	StatArtLeft,
	StatArtRight,
} from "@/components/home/art";
import {
	AlertVisual,
	LogVisual,
	PlanBarsVisual,
	TimerVisual,
} from "@/components/home/mocks";
import { RollingNumber, TiltCard } from "@/components/home/motion";
import { Reveal } from "@/components/home/reveal";
import { HomeCta } from "@/components/home-cta";
import { ZoneChip } from "@/components/zone";

const wrap = "mx-auto w-full max-w-[67rem] px-6";
/** Body: Inter 15px / 1.5 in the secondary grey. */
const lead = "text-muted-foreground text-[15px] leading-[1.5]";
/** Zone chips set inside display-size text scale with it. */
const bigChip =
	"gap-[0.2em] px-[0.45em] py-[0.12em] align-[0.12em] text-[0.5em] [&_svg]:size-[1.05em]";

const STEPS = [
	{
		Icon: CalendarClock,
		title: "Plan",
		text: "Ten Augusts of weather for your field show which start times run hot. The NWS forecast flags a hot day and suggests a cooler slot.",
		color: "text-fam-blue-text",
		Visual: PlanBarsVisual,
	},
	{
		Icon: BellRing,
		title: "Alert",
		text: "15 minutes before practice, your phone gets the zone and its rules. That's the UIL pre-practice reading, done for you.",
		color: "text-fam-orange-text",
		Visual: AlertVisual,
	},
	{
		Icon: Timer,
		title: "Run",
		text: "Big zone display, a work/rest break timer, re-checks every 30 minutes, the cooling-tub checklist, and a stop alert at the time limit.",
		color: "text-fam-green-text",
		Visual: TimerVisual,
	},
	{
		Icon: ClipboardCheck,
		title: "Record",
		text: "Every reading, zone change and break is logged automatically. Print it for your athletic director.",
		color: "text-fam-gold-text",
		Visual: LogVisual,
	},
] as const;

export default function Home() {
	return (
		<main>
			{/* Hero: a centred column between two dense illustration clusters
			    that run off the viewport edges. */}
			<section className="relative overflow-hidden">
				<HeroArtLeft className="pointer-events-none absolute top-1/2 left-[-56px] hidden w-[clamp(240px,calc(50vw-330px),640px)] -translate-y-1/2 lg:block" />
				<HeroArtRight className="pointer-events-none absolute top-1/2 right-[-56px] hidden w-[clamp(240px,calc(50vw-330px),640px)] -translate-y-1/2 lg:block" />

				<div className="relative mx-auto grid max-w-[46rem] justify-items-center px-6 pt-8 pb-8 text-center sm:pt-12 lg:min-h-[520px] lg:content-center lg:pt-0 lg:pb-10">
					<p className="hero-in text-fam-orange-text text-[15px] leading-[1.5] font-semibold text-balance">
						For Texas high school coaches and band directors
					</p>
					<h1
						className="hero-in mt-3 text-[36px] leading-[1.1] font-medium tracking-[-0.02em] text-balance min-[380px]:text-[40px] sm:text-[54px] lg:text-[clamp(46px,4.6vw,68px)]"
						style={{ animationDelay: "60ms" }}
					>
						Heat-safe practices,{" "}
						<span className="sm:block">without the clipboard.</span>
					</h1>
					<p
						className={cn(lead, "hero-in mt-5 max-w-[440px] text-pretty")}
						style={{ animationDelay: "120ms" }}
					>
						From August 2026, Texas UIL requires WBGT heat readings before and
						every 30 minutes during outdoor practice, with rules that tighten as
						it gets hotter. Scorch does the readings, applies the rules and
						keeps the log.
					</p>
					<div className="hero-pop mt-7" style={{ animationDelay: "200ms" }}>
						<HomeCta />
					</div>
				</div>

				{/* Phones and tablets: both clusters side by side, cropped by
				    the screen edges */}
				<div
					aria-hidden
					className="flex justify-center overflow-hidden pb-4 lg:hidden"
				>
					<HeroArtLeft className="-mr-[6vw] -ml-[10vw] w-[60vw] max-w-[400px] shrink-0" />
					<HeroArtRight className="-mr-[10vw] -ml-[6vw] w-[60vw] max-w-[400px] shrink-0" />
				</div>
			</section>

			{/* Pre-season stat */}
			<section
				aria-labelledby="stat"
				className={cn(wrap, "pt-4 pb-5 md:pt-6 md:pb-7")}
			>
				<Reveal>
					<TiltCard max={2.5}>
						<div className="bg-beige relative overflow-hidden rounded-[24px] px-6 py-12 text-center sm:px-12 md:px-24 md:py-[72px]">
							<StatArtLeft className="pointer-events-none absolute -bottom-6 -left-8 hidden w-[170px] md:block lg:w-[210px]" />
							<StatArtRight className="pointer-events-none absolute -top-1 -right-6 hidden w-[170px] md:block lg:w-[210px]" />

							<h2
								id="stat"
								className="text-fam-blue-text text-[15px] leading-[1.5] font-semibold"
							>
								Houston, August, 2017–2026
							</h2>
							<p className="font-display text-ink relative mx-auto mt-4 max-w-[700px] text-[26px] leading-[1.35] font-medium tracking-[-0.02em] text-balance sm:text-[34px] md:text-[40px] md:leading-[1.3]">
								A 2-hour practice starting at{" "}
								<b className="font-semibold whitespace-nowrap">4:00 PM</b>{" "}
								reached <ZoneChip zone="red" className={bigChip} /> or{" "}
								<ZoneChip zone="black" className={bigChip} /> on{" "}
								<b className="text-fam-orange-text font-semibold">
									<RollingNumber value="33%" />
								</b>{" "}
								of days. Starting at{" "}
								<b className="font-semibold whitespace-nowrap">6:00 AM</b>:{" "}
								<b className="text-fam-green-text font-semibold">
									<RollingNumber value="0%" />
								</b>
								.
							</p>
							<p className="text-muted-foreground relative mx-auto mt-6 max-w-[460px] text-[13px] leading-[1.5]">
								Scorch&apos;s WBGT estimate from Open-Meteo historical weather,
								UIL Class 3 thresholds. Every team gets this for its own field.
							</p>
						</div>
					</TiltCard>
				</Reveal>
			</section>

			{/* Plan, alert, run, record: cream cards holding cropped bits of the app */}
			<section className={cn(wrap, "pb-16 md:pb-[112px]")}>
				<ul className="grid gap-5 sm:grid-cols-2 md:gap-7">
					{STEPS.map(({ Icon, title, text, color, Visual }, i) => (
						<Reveal
							as="li"
							key={title}
							delay={(i % 2) * 90}
							className="min-w-0"
						>
							<TiltCard className="h-full">
								<div className="bg-beige h-full overflow-hidden rounded-[24px]">
									<div
										aria-hidden
										className="grid h-[200px] place-items-center px-5 sm:h-[230px]"
									>
										<Visual />
									</div>
									<div className="px-6 pb-7 text-center sm:px-8">
										<h3 className="font-display text-ink flex items-center justify-center gap-2 text-[21px] leading-[1.3] font-medium tracking-[-0.02em]">
											<Icon aria-hidden className={cn("size-5", color)} />
											{title}
										</h3>
										<p className={cn(lead, "mx-auto mt-2 max-w-[400px]")}>
											{text}
										</p>
									</div>
								</div>
							</TiltCard>
						</Reveal>
					))}
				</ul>
			</section>

			{/* The science */}
			<section className="bg-tint overflow-hidden">
				<div
					className={cn(
						wrap,
						"grid items-center gap-8 py-16 md:grid-cols-2 md:gap-[72px] md:py-[104px]",
					)}
				>
					<Reveal className="md:order-2">
						<ScienceArt className="mx-auto w-full max-w-[340px] md:max-w-[440px]" />
					</Reveal>
					<Reveal
						variant="rise"
						delay={80}
						className="grid justify-items-center text-center md:justify-items-start md:text-left"
					>
						<h2 className="font-display text-ink max-w-[460px] text-[32px] leading-[1.12] font-medium tracking-[-0.02em] text-balance md:text-[44px] md:leading-[1.1]">
							Built on the same science UIL points to
						</h2>
						<p className={cn(lead, "mt-4 max-w-[440px]")}>
							Scorch uses the Liljegren WBGT model (also used by the UNC/SERCC
							tool UIL links to), National Weather Service forecasts, and the
							exact UIL Class 2 and Class 3 thresholds, with a +1°F safety
							margin.
						</p>
						<Link
							href="/methodology"
							className={cn(
								buttonVariants({ variant: "secondary" }),
								"mt-7 h-auto min-h-10 gap-2 py-2 pr-4 pl-[18px] whitespace-normal",
							)}
						>
							How it works and how we validated it
							<ArrowRight aria-hidden />
						</Link>
					</Reveal>
				</div>
			</section>
		</main>
	);
}
