import type { Zone } from "@scorch/api/uil";
import { cn } from "@scorch/ui/lib/utils";
import {
	ArrowRight,
	Check,
	ChevronRight,
	Droplets,
	FileText,
	MapPin,
	Pause,
	Printer,
	Snowflake,
	Timer,
	WifiOff,
} from "lucide-react";

import { LogoMark } from "../logo";
import { ZONE_STYLE, ZoneChip } from "../zone";
import { RollingNumber } from "./motion";

/* All mock UI is decorative: the real screens live behind sign-in. Values
   follow the UIL Class 3 chart encoded in packages/api/src/uil.ts. */

const ZONE_BAR: Record<Zone, string> = {
	green: "bg-green-600",
	yellow: "bg-yellow-400",
	orange: "bg-orange-500",
	red: "bg-red-600",
	black: "bg-neutral-900",
};

/* ---------------------------------------------------------------- phone frame */

export function Phone({
	children,
	className,
}: {
	children: React.ReactNode;
	className?: string;
}) {
	return (
		<div
			className={cn(
				"relative mx-auto w-[236px] rounded-[38px] bg-[#111] p-[9px] shadow-[0_0_0_1.5px_#3a3a3a_inset]",
				className,
			)}
		>
			<div className="relative h-full overflow-hidden rounded-[30px] bg-white text-[#121212]">
				<div className="flex items-center justify-between px-6 pt-3 pb-1 text-[11px] font-semibold">
					<span>9:41</span>
					<span className="h-[18px] w-[70px] rounded-full bg-[#111]" />
					<span className="flex items-center gap-0.5">
						<span className="h-2 w-3 rounded-[2px] bg-[#121212]" />
					</span>
				</div>
				{children}
			</div>
		</div>
	);
}

function ScreenTitle({ children }: { children: React.ReactNode }) {
	return (
		<p className="font-display px-4 pt-2 pb-2 text-[19px] font-semibold tracking-[-0.03em]">
			{children}
		</p>
	);
}

/** Pre-season insight: share of August days in red/black by start time. */
export function ScreenPlan() {
	const rows: [string, number, Zone][] = [
		["6:00 AM", 0, "green"],
		["7:30 AM", 4, "yellow"],
		["9:00 AM", 12, "orange"],
		["3:30 PM", 31, "red"],
		["4:00 PM", 33, "red"],
		["6:30 PM", 9, "orange"],
	];
	return (
		<div className="h-[420px]">
			<ScreenTitle>Start times</ScreenTitle>
			<p className="px-4 text-[11px] text-[#6f6c69]">
				Red or black days, 10 Augusts · Houston
			</p>
			<ul className="mt-3 grid gap-2.5 px-4">
				{rows.map(([t, pct, z]) => (
					<li key={t} className="grid gap-1">
						<div className="flex items-baseline justify-between text-[12px]">
							<span className="font-medium">{t}</span>
							<RollingNumber value={`${pct}%`} className="text-[#6f6c69]" />
						</div>
						<div className="h-2 rounded-full bg-[#F6F4EF]">
							<div
								className={cn("h-2 rounded-full", ZONE_BAR[z])}
								style={{ width: `${Math.max(pct * 2.6, 4)}%` }}
							/>
						</div>
					</li>
				))}
			</ul>
			<div className="mx-4 mt-4 rounded-[20px] bg-[#FBFAF9] p-3 text-[11px] leading-snug">
				<span className="font-semibold">Move it?</span> Thursday 4:00 PM looks{" "}
				<span className="font-semibold text-orange-700">orange</span>. 7:00 AM
				stays green.
			</div>
		</div>
	);
}

