"use client";

import { ZONE_THRESHOLDS, ZONES, type Zone } from "@scorch/api/uil";
import { cn } from "@scorch/ui/lib/utils";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { orpc } from "@/utils/orpc";

import { SectionCard } from "./page-header";
import { ZONE_STYLE, ZoneChip } from "./zone";

interface Team {
	latitude: number;
	longitude: number;
	uilClass: number;
	timezone: string;
	usualStartTime: string;
}

const fieldOf = (t: Team) => ({
	latitude: t.latitude,
	longitude: t.longitude,
	uilClass: t.uilClass as 2 | 3,
	timezone: t.timezone as "America/Chicago" | "America/Denver",
});

/** "16:00" -> "4:00 PM" */
const slotLabel = (slot: string) => {
	const [h = 0, m = 0] = slot.split(":").map(Number);
	return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};

const pct = (x: number) => `${Math.round(x * 100)}%`;

// Black gets fine grey stripes: still reads as black, but stays visible on
// the dark theme and never looks like the red segment next to it.
const barClass = (z: Zone) =>
	z === "black"
		? "bg-[repeating-linear-gradient(135deg,#171717_0_3px,#525252_3px_4.5px)]"
		: ZONE_STYLE[z].className;

function Card({
	title,
	children,
	className,
}: {
	title: string;
	children: React.ReactNode;
	className?: string;
}) {
	return (
		<SectionCard
			title={title}
			className={cn("text-[15px] leading-relaxed", className)}
		>
			{children}
		</SectionCard>
	);
}

/** Ten Augusts of history: how often each start time reached red or black. */
export function PreseasonCard({ team }: { team: Team }) {
	const q = useQuery({
		...orpc.planning.preseason.queryOptions({ input: fieldOf(team) }),
		staleTime: Number.POSITIVE_INFINITY,
	});
	if (q.isLoading)
		return (
			<Card title="Pre-season check">
				<p className="text-muted-foreground">
					Crunching 10 Augusts of weather for your field...
				</p>
				<div aria-hidden className="grid gap-2.5 motion-safe:animate-pulse">
					{[92, 80, 86, 74, 88].map((w) => (
						<span
							key={w}
							className="bg-beige-hover h-4 rounded-full"
							style={{ width: `${w}%` }}
						/>
					))}
				</div>
			</Card>
		);
	if (!q.data)
		return (
			<Card title="Pre-season check">
				Couldn&apos;t load history for this field.
			</Card>
		);

	const { slots, years } = q.data;
	const usualHour = `${team.usualStartTime.slice(0, 2)}:00`;
	const usual = slots.find((s) => s.slot === usualHour);
	const safest = slots.reduce((a, b) => (b.redOrBlack < a.redOrBlack ? b : a));
	const share = (s: (typeof slots)[number], z: Zone) =>
		s.byZone[z] / Math.max(1, s.days);

	return (
		<Card
			title={`Pre-season check · August ${years[0]}–${years[1]}`}
			className="gap-6 p-6 sm:p-8"
		>
			{/* stays tucked under the title despite the larger section gap */}
			<p className="text-muted-foreground -mt-4">
				How often a 2-hour practice hit each zone, by start time.
			</p>

			{/* The two numbers that matter, up front */}
			<div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
				{usual && (
					<StatTile
						label={`Your usual start · ${slotLabel(usual.slot)}`}
						value={pct(usual.redOrBlack)}
						tone={riskTone(usual.redOrBlack)}
						note="of August days hit red or black"
					/>
				)}
				{(!usual || safest.slot !== usual.slot) && (
					<StatTile
						label={`Coolest start · ${slotLabel(safest.slot)}`}
						value={pct(safest.redOrBlack)}
						tone={riskTone(safest.redOrBlack)}
						note="of August days hit red or black"
					/>
				)}
			</div>

			<ZoneLegend uilClass={team.uilClass as 2 | 3} />

			<ul
				className="-mx-2 grid gap-2.5 sm:gap-1.5"
				aria-label="Share of August days by hottest zone, per start time"
			>
				{slots.map((s) => {
					const isUsual = s.slot === usualHour;
					return (
						<li
							key={s.slot}
							className={cn(
								// phones: bar on top, time and % underneath; sm+: one line
								"grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1.5 rounded-[12px] px-2 py-2 text-[13px] [grid-template-areas:'bar_bar'_'time_pct'] sm:grid-cols-[5.5rem_1fr_3rem] sm:gap-x-4 sm:[grid-template-areas:'time_bar_pct']",
								isUsual && "bg-background ring-foreground/10 ring-1",
							)}
						>
							<span
								className={cn(
									"tabular-nums [grid-area:time]",
									isUsual ? "text-ink font-semibold" : "text-muted-foreground",
								)}
							>
								{slotLabel(s.slot)}
								{isUsual && (
									<span className="sr-only"> (your usual start)</span>
								)}
							</span>
							<span className="flex h-4 gap-[2px] [grid-area:bar]" aria-hidden>
								{ZONES.filter((z) => s.byZone[z] > 0).map((z) => (
									<span
										key={z}
										title={`${ZONE_STYLE[z].label}: ${s.byZone[z]} of ${s.days} days (${pct(share(s, z))})`}
										className={cn(
											// every zone is its own pill, rounded on both ends
											"min-w-1.5 rounded-full",
											barClass(z),
										)}
										style={{ width: `${share(s, z) * 100}%` }}
									/>
								))}
							</span>
							<span
								className={cn(
									"text-right font-medium tabular-nums [grid-area:pct]",
									TONE_TEXT[riskTone(s.redOrBlack)],
								)}
							>
								{pct(s.redOrBlack)}
							</span>
							{/* Bars are visual only; screen readers get the breakdown */}
							<span className="sr-only">
								red or black.{" "}
								{ZONES.filter((z) => s.byZone[z] > 0)
									.map((z) => `${ZONE_STYLE[z].label} ${pct(share(s, z))}`)
									.join(", ")}
							</span>
						</li>
					);
				})}
			</ul>
			<p className="text-muted-foreground text-xs leading-relaxed">
				Each bar splits August days by the hottest zone the practice reached;
				the number is the share in red or black. Open-Meteo historical weather,
				Liljegren WBGT, UIL Class {team.uilClass}.
			</p>
		</Card>
	);
}

