"use client";

import type { HeatHour, WeatherSource } from "@scorch/api/conditions";
import {
	eventsBetween,
	type PracticeEventInput,
	type PracticeState,
	practiceState,
} from "@scorch/api/practice";
import { SAFETY_MARGIN_F } from "@scorch/api/uil";
import { Button } from "@scorch/ui/components/button";
import { Checkbox } from "@scorch/ui/components/checkbox";
import { cn } from "@scorch/ui/lib/utils";
import { Ban, Pause, Play } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import {
	EVENT_LABEL,
	formatDateTime,
	formatDuration,
	formatTime,
} from "@/utils/format";
import { client } from "@/utils/orpc";

import { ZONE_STYLE, ZoneChip } from "./zone";

const MIN = 60_000;
/** Replays stop on their own after this long; no UIL zone allows more than 2 h anyway. */
const REPLAY_MAX_MS = 3 * 60 * MIN;

export interface RunConfig {
	practiceId: string;
	mode: "live" | "replay";
	startedAt: number;
	speed: number;
	source: WeatherSource;
	hours: HeatHour[];
	/** Set when restoring after a reload: practice-clock time to resume from. */
	resumeAt?: number;
}

const ACTIVE_RUN_KEY = "scorch.activeRun";

/** Saves the running practice so a reload or a dead phone battery doesn't lose the screen. */
export function saveActiveRun(config: RunConfig) {
	localStorage.setItem(ACTIVE_RUN_KEY, JSON.stringify(config));
}

export function loadActiveRun(): RunConfig | null {
	try {
		const raw = localStorage.getItem(ACTIVE_RUN_KEY);
		if (!raw) return null;
		const c = JSON.parse(raw) as RunConfig;
		return {
			...c,
			hours: c.hours.map((h) => ({ ...h, time: new Date(h.time) })),
		};
	} catch {
		return null;
	}
}

export const clearActiveRun = () => localStorage.removeItem(ACTIVE_RUN_KEY);

interface Team {
	name: string;
	activity: string;
	timezone: string;
}

type LogEntry = Omit<PracticeEventInput, "type"> & {
	type: PracticeEventInput["type"] | "cooling_zone_check";
	key: string;
};

/** Practice clock: real time when live; sped-up time from 15 min before start when replaying. */
function usePracticeClock(config: RunConfig) {
	const live = config.mode === "live";
	const origin = useRef({
		sim: config.resumeAt ?? config.startedAt - 15 * MIN,
		real: Date.now(),
	});
	// a restored replay waits for the coach to press play
	const [paused, setPaused] = useState(!live && config.resumeAt !== undefined);
	const [now, setNow] = useState(live ? Date.now() : origin.current.sim);

	// biome-ignore lint/correctness/useExhaustiveDependencies: restart the interval only when pausing or resuming
	useEffect(() => {
		if (paused) return;
		origin.current = { sim: now, real: Date.now() };
		const id = setInterval(() => {
			const o = origin.current;
			const next = live
				? Date.now()
				: o.sim + (Date.now() - o.real) * config.speed;
			setNow(Math.min(next, live ? next : config.startedAt + REPLAY_MAX_MS));
		}, 250);
		return () => clearInterval(id);
	}, [paused]);

	return { now, paused, setPaused, live };
}

type LogEvent = Parameters<typeof client.practice.log>[0]["events"][number];

/**
 * The practice log is a compliance record, so entries are never dropped: they queue, save in
 * batches, and retry every 2 s until the API accepts them.
 */
function useLogQueue(practiceId: string) {
	const queue = useRef<LogEvent[]>([]);
	const inflight = useRef<Promise<boolean> | null>(null);
	const [unsaved, setUnsaved] = useState(0);

	const flush = useCallback((): Promise<boolean> => {
		if (inflight.current) return inflight.current;
		if (queue.current.length === 0) return Promise.resolve(true);
		const batch = queue.current.slice(0, 50);
		inflight.current = client.practice
			.log({ practiceId, events: batch })
			.then(() => {
				queue.current.splice(0, batch.length);
				return true;
			})
			.catch(() => false)
			.finally(() => {
				inflight.current = null;
				setUnsaved(queue.current.length);
			});
		return inflight.current;
	}, [practiceId]);

	const enqueue = useCallback(
		(events: LogEvent[]) => {
			queue.current.push(...events);
			setUnsaved(queue.current.length);
			void flush();
		},
		[flush],
	);

	useEffect(() => {
		const id = setInterval(() => queue.current.length && void flush(), 2000);
		return () => clearInterval(id);
	}, [flush]);

	/** Saves everything still queued; false if the API is still unreachable. */
	const flushAll = useCallback(async () => {
		for (let attempt = 0; attempt < 10 && queue.current.length > 0; attempt++) {
			if (inflight.current) await inflight.current;
			if (!(await flush())) return false;
		}
		return queue.current.length === 0;
	}, [flush]);

	return { enqueue, flushAll, unsaved };
}