/** Practice mode: zone badge, rules and the break timer. */
export function ScreenRun() {
	return (
		<div className="h-[420px]">
			<div className="mx-3 mt-2 rounded-[22px] bg-orange-500 p-4 text-black">
				<div className="flex items-center justify-between text-[11px] font-semibold">
					<span>
						WBGT <RollingNumber value="88.4°F" />
					</span>
					<span className="rounded-full bg-black/10 px-2 py-0.5">Live</span>
				</div>
				<p className="font-display mt-1 text-[34px] leading-none font-semibold tracking-[-0.04em]">
					Orange
				</p>
				<p className="mt-1 text-[11px] font-medium">
					2 h max · helmets & shoulder pads
				</p>
			</div>
			<div className="mx-3 mt-3 grid place-items-center rounded-[22px] bg-[#FBFAF9] py-4">
				<p className="text-[11px] text-[#6f6c69]">Next break in</p>
				<p className="font-display text-[40px] leading-none font-semibold tracking-[-0.04em] tabular-nums">
					<RollingNumber value="08:42" />
				</p>
				<div className="mt-3 flex gap-1.5">
					<span className="grid size-8 place-items-center rounded-full bg-[#171717] text-white">
						<Pause className="size-3.5" />
					</span>
					<span className="rounded-full bg-[#F6F4EF] px-3 py-1.5 text-[11px] font-medium">
						4 × 4 min / hour
					</span>
				</div>
			</div>
			<ul className="mx-3 mt-3 grid gap-1.5 text-[11px]">
				<li className="flex items-center gap-2">
					<Check className="size-3.5 text-green-700" /> Cooling tub ready
				</li>
				<li className="flex items-center gap-2">
					<Timer className="size-3.5 text-[#6f6c69]" /> Re-check at 4:30 PM
				</li>
			</ul>
		</div>
	);
}

/** Automatic log for the athletic director. */
export function ScreenRecord() {
	const rows: [string, string, Zone | null][] = [
		["3:45 PM", "Reading 86.1°F", "yellow"],
		["4:00 PM", "Practice started", null],
		["4:15 PM", "Break · 4 min", null],
		["4:30 PM", "Reading 88.4°F", "orange"],
		["4:30 PM", "Rules tightened", null],
		["4:41 PM", "Cooling tub checked", null],
	];
	return (
		<div className="h-[420px]">
			<ScreenTitle>Practice log</ScreenTitle>
			<p className="px-4 text-[11px] text-[#6f6c69]">
				Tue, Aug 18 · Varsity football
			</p>
			<ul className="mt-3 grid px-4">
				{rows.map(([t, label, z], i) => (
					<li
						key={i}
						className="flex items-center justify-between gap-2 border-b border-[#EDEDED] py-2 text-[11px] last:border-0"
					>
						<span className="w-12 shrink-0 text-[#6f6c69] tabular-nums">
							{t}
						</span>
						<span className="flex-1 truncate font-medium">{label}</span>
						{z && (
							<span className="flex items-center gap-1 text-[10px] text-[#6f6c69]">
								<span className={cn("size-2 rounded-full", ZONE_BAR[z])} />
								{ZONE_STYLE[z].label}
							</span>
						)}
					</li>
				))}
			</ul>
			<div className="mx-4 mt-3 flex items-center justify-center gap-1.5 rounded-full bg-[#171717] py-2 text-[11px] font-medium text-white">
				<Printer className="size-3.5" /> Print report
			</div>
		</div>
	);
}

export function ScreenSignIn() {
	return (
		<div className="grid h-[420px] content-start px-4">
			<div className="mt-10 grid place-items-center gap-3">
				<span className="grid size-14 place-items-center rounded-[18px] bg-[#171717] text-white">
					<LogoMark className="size-7" />
				</span>
				<p className="font-display text-[22px] font-semibold tracking-[-0.03em]">
					Scorch
				</p>
				<p className="text-center text-[11px] text-[#6f6c69]">
					Heat-safe practices,
					<br />
					without the clipboard.
				</p>
			</div>
			<div className="mt-10 grid gap-2">
				{[
					"Continue with Google",
					"Continue with Microsoft",
					"Continue with Apple",
				].map((l, i) => (
					<span
						key={l}
						className={cn(
							"rounded-full py-2.5 text-center text-[12px] font-medium",
							i === 0 ? "bg-[#171717] text-white" : "bg-[#F6F4EF]",
						)}
					>
						{l}
					</span>
				))}
			</div>
		</div>
	);
}

export function ScreenTeam() {
	return (
		<div className="h-[420px]">
			<ScreenTitle>Your team</ScreenTitle>
			<div className="relative mx-4 h-28 overflow-hidden rounded-[20px] bg-[#E8F3E4]">
				<div className="absolute inset-0 bg-[linear-gradient(90deg,transparent_47%,#fff_47%,#fff_53%,transparent_53%),linear-gradient(0deg,transparent_45%,#fff8_45%,#fff8_50%,transparent_50%)]" />
				<MapPin className="absolute top-1/2 left-1/2 size-7 -translate-x-1/2 -translate-y-full fill-[#FF5310] text-white" />
			</div>
			<ul className="mx-4 mt-3 grid text-[12px]">
				{[
					["Field", "Lamar HS, Houston"],
					["UIL class", "Class 3"],
					["Activity", "Football"],
					["Usual start", "4:00 PM"],
				].map(([k, v]) => (
					<li
						key={k}
						className="flex items-center justify-between border-b border-[#EDEDED] py-2.5 last:border-0"
					>
						<span className="text-[#6f6c69]">{k}</span>
						<span className="flex items-center gap-1 font-medium">
							{v} <ChevronRight className="size-3 text-[#b4b1ad]" />
						</span>
					</li>
				))}
			</ul>
		</div>
	);
}