type Tone = "low" | "mid" | "high";
/** Under 10% calm, 10–39% caution, 40%+ danger. */
const riskTone = (x: number): Tone =>
	x >= 0.4 ? "high" : x >= 0.1 ? "mid" : "low";
const TONE_TEXT: Record<Tone, string> = {
	low: "text-fam-green-text",
	mid: "text-fam-orange-text",
	high: "text-red-700 dark:text-red-400",
};

function StatTile({
	label,
	value,
	tone,
	note,
}: {
	label: string;
	value: string;
	tone: Tone;
	note: string;
}) {
	return (
		<div className="bg-background grid gap-1 rounded-[18px] px-5 py-4">
			<span className="text-muted-foreground text-[13px]">{label}</span>
			<span
				className={cn(
					"font-display text-[32px] leading-[1.1] font-medium tracking-[-0.02em] tabular-nums",
					TONE_TEXT[tone],
				)}
			>
				{value}
			</span>
			<span className="text-muted-foreground text-[13px]">{note}</span>
		</div>
	);
}

/** The UIL rule that matters most in each zone, in a few words. */
const ZONE_GIST: Record<Zone, string> = {
	green: "Normal practice",
	yellow: "Cooling tub on site",
	orange: "2 h max",
	red: "1 h max",
	black: "No outdoor practice",
};

/** WBGT range for a zone under the team's UIL class, e.g. Class 3 yellow "82.0–86.9°F". */
function zoneRange(uilClass: 2 | 3, z: Zone) {
	const t = ZONE_THRESHOLDS[uilClass];
	const i = ZONES.indexOf(z);
	if (i === 0) return `under ${t[0].toFixed(1)}°F`;
	if (i === 4) return `${t[3].toFixed(1)}°F and up`;
	return `${(t[i - 1] as number).toFixed(1)}–${((t[i] as number) - 0.1).toFixed(1)}°F`;
}