export function PracticeRun({
	config,
	team,
}: {
	config: RunConfig;
	team: Team;
}) {
	const router = useRouter();
	const { now, paused, setPaused, live } = usePracticeClock(config);
	const activity = team.activity as "football" | "other" | "band";
	const state = useMemo(
		() => practiceState(config.hours, activity, config.startedAt, now),
		[config, activity, now],
	);

	const [log, setLog] = useState<LogEntry[]>([]);
	const [coolingConfirmed, setCoolingConfirmed] = useState(false);
	const [ending, setEnding] = useState(false);
	// on resume, start from the state already logged so nothing is logged twice
	const prev = useRef<PracticeState | null>(
		config.resumeAt === undefined
			? null
			: practiceState(
					config.hours,
					activity,
					config.startedAt,
					config.resumeAt,
				),
	);

	// Remember where the clock is, at most every 5 s.
	const savedAt = useRef(0);
	useEffect(() => {
		if (Date.now() - savedAt.current < 5000) return;
		savedAt.current = Date.now();
		saveActiveRun({ ...config, resumeAt: now });
	}, [config, now]);
	const { enqueue, flushAll, unsaved } = useLogQueue(config.practiceId);

	// Log every reading, zone change and break as the clock moves.
	useEffect(() => {
		const events = eventsBetween(prev.current, state, now);
		prev.current = state;
		if (events.length === 0) return;
		setLog((l) => [
			...events
				.map((e, i) => ({ ...e, key: `${e.type}-${e.at}-${i}` }))
				.reverse(),
			...l,
		]);
		enqueue(
			events.map((e) => ({
				...e,
				at: new Date(e.at),
				source: e.type === "reading" ? config.source : undefined,
			})),
		);
	}, [state, now, config, enqueue]);

	// Replays pause when UIL says stop (so the alert is seen) and at the end instead of running forever.
	const mustStop = state.mustStop;
	useEffect(() => {
		if (!live && mustStop) setPaused(true);
	}, [live, mustStop, setPaused]);
	useEffect(() => {
		if (!live && now >= config.startedAt + REPLAY_MAX_MS) setPaused(true);
	}, [live, now, config.startedAt, setPaused]);

	async function confirmCooling() {
		setCoolingConfirmed(true);
		enqueue([
			{
				type: "cooling_zone_check",
				at: new Date(now),
				detail: { ready: true },
			},
		]);
		setLog((l) => [
			{ type: "cooling_zone_check", at: now, key: `cool-${now}` },
			...l,
		]);
	}

	async function end() {
		setEnding(true);
		setPaused(true);
		if (!(await flushAll())) {
			toast.error(
				"Some log entries aren't saved yet. Check your connection, then end practice again.",
			);
			setEnding(false);
			return;
		}
		try {
			await client.practice.end({
				practiceId: config.practiceId,
				at: new Date(Math.max(now, config.startedAt)),
			});
			clearActiveRun();
			router.push(`/practices/${config.practiceId}`);
		} catch (e) {
			toast.error((e as Error).message);
			setEnding(false);
		}
	}

	const before = now < config.startedAt;
	const zone = state.zone;
	const style = zone ? ZONE_STYLE[zone] : null;
	const resting = state.breakPhase?.phase === "rest";

	return (
		<main className="mx-auto grid w-full max-w-[67rem] gap-4 px-5 pt-2 pb-10 min-[721px]:px-6">
			<header className="flex items-center justify-between gap-3">
				<div className="grid gap-1">
					<span
						className={cn(
							"justify-self-start rounded-full px-2.5 py-1 font-mono text-[11px] font-semibold tracking-[0.06em]",
							live ? "bg-red-600 text-white" : "bg-sun text-sun-ink",
						)}
					>
						{live ? "LIVE" : `REPLAY ${config.speed}×`}
					</span>
					<span className="text-muted-foreground text-sm">
						{formatDateTime(now, team.timezone)}
					</span>
				</div>
				{!live && (
					<Button
						size="icon-lg"
						variant="outline"
						onClick={() => setPaused((p) => !p)}
						aria-label={paused ? "Resume replay" : "Pause replay"}
					>
						{paused ? <Play /> : <Pause />}
					</Button>
				)}
			</header>

			{/* Zone */}
			{zone && style && state.reading ? (
				<section
					aria-label="Current heat zone"
					className={cn(
						"grid gap-4 rounded-[20px] p-5 shadow-[0_12px_32px_-18px_rgb(20_17_11/0.5)] sm:p-6",
						style.className,
					)}
				>
					{/* Only the zone and reading are announced; the countdown below is not. */}
					<div
						aria-live="polite"
						aria-atomic="true"
						className="flex items-start justify-between gap-3"
					>
						<p className="flex items-center gap-2.5 font-serif text-[40px] leading-none font-semibold tracking-[-0.03em] sm:text-5xl">
							<style.Icon aria-hidden className="size-9 shrink-0 sm:size-10" />
							{style.label} zone
						</p>
						<p className="grid shrink-0 justify-items-end gap-1 text-right">
							<span className="font-mono text-[32px] leading-none font-semibold tabular-nums sm:text-4xl">
								{state.reading.wbgtF.toFixed(1)}°
							</span>
							<span className="text-[11px] font-medium tracking-[0.04em] uppercase opacity-90">
								WBGT °F, estimate
							</span>
						</p>
					</div>
					<div className="grid gap-0.5 border-t border-current/20 pt-3 text-sm">
						<p>
							Zone set at {state.reading.zoneWbgtF.toFixed(1)}°F with a +
							{SAFETY_MARGIN_F}°F safety margin
						</p>
						<p className="opacity-90">
							Reading for {formatTime(state.readingAt, team.timezone)} · next
							check in {formatDuration(state.nextReadingAt - now)}
						</p>
					</div>
				</section>
			) : (
				<section className="bg-card rounded-[20px] border-2 border-dashed p-5 text-base">
					No weather data for this time. Check conditions on site before
					practicing.
				</section>
			)}

			{state.mustStop && (
				<section
					role="alert"
					className="flex items-start gap-3 rounded-[20px] border-2 border-red-600 bg-red-50 p-4 text-red-950 dark:bg-red-950/40 dark:text-red-50"
				>
					<Ban aria-hidden className="mt-0.5 size-7 shrink-0 text-red-600" />
					<div className="grid gap-1">
						<p className="text-lg leading-tight font-semibold">
							{zone === "black"
								? "No outdoor practice"
								: "Practice time limit reached"}
						</p>
						<p className="text-[15px]">
							{zone === "black"
								? "WBGT is in the black zone. Move indoors or delay until it is cooler."
								: `UIL limits practice to ${state.maxPracticeMinutes} min at the hottest zone reached today. End practice now.`}
						</p>
					</div>
				</section>
			)}

			{/* Timer */}
			<section className="grid grid-cols-2 gap-3" aria-label="Timers">
				<div
					className={cn(
						"grid content-center justify-items-center gap-1.5 rounded-[20px] border-2 p-4 text-center",
						resting
							? "border-sky-600 bg-sky-50 text-sky-950 dark:bg-sky-950/40 dark:text-sky-50"
							: "bg-beige border-transparent",
					)}
				>
					<span
						className={cn(
							"text-xs font-semibold whitespace-nowrap sm:text-sm",
							resting
								? "text-sky-800 dark:text-sky-200"
								: "text-muted-foreground",
						)}
						role="status"
						aria-live="assertive"
					>
						{before
							? "Practice starts in"
							: state.breakPhase
								? state.breakPhase.phase === "rest"
									? "REST: water + shade"
									: "WORK · next break in"
								: "Stopped"}
					</span>
					<span className="font-mono text-4xl leading-none font-semibold tabular-nums sm:text-5xl">
						{before
							? formatDuration(config.startedAt - now)
							: state.breakPhase
								? formatDuration(state.breakPhase.remainingMs)
								: "--:--"}
					</span>
					{state.rules?.breaks && (
						<span
							className={cn(
								"text-xs",
								resting
									? "text-sky-900 dark:text-sky-100"
									: "text-muted-foreground",
							)}
						>
							{state.rules.breaks.perHour} breaks/h ×{" "}
							{state.rules.breaks.minutesEach} min
						</span>
					)}
				</div>
				<div className="bg-beige grid content-center justify-items-center gap-1.5 rounded-[20px] p-4 text-center">
					<span className="text-muted-foreground text-xs font-semibold sm:text-sm">
						Elapsed
					</span>
					<span className="font-mono text-4xl leading-none font-semibold tabular-nums sm:text-5xl">
						{formatDuration(state.elapsedMs)}
					</span>
					<span className="text-muted-foreground text-xs">
						{state.maxPracticeMinutes === null
							? "No UIL time limit"
							: `Limit ${formatDuration(state.maxPracticeMinutes * MIN)}`}
					</span>
				</div>
			</section>

			{state.rules?.coolingZoneRequired && (
				<div
					className={cn(
						"bg-card flex items-start gap-3 rounded-[20px] border-2 transition-colors",
						coolingConfirmed
							? "border-green-700/40"
							: "border-orange-500 dark:border-orange-400",
					)}
				>
					<Checkbox
						id="cooling-ready"
						checked={coolingConfirmed}
						disabled={coolingConfirmed}
						onCheckedChange={(c) => c && confirmCooling()}
						className="mt-4 ml-4 size-6"
					/>
					{/* The label fills the card, so the whole card is the tap target. */}
					<label
						htmlFor="cooling-ready"
						className={cn(
							"flex-1 py-4 pr-4 text-[15px] leading-snug",
							!coolingConfirmed && "cursor-pointer",
						)}
					>
						<b>Cooling zone ready</b>: a cold-water immersion tub or tarp is set
						up on site (required by UIL in this zone).
					</label>
				</div>
			)}

			{state.rules && (
				<section className="bg-beige grid gap-2 rounded-[20px] p-5">
					<h2 className="font-serif text-xl font-medium tracking-[-0.02em]">
						Rules right now
					</h2>
					<ul className="marker:text-muted-foreground list-disc space-y-1.5 pl-5 text-[15px] leading-snug">
						{state.rules.rules.map((r) => (
							<li key={r}>{r}</li>
						))}
						<li>Unlimited access to water at all times.</li>
					</ul>
				</section>
			)}

			<Button
				size="lg"
				variant={state.mustStop ? "default" : "outline"}
				className="w-full"
				onClick={end}
				disabled={ending}
			>
				{ending ? "Saving log..." : "End practice"}
			</Button>

			<section className="grid gap-2">
				<h2 className="flex items-baseline gap-2 font-serif text-xl font-medium tracking-[-0.02em]">
					Log{" "}
					<span
						className={cn(
							"font-sans text-xs font-normal tracking-normal",
							unsaved > 0
								? "text-orange-700 dark:text-orange-300"
								: "text-muted-foreground",
						)}
						role="status"
					>
						{unsaved > 0 ? `${unsaved} not saved yet, retrying...` : "(saved)"}
					</span>
				</h2>
				{log.length === 0 ? (
					<p className="text-muted-foreground rounded-[20px] border border-dashed p-4 text-sm">
						Readings, zone changes and breaks are logged here automatically as
						practice runs.
					</p>
				) : (
					<ol className="bg-beige divide-background divide-y-2 overflow-hidden rounded-[20px] text-sm">
						{log.map((e) => (
							<li
								key={e.key}
								className="flex min-h-11 items-center justify-between gap-2 px-4 py-2"
							>
								<span>
									<span className="text-muted-foreground font-mono text-xs tabular-nums">
										{formatTime(e.at, team.timezone)}
									</span>{" "}
									· {EVENT_LABEL[e.type]}
									{e.wbgtF !== undefined && ` · ${e.wbgtF.toFixed(1)}°F`}
								</span>
								{e.zone && <ZoneChip zone={e.zone} />}
							</li>
						))}
					</ol>
				)}
			</section>
		</main>
	);
}