export function ScreenReplay() {
	return (
		<div className="h-[420px]">
			<ScreenTitle>Replay</ScreenTitle>
			<div className="mx-4 rounded-[20px] bg-[#FBFAF9] p-3 text-[12px]">
				<p className="text-[11px] text-[#6f6c69]">Real weather from</p>
				<p className="font-semibold">Aug 18, 2026 · 9:00 AM</p>
			</div>
			<p className="mx-4 mt-4 mb-1.5 text-[11px] text-[#6f6c69]">Speed</p>
			<div className="mx-4 grid grid-cols-3 rounded-full bg-[#F6F4EF] p-1 text-center text-[11px] font-medium">
				<span className="py-1.5">1×</span>
				<span className="rounded-full bg-white py-1.5 shadow-sm">60×</span>
				<span className="py-1.5">120×</span>
			</div>
			<div className="mx-4 mt-5 grid gap-1.5">
				{(["green", "yellow", "orange", "red"] as Zone[]).map((z, i) => (
					<div key={z} className="flex items-center gap-2 text-[11px]">
						<span className="w-14 text-[#6f6c69] tabular-nums">
							{9 + i * 1}:00 AM
						</span>
						<span
							className={cn("h-2 rounded-full", ZONE_BAR[z])}
							style={{ width: `${30 + i * 18}%` }}
						/>
					</div>
				))}
			</div>
			<div className="mx-4 mt-6 flex items-center justify-center gap-1.5 rounded-full bg-[#171717] py-2.5 text-[12px] font-medium text-white">
				Start replay <ArrowRight className="size-3.5" />
			</div>
		</div>
	);
}

/* ------------------------------------------------------- feature card visuals */

export function PlanBarsVisual() {
	const rows: [string, number, Zone][] = [
		["6:00 AM", 0, "green"],
		["9:00 AM", 12, "orange"],
		["4:00 PM", 33, "red"],
	];
	return (
		<div className="w-[78%] rounded-[20px] bg-white p-4 shadow-[0_1px_2px_rgb(0_0_0/0.04),0_8px_24px_-12px_rgb(0_0_0/0.12)]">
			<p className="text-[12px] text-[#6f6c69]">Red or black days</p>
			<ul className="mt-2 grid gap-2.5">
				{rows.map(([t, pct, z]) => (
					<li
						key={t}
						className="grid grid-cols-[56px_1fr_32px] items-center gap-2 text-[12px]"
					>
						<span className="font-medium text-[#121212]">{t}</span>
						<span className="h-2 rounded-full bg-[#F6F4EF]">
							<span
								className={cn("block h-2 rounded-full", ZONE_BAR[z])}
								style={{ width: `${Math.max(pct * 3, 5)}%` }}
							/>
						</span>
						<span className="text-right text-[#6f6c69] tabular-nums">
							<RollingNumber value={`${pct}%`} />
						</span>
					</li>
				))}
			</ul>
		</div>
	);
}