function ZoneLegend({ uilClass }: { uilClass: 2 | 3 }) {
	return (
		<div className="grid gap-3">
			<ul
				className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
				aria-label={`What the zones mean (UIL Class ${uilClass}, WBGT)`}
			>
				{ZONES.map((z) => (
					<li
						key={z}
						className="bg-background grid content-start gap-1 rounded-[14px] px-4 py-3 text-[12px] leading-snug"
					>
						<span className="text-ink flex items-center gap-1.5 text-[13px] font-medium">
							<span
								aria-hidden
								className={cn("size-2.5 shrink-0 rounded-full", barClass(z))}
							/>
							{ZONE_STYLE[z].label}
						</span>
						<span className="text-muted-foreground tabular-nums">
							{zoneRange(uilClass, z)}
						</span>
						<span className="text-ink">{ZONE_GIST[z]}</span>
					</li>
				))}
			</ul>
			<Link
				href="/methodology#uil-rules"
				className="text-fam-blue-text justify-self-start text-[13px] font-medium hover:underline"
			>
				Full UIL rules for each zone
			</Link>
		</div>
	);
}

/** NWS forecast for the coming days: suggest a cooler start time when there is one. */
export function MoveItCard({ team }: { team: Team }) {
	const q = useQuery(
		orpc.planning.week.queryOptions({
			input: { ...fieldOf(team), usualStartTime: team.usualStartTime },
		}),
	);
	if (q.isLoading)
		return <Card title="This week">Checking the NWS forecast...</Card>;
	if (!q.data)
		return <Card title="This week">Couldn&apos;t load the forecast.</Card>;
	const day = (d: string) =>
		new Intl.DateTimeFormat("en-US", {
			weekday: "short",
			month: "short",
			day: "numeric",
			timeZone: "UTC",
		}).format(new Date(`${d}T12:00:00Z`));
	const moves = q.data.filter((d) => d.better);

	return (
		<Card title="This week (NWS forecast)">
			{moves.length === 0 ? (
				<p>
					Your {slotLabel(team.usualStartTime)} practice looks fine for the next{" "}
					{q.data.length} days:{" "}
					{[...new Set(q.data.map((d) => d.usual))].map(
						(z) => z && <ZoneChip key={z} zone={z as Zone} className="mr-1" />,
					)}
				</p>
			) : (
				<ul className="grid gap-2">
					{moves.map((d) => (
						<li key={d.date} className="flex flex-wrap items-center gap-1.5">
							<b>{day(d.date)}</b>: {slotLabel(team.usualStartTime)} looks{" "}
							<ZoneChip zone={d.usual as Zone} />. Move it to{" "}
							{slotLabel(d.better?.slot ?? "")}?{" "}
							<ZoneChip zone={d.better?.zone as Zone} />
						</li>
					))}
				</ul>
			)}
		</Card>
	);
}

/** Minutes in each zone over the last week of practices, plus recent practice days. */
export function HeatLoadCard() {
	const q = useQuery(orpc.practice.heatLoad.queryOptions());
	if (!q.data) return null;
	const { minutes, practices, practiceDays14, mode, to } = q.data;
	const total = ZONES.reduce((a, z) => a + minutes[z], 0);
	const hot = minutes.orange + minutes.red + minutes.black;

	return (
		<Card
			title={`Heat load · 7 days to ${new Date(to).toLocaleDateString("en-US", { month: "short", day: "numeric" })}${mode === "replay" ? " (replays)" : ""}`}
		>
			<p>
				{practices} practice{practices === 1 ? "" : "s"},{" "}
				<b>{Math.round(hot)} min</b> in orange or hotter.
			</p>
			<span className="flex h-4 gap-[2px]" aria-hidden>
				{ZONES.filter((z) => minutes[z] > 0).map((z) => (
					<span
						key={z}
						className={cn("min-w-1.5 rounded-full", barClass(z))}
						style={{ width: `${total ? (minutes[z] / total) * 100 : 0}%` }}
					/>
				))}
			</span>
			<p className="text-muted-foreground text-xs leading-relaxed">
				{ZONES.filter((z) => minutes[z] > 0)
					.map((z) => `${ZONE_STYLE[z].label} ${Math.round(minutes[z])} min`)
					.join(" · ")}
			</p>
			<p>
				<b>{practiceDays14}</b> practice day{practiceDays14 === 1 ? "" : "s"} in
				the last 14. Bodies adapt to heat over roughly 10–14 days of practice in
				it, so go easier on athletes who are new or coming back.
			</p>
		</Card>
	);
}
