"use client";

import { zonedTimeToUtc } from "@scorch/api/time";
import { Button, buttonVariants } from "@scorch/ui/components/button";
import { Input } from "@scorch/ui/components/input";
import { Label } from "@scorch/ui/components/label";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@workos-inc/authkit-nextjs/components";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AlertsCard } from "@/components/alerts-card";
import {
	HeatLoadCard,
	MoveItCard,
	PreseasonCard,
} from "@/components/planning-cards";
import {
	clearActiveRun,
	loadActiveRun,
	PracticeRun,
	type RunConfig,
} from "@/components/practice-run";
import { SignInPrompt } from "@/components/sign-in-prompt";
import { formatDateTime } from "@/utils/format";
import { client, orpc } from "@/utils/orpc";

// A real 2026 heat day: in Houston a 9 AM practice climbs yellow > orange > red (Open-Meteo archive)
const DEMO_DATE = "2026-08-18";
const DEMO_TIME = "09:00";

export default function PracticePage() {
	const { user, loading } = useAuth();
	const team = useQuery({
		...orpc.team.mine.queryOptions(),
		enabled: Boolean(user),
	});
	const [run, setRun] = useState<RunConfig | null>(null);

	// Resume a practice that was running when the page was closed or reloaded.
	useEffect(() => {
		if (!user) return;
		const saved = loadActiveRun();
		if (!saved) return;
		client.practice
			.get({ practiceId: saved.practiceId })
			.then(({ practice }) => {
				if (practice.endedAt) clearActiveRun();
				else {
					setRun(saved);
					toast.info("Resumed your practice");
				}
			})
			.catch(clearActiveRun);
	}, [user]);

	if (loading || (user && team.isLoading)) return null;
	if (!user) return <SignInPrompt what="run a practice" />;
	if (!team.data)
		return (
			<main className="container mx-auto grid max-w-md gap-3 px-4 py-16 text-center">
				<p className="text-muted-foreground text-sm">
					First, tell Scorch where your team practices.
				</p>
				<Link
					href="/team"
					className={buttonVariants({ className: "justify-self-center" })}
				>
					Set up your team
				</Link>
			</main>
		);

	if (run) return <PracticeRun config={run} team={team.data} />;
	return <StartPanel team={team.data} onStart={setRun} />;
}

type Team = NonNullable<Awaited<ReturnType<typeof client.team.mine>>>;

function StartPanel({
	team,
	onStart,
}: {
	team: Team;
	onStart: (run: RunConfig) => void;
}) {
	const [mode, setMode] = useState<"live" | "replay">("replay");
	const [date, setDate] = useState(DEMO_DATE);
	const [time, setTime] = useState(DEMO_TIME);
	const [speed, setSpeed] = useState(60);
	const [starting, setStarting] = useState(false);
	const past = useQuery(orpc.practice.list.queryOptions());

	async function start() {
		setStarting(true);
		try {
			const startedAt =
				mode === "live"
					? new Date()
					: zonedTimeToUtc(date, time, team.timezone);
			if (mode === "replay" && startedAt.getTime() > Date.now() - 86_400_000)
				throw new Error("Replay needs a past date (before yesterday).");
			const field = {
				latitude: team.latitude,
				longitude: team.longitude,
				uilClass: team.uilClass as 2 | 3,
			};
			// one hour before for the pre-practice reading, three hours after for the longest practice
			const series = await client.heat.series({
				...field,
				start: new Date(startedAt.getTime() - 3_600_000),
				end: new Date(startedAt.getTime() + 3 * 3_600_000),
			});
			if (series.hours.length === 0)
				throw new Error("No weather data for that time and place.");
			const practice = await client.practice.start({ mode, startedAt });
			onStart({
				practiceId: practice.id,
				mode,
				startedAt: startedAt.getTime(),
				speed,
				...series,
			});
		} catch (e) {
			toast.error((e as Error).message);
			setStarting(false);
		}
	}

	return (
		<main className="container mx-auto grid max-w-lg gap-6 px-4 py-6">
			<div>
				<h1 className="text-xl font-semibold">Start practice</h1>
				<p className="text-muted-foreground text-sm">
					{team.name} · UIL Class {team.uilClass} ·{" "}
					<Link className="underline" href="/team">
						edit team
					</Link>
				</p>
			</div>

			<fieldset className="grid gap-2">
				<legend className="mb-2 text-xs font-medium">Mode</legend>
				<label className="has-checked:border-primary flex items-start gap-2 border p-3 text-sm">
					<input
						type="radio"
						name="mode"
						checked={mode === "live"}
						onChange={() => setMode("live")}
						className="mt-1"
					/>
					<span>
						<b>Live</b>: practice starting now, using the NWS forecast for your
						field.
					</span>
				</label>
				<label className="has-checked:border-primary flex items-start gap-2 border p-3 text-sm">
					<input
						type="radio"
						name="mode"
						checked={mode === "replay"}
						onChange={() => setMode("replay")}
						className="mt-1"
					/>
					<span>
						<b>Replay</b>: run a practice on a past day with that day&apos;s
						real weather, sped up.
					</span>
				</label>
			</fieldset>

			{mode === "replay" && (
				<div className="grid grid-cols-3 gap-2">
					<div className="grid gap-1.5">
						<Label htmlFor="date">Date</Label>
						<Input
							id="date"
							type="date"
							value={date}
							max={new Date(Date.now() - 2 * 86_400_000)
								.toISOString()
								.slice(0, 10)}
							onChange={(e) => setDate(e.target.value)}
						/>
					</div>
					<div className="grid gap-1.5">
						<Label htmlFor="time">Start time</Label>
						<Input
							id="time"
							type="time"
							value={time}
							onChange={(e) => setTime(e.target.value)}
						/>
					</div>
					<div className="grid gap-1.5">
						<Label htmlFor="speed">Speed</Label>
						<select
							id="speed"
							className="border-input dark:bg-input/30 h-8 border bg-transparent px-2 text-xs"
							value={speed}
							onChange={(e) => setSpeed(Number(e.target.value))}
						>
							<option value={30}>30× (2 h in 4 min)</option>
							<option value={60}>60× (2 h in 2 min)</option>
							<option value={120}>120× (2 h in 1 min)</option>
						</select>
					</div>
				</div>
			)}

			<Button size="lg" className="h-11" onClick={start} disabled={starting}>
				{starting
					? "Checking the weather..."
					: mode === "live"
						? "Start practice now"
						: "Start replay"}
			</Button>

			<div className="grid gap-3">
				<PreseasonCard team={team} />
				<MoveItCard team={team} />
				<AlertsCard usualStartTime={team.usualStartTime} />
				<HeatLoadCard />
			</div>

			<section>
				<h2 className="mb-2 text-sm font-medium">Past practices</h2>
				{past.data?.length ? (
					<ul className="divide-y border text-sm">
						{past.data.map((p) => (
							<li key={p.id}>
								<Link
									href={`/practices/${p.id}`}
									className="hover:bg-muted flex justify-between px-3 py-2"
								>
									<span>
										{formatDateTime(new Date(p.startedAt), team.timezone)}
									</span>
									<span className="text-muted-foreground">
										{p.mode === "replay" ? "Replay" : "Live"}
										{p.endedAt ? "" : " · not ended"}
									</span>
								</Link>
							</li>
						))}
					</ul>
				) : (
					<p className="text-muted-foreground text-sm">
						No practices yet. Your logs will show up here.
					</p>
				)}
			</section>
		</main>
	);
}