export function AlertVisual() {
	return (
		<div className="w-[84%] rounded-[20px] bg-white p-3.5 shadow-[0_1px_2px_rgb(0_0_0/0.04),0_10px_30px_-12px_rgb(0_0_0/0.18)]">
			<div className="flex items-start gap-3">
				<span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-[#171717] text-white">
					<LogoMark className="size-[18px]" />
				</span>
				<div className="min-w-0 flex-1">
					<div className="flex items-baseline justify-between text-[12px]">
						<span className="font-semibold text-[#121212]">Scorch</span>
						<span className="text-[#6f6c69]">now</span>
					</div>
					<p className="text-[13px] font-medium text-[#121212]">
						Practice in 15 min: Orange
					</p>
					<p className="text-[12px] leading-snug text-[#6f6c69]">
						2 h max · 4 breaks an hour · cooling tub on site
					</p>
				</div>
			</div>
		</div>
	);
}

export function TimerVisual() {
	const r = 46;
	const c = 2 * Math.PI * r;
	return (
		<div className="flex items-center gap-4 min-[380px]:gap-5">
			<svg
				viewBox="0 0 110 110"
				className="size-[96px] shrink-0 -rotate-90 min-[380px]:size-[120px]"
				aria-hidden
			>
				<circle
					cx={55}
					cy={55}
					r={r}
					stroke="#EDEAE3"
					strokeWidth={9}
					fill="none"
				/>
				<circle
					cx={55}
					cy={55}
					r={r}
					stroke="#F97316"
					strokeWidth={9}
					fill="none"
					strokeLinecap="round"
					strokeDasharray={c}
					strokeDashoffset={c * 0.3}
				/>
			</svg>
			<div>
				<p className="text-[12px] text-[#6f6c69]">Next break</p>
				<p className="font-display text-[34px] leading-none font-semibold tracking-[-0.04em] text-[#121212] tabular-nums">
					<RollingNumber value="08:42" />
				</p>
				<ZoneChip zone="orange" className="mt-2" />
			</div>
		</div>
	);
}

export function LogVisual() {
	const rows: [string, string, Zone | null][] = [
		["4:00 PM", "86.1°F", "yellow"],
		["4:15 PM", "Break · 4 min", null],
		["4:30 PM", "88.4°F", "orange"],
	];
	return (
		<ul className="grid w-[84%] gap-2">
			{rows.map(([t, l, z]) => (
				<li
					key={t + l}
					className="flex items-center gap-3 rounded-[20px] bg-white px-3.5 py-2.5 text-[13px] shadow-[0_1px_2px_rgb(0_0_0/0.04),0_6px_18px_-10px_rgb(0_0_0/0.12)]"
				>
					<span className="text-[#6f6c69] tabular-nums">{t}</span>
					<span className="flex-1 truncate font-medium text-[#121212]">
						{l}
					</span>
					{z ? (
						<ZoneChip zone={z} />
					) : (
						<Check className="size-4 text-green-700" aria-hidden />
					)}
				</li>
			))}
		</ul>
	);
}

export function ReplayVisual() {
	return (
		<div className="grid w-[80%] gap-3">
			<div className="rounded-[20px] bg-white p-3.5 shadow-[0_1px_2px_rgb(0_0_0/0.04),0_8px_24px_-12px_rgb(0_0_0/0.12)]">
				<p className="text-[12px] text-[#6f6c69]">Replaying</p>
				<p className="text-[15px] font-semibold text-[#121212]">
					Houston · Aug 18, 2026
				</p>
			</div>
			<div className="grid grid-cols-3 rounded-full bg-white p-1 text-center text-[13px] font-medium text-[#121212] shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
				<span className="py-1.5 text-[#6f6c69]">1×</span>
				<span className="rounded-full bg-[#171717] py-1.5 text-white">60×</span>
				<span className="py-1.5 text-[#6f6c69]">120×</span>
			</div>
		</div>
	);
}

export function ValidationVisual() {
	// Two close lines: Scorch estimate (+1°F margin) vs the UNC/SERCC tool.
	const unc = [78, 80, 83, 85.5, 87, 88.2, 88.9, 88.4, 86.9, 84.5];
	const ours = [77.2, 79.4, 82.1, 84.8, 86.1, 87.2, 88.1, 87.6, 86.2, 83.8];
	const pts = (a: number[]) =>
		a.map((v, i) => `${(i / (a.length - 1)) * 260},${(92 - v) * 7}`).join(" ");
	return (
		<div className="w-[86%] rounded-[20px] bg-white p-4 shadow-[0_1px_2px_rgb(0_0_0/0.04),0_8px_24px_-12px_rgb(0_0_0/0.12)]">
			<div className="flex gap-3 text-[11px] text-[#6f6c69]">
				<span className="flex items-center gap-1">
					<span className="h-0.5 w-3 rounded bg-[#171717]" /> UNC / SERCC
				</span>
				<span className="flex items-center gap-1">
					<span className="h-0.5 w-3 rounded bg-[#4DAFFF]" /> Scorch
				</span>
			</div>
			<svg viewBox="0 0 260 110" className="mt-2 w-full" aria-hidden>
				<polyline
					points={pts(unc)}
					fill="none"
					stroke="#171717"
					strokeWidth={2.5}
					strokeLinejoin="round"
				/>
				<polyline
					points={pts(ours)}
					fill="none"
					stroke="#4DAFFF"
					strokeWidth={2.5}
					strokeLinejoin="round"
					strokeDasharray="5 4"
				/>
			</svg>
		</div>
	);
}

/* ---------------------------------------------------------- detail visuals */

function Toast({
	icon,
	kicker,
	title,
	right,
	className,
}: {
	icon: React.ReactNode;
	kicker: React.ReactNode;
	title: React.ReactNode;
	right?: React.ReactNode;
	className?: string;
}) {
	return (
		<div
			className={cn(
				"flex w-[78%] items-center gap-3 rounded-[20px] bg-white px-3.5 py-3 shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_8px_24px_-12px_rgb(0_0_0/0.16)]",
				className,
			)}
		>
			{icon}
			<div className="min-w-0 flex-1">
				<p className="text-[12px] text-[#6f6c69]">{kicker}</p>
				<p className="truncate text-[15px] font-medium text-[#121212]">
					{title}
				</p>
			</div>
			{right}
		</div>
	);
}

function ZoneDot({ zone }: { zone: Zone }) {
	const { Icon, className } = ZONE_STYLE[zone];
	return (
		<span
			className={cn(
				"grid size-10 shrink-0 place-items-center rounded-full",
				className,
			)}
		>
			<Icon className="size-5" aria-hidden />
		</span>
	);
}

export function EscalationVisual() {
	return (
		<div className="grid w-full justify-items-center gap-3">
			<Toast
				className="w-[70%] opacity-70"
				icon={<ZoneDot zone="yellow" />}
				kicker="4:00 PM reading"
				title="Yellow · 86.1°F"
				right={<span className="text-[12px] text-[#6f6c69]">3 × 4 min</span>}
			/>
			<Toast
				icon={<ZoneDot zone="orange" />}
				kicker={
					<span className="text-[#0f6fd6]">Zone changed · rules tightened</span>
				}
				title="Orange · 88.4°F"
				right={
					<span className="text-[13px] font-medium text-orange-700">
						2 h max
					</span>
				}
			/>
		</div>
	);
}

export function CoolingVisual() {
	return (
		<div className="flex items-center gap-2.5 rounded-full bg-[#E6F3FF] px-5 py-3 text-[19px] font-medium tracking-[-0.02em] text-[#0f6fd6] dark:bg-[#0f6fd6]/15">
			<Snowflake className="size-5" aria-hidden />
			Cooling tub ready
			<Check className="size-5" aria-hidden />
		</div>
	);
}

export function OfflineVisual() {
	return (
		<div className="grid justify-items-center gap-3">
			<div className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-[13px] font-medium text-[#6f6c69] shadow-[0_0_0_1px_rgb(0_0_0/0.04)]">
				<WifiOff className="size-4" aria-hidden /> No signal on the field
			</div>
			<div className="flex items-center gap-3 rounded-[20px] bg-[#171717] px-5 py-3 text-white">
				<Timer className="size-5 text-orange-400" aria-hidden />
				<span className="font-display text-[26px] font-semibold tracking-[-0.03em] tabular-nums">
					12:05
				</span>
				<span className="text-[12px] text-white/60">timer still running</span>
			</div>
		</div>
	);
}

export function PrintVisual() {
	return (
		<div className="relative w-[62%] rotate-[-3deg] rounded-md bg-white p-4 shadow-[0_0_0_1px_rgb(0_0_0/0.05),0_16px_32px_-16px_rgb(0_0_0/0.25)]">
			<div className="flex items-center gap-2 text-[12px] font-semibold text-[#121212]">
				<FileText className="size-4" aria-hidden /> Practice report
			</div>
			<p className="mt-1 text-[10px] text-[#6f6c69]">
				Aug 18 · Varsity football · Class 3
			</p>
			<div className="mt-3 grid gap-1.5">
				{[90, 72, 84, 60, 78].map((w, i) => (
					<span
						key={i}
						className="h-1.5 rounded bg-[#EDEAE3]"
						style={{ width: `${w}%` }}
					/>
				))}
			</div>
			<div className="mt-3 flex items-center gap-1 text-[10px] text-green-700">
				<Droplets className="size-3" aria-hidden /> 6 readings · 9 breaks · 2
				cooling checks
			</div>
		</div>
	);
}
