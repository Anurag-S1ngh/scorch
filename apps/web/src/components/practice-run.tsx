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

	return (
		<main className="container mx-auto grid max-w-lg gap-4 px-4 py-4">
			<header className="flex items-center justify-between gap-2 text-xs">
				<span
					className={cn(
						"px-1.5 py-0.5 font-semibold",
						live ? "bg-red-600 text-white" : "bg-muted",
					)}
				>
					{live ? "LIVE" : `REPLAY ${config.speed}×`}
				</span>
				<span className="text-muted-foreground">
					{formatDateTime(now, team.timezone)}
				</span>
				{!live && (
					<Button
						size="icon-lg"
						className="size-11"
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
					className={cn("grid gap-1 p-5", style.className)}
					aria-live="polite"
				>
					<div className="flex items-center gap-2 text-3xl font-bold">
						<style.Icon aria-hidden className="size-8" />
						{style.label.toUpperCase()} ZONE
					</div>
					<p className="text-sm">
						WBGT {state.reading.wbgtF.toFixed(1)}°F (estimate) · zone set at{" "}
						{state.reading.zoneWbgtF.toFixed(1)}°F with a +{SAFETY_MARGIN_F}°F
						safety margin
					</p>
					<p className="text-sm opacity-90">
						Reading for {formatTime(state.readingAt, team.timezone)} · next
						check in {formatDuration(state.nextReadingAt - now)}
					</p>
				</section>
			) : (
				<section className="border p-5 text-sm">
					No weather data for this time. Check conditions on site before
					practicing.
				</section>
			)}

			{state.mustStop && (
				<section
					role="alert"
					className="flex items-start gap-3 border-2 border-red-600 bg-red-600/10 p-4"
				>
					<Ban aria-hidden className="mt-0.5 size-6 shrink-0 text-red-600" />
					<div>
						<p className="font-semibold">
							{zone === "black"
								? "No outdoor practice"
								: "Practice time limit reached"}
						</p>
						<p className="text-sm">
							{zone === "black"
								? "WBGT is in the black zone. Move indoors or delay until it is cooler."
								: `UIL limits practice to ${state.maxPracticeMinutes} min at the hottest zone reached today. End practice now.`}
						</p>
					</div>
				</section>
			)}

			{/* Timer */}
			<section className="grid grid-cols-2 gap-3">
				<div
					className={cn(
						"grid place-items-center border p-4",
						state.breakPhase?.phase === "rest" &&
							"border-sky-500 bg-sky-500/10",
					)}
				>
					<span
						className="text-muted-foreground text-xs"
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
					<span className="font-mono text-3xl font-semibold tabular-nums">
						{before
							? formatDuration(config.startedAt - now)
							: state.breakPhase
								? formatDuration(state.breakPhase.remainingMs)
								: "--:--"}
					</span>
					{state.rules?.breaks && (
						<span className="text-muted-foreground text-xs">
							{state.rules.breaks.perHour} breaks/h ×{" "}
							{state.rules.breaks.minutesEach} min
						</span>
					)}
				</div>
				<div className="grid place-items-center border p-4">
					<span className="text-muted-foreground text-xs">Elapsed</span>
					<span className="font-mono text-3xl font-semibold tabular-nums">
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
						"flex items-start gap-2 border p-3 text-sm",
						!coolingConfirmed && "border-orange-500",
					)}
				>
					<Checkbox
						id="cooling-ready"
						checked={coolingConfirmed}
						disabled={coolingConfirmed}
						onCheckedChange={(c) => c && confirmCooling()}
						className="mt-0.5"
					/>
					<label htmlFor="cooling-ready">
						<b>Cooling zone ready</b>: a cold-water immersion tub or tarp is set
						up on site (required by UIL in this zone).
					</label>
				</div>
			)}

			{state.rules && (
				<section>
					<h2 className="mb-1 text-sm font-medium">Rules right now</h2>
					<ul className="list-disc space-y-1 pl-5 text-sm">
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
				className="h-11"
				onClick={end}
				disabled={ending}
			>
				{ending ? "Saving log..." : "End practice"}
			</Button>

			<section>
				<h2 className="mb-1 text-sm font-medium">
					Log{" "}
					<span
						className={cn(
							"text-xs font-normal",
							unsaved > 0 ? "text-orange-500" : "text-muted-foreground",
						)}
						role="status"
					>
						{unsaved > 0 ? `${unsaved} not saved yet, retrying...` : "(saved)"}
					</span>
				</h2>
				<ol className="divide-y border text-xs">
					{log.map((e) => (
						<li
							key={e.key}
							className="flex items-center justify-between gap-2 px-3 py-1.5"
						>
							<span>
								{formatTime(e.at, team.timezone)} · {EVENT_LABEL[e.type]}
								{e.wbgtF !== undefined && ` · ${e.wbgtF.toFixed(1)}°F`}
							</span>
							{e.zone && <ZoneChip zone={e.zone} />}
						</li>
					))}
				</ol>
			</section>
		</main>
	);
}
