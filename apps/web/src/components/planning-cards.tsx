"use client";

import { ZONES, type Zone } from "@scorch/api/uil";
import { useQuery } from "@tanstack/react-query";

import { orpc } from "@/utils/orpc";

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

// Black needs a pattern: a black bar disappears on the dark theme.
const barClass = (z: Zone) =>
	z === "black"
		? "bg-[repeating-linear-gradient(135deg,#000_0_3px,#dc2626_3px_5px)]"
		: ZONE_STYLE[z].className;

function Card({
	title,
	children,
}: {
	title: string;
	children: React.ReactNode;
}) {
	return (
		<section className="grid gap-2 border p-4">
			<h2 className="text-sm font-medium">{title}</h2>
			{children}
		</section>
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
				Crunching 10 Augusts of weather for your field...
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

	return (
		<Card title={`Pre-season check · August ${years[0]}–${years[1]}`}>
			{usual && (
				<p className="text-sm">
					A 2-hour practice starting at <b>{slotLabel(usual.slot)}</b> hit{" "}
					<b>red or black</b> on{" "}
					<b className="text-red-500">{pct(usual.redOrBlack)}</b> of August
					days.{" "}
					{safest.slot !== usual.slot && (
						<>
							At <b>{slotLabel(safest.slot)}</b>: {pct(safest.redOrBlack)}.
						</>
					)}
				</p>
			)}
			<ul
				className="grid gap-1"
				aria-label="Share of August days by hottest zone, per start time"
			>
				{slots.map((s) => (
					<li
						key={s.slot}
						className="grid grid-cols-[4.5rem_1fr_3rem] items-center gap-2 text-xs"
					>
						<span
							className={
								s.slot === usualHour ? "font-semibold" : "text-muted-foreground"
							}
						>
							{slotLabel(s.slot)}
						</span>
						<span className="bg-muted flex h-3 overflow-hidden" aria-hidden>
							{ZONES.map((z) => (
								<span
									key={z}
									className={barClass(z)}
									style={{
										width: `${(s.byZone[z] / Math.max(1, s.days)) * 100}%`,
									}}
								/>
							))}
						</span>
						<span className="text-right tabular-nums">{pct(s.redOrBlack)}</span>
					</li>
				))}
			</ul>
			<p className="text-muted-foreground text-xs">
				Bars: share of days by hottest zone (green to black). Right: red or
				black. Open-Meteo historical weather, Liljegren WBGT, UIL Class{" "}
				{team.uilClass}.
			</p>
		</Card>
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
				<p className="text-sm">
					Your {slotLabel(team.usualStartTime)} practice looks fine for the next{" "}
					{q.data.length} days:{" "}
					{[...new Set(q.data.map((d) => d.usual))].map(
						(z) => z && <ZoneChip key={z} zone={z as Zone} className="mr-1" />,
					)}
				</p>
			) : (
				<ul className="grid gap-2 text-sm">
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
			<p className="text-sm">
				{practices} practice{practices === 1 ? "" : "s"},{" "}
				<b>{Math.round(hot)} min</b> in orange or hotter.
			</p>
			<span className="bg-muted flex h-3 overflow-hidden" aria-hidden>
				{ZONES.map((z) => (
					<span
						key={z}
						className={barClass(z)}
						style={{ width: `${total ? (minutes[z] / total) * 100 : 0}%` }}
					/>
				))}
			</span>
			<p className="text-muted-foreground text-xs">
				{ZONES.filter((z) => minutes[z] > 0)
					.map((z) => `${ZONE_STYLE[z].label} ${Math.round(minutes[z])} min`)
					.join(" · ")}
			</p>
			<p className="text-sm">
				<b>{practiceDays14}</b> practice day{practiceDays14 === 1 ? "" : "s"} in
				the last 14. Bodies adapt to heat over roughly 10–14 days of practice in
				it, so go easier on athletes who are new or coming back.
			</p>
		</Card>
	);
}
