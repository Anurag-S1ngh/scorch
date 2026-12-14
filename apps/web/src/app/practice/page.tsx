"use client";

import { zonedTimeToUtc } from "@scorch/api/time";
import { Button, buttonVariants } from "@scorch/ui/components/button";
import { Input } from "@scorch/ui/components/input";
import { Label } from "@scorch/ui/components/label";
import { cn } from "@scorch/ui/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@workos-inc/authkit-nextjs/components";
import { ChevronRight, History, MapPin, Pencil, Radio } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AlertsCard } from "@/components/alerts-card";
import Loader from "@/components/loader";
import { PageHeader, selectClass } from "@/components/page-header";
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

	if (loading || (user && team.isLoading))
		return <Loader label="Loading your team" />;
	if (!user) return <SignInPrompt what="run a practice" />;
	if (!team.data)
		return (
			<main className="mx-auto grid w-full max-w-md justify-items-center gap-4 px-4 py-16 text-center">
				<span
					aria-hidden
					className="bg-sun text-sun-ink grid size-14 place-items-center rounded-full"
				>
					<MapPin className="size-6" />
				</span>
				<p className="font-serif text-2xl leading-snug tracking-[-0.02em] text-balance">
					First, tell Scorch where your team practices.
				</p>
				<Link
					href="/team"
					className={cn(buttonVariants({ size: "lg" }), "min-w-56")}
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

	const option =
		"bg-beige hover:bg-beige-hover has-checked:bg-background has-checked:border-foreground has-focus-visible:ring-ring flex cursor-pointer items-start gap-3 rounded-[20px] border-2 border-transparent p-4 transition-colors has-focus-visible:ring-2";

	return (
		<main>
			<PageHeader
				eyebrow="Practice"
				title="Start practice"
				actions={
					<Link
						href="/team"
						className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
					>
						<Pencil aria-hidden />
						Edit team
					</Link>
				}
			>
				<p>
					{team.name} · UIL Class {team.uilClass}
				</p>
			</PageHeader>
			<div className="mx-auto grid w-full max-w-[67rem] gap-6 px-5 pb-12 min-[721px]:px-6">
				<fieldset className="grid gap-2 sm:grid-cols-2">
					<legend className="mb-2 text-sm font-medium">Mode</legend>
					<label className={option}>
						<input
							type="radio"
							name="mode"
							checked={mode === "live"}
							onChange={() => setMode("live")}
							className="accent-foreground mt-1 size-4 shrink-0"
						/>
						<span className="grid gap-1 text-sm">
							<b className="flex items-center gap-1.5 text-base">
								<Radio aria-hidden className="size-4" />
								Live
							</b>
							<span className="text-muted-foreground">
								Practice starting now, using the NWS forecast for your field.
							</span>
						</span>
					</label>
					<label className={option}>
						<input
							type="radio"
							name="mode"
							checked={mode === "replay"}
							onChange={() => setMode("replay")}
							className="accent-foreground mt-1 size-4 shrink-0"
						/>
						<span className="grid gap-1 text-sm">
							<b className="flex items-center gap-1.5 text-base">
								<History aria-hidden className="size-4" />
								Replay
							</b>
							<span className="text-muted-foreground">
								Run a practice on a past day with that day&apos;s real weather,
								sped up.
							</span>
						</span>
					</label>
				</fieldset>

				{mode === "replay" && (
					<div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
						<div className="grid gap-2">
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
						<div className="grid gap-2">
							<Label htmlFor="time">Start time</Label>
							<Input
								id="time"
								type="time"
								value={time}
								onChange={(e) => setTime(e.target.value)}
							/>
						</div>
						<div className="col-span-2 grid gap-2 sm:col-span-1">
							<Label htmlFor="speed">Speed</Label>
							<select
								id="speed"
								className={selectClass}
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

				<Button
					size="lg"
					className="w-full"
					onClick={start}
					disabled={starting}
				>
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

				<section className="grid gap-3">
					<h2 className="font-serif text-xl font-medium tracking-[-0.02em]">
						Past practices
					</h2>
					{past.isLoading ? (
						<p className="text-muted-foreground text-sm">Loading your logs…</p>
					) : past.data?.length ? (
						<ul className="bg-beige divide-background divide-y-2 overflow-hidden rounded-[20px] text-sm">
							{past.data.map((p) => (
								<li key={p.id}>
									<Link
										href={`/practices/${p.id}`}
										className="hover:bg-muted/60 flex min-h-12 items-center justify-between gap-3 px-4 py-2.5 transition-colors"
									>
										<span>
											{formatDateTime(new Date(p.startedAt), team.timezone)}
										</span>
										<span className="text-muted-foreground flex shrink-0 items-center gap-1.5">
											<span
												className={cn(
													"rounded-full px-2 py-0.5 text-xs font-medium",
													p.mode === "replay"
														? "bg-sun/40 text-sun-ink dark:bg-sun/20 dark:text-sun-light"
														: "bg-red-600 text-white",
												)}
											>
												{p.mode === "replay" ? "Replay" : "Live"}
											</span>
											{!p.endedAt && (
												<span className="rounded-full border border-orange-600/50 px-2 py-0.5 text-xs font-medium text-orange-800 dark:text-orange-300">
													not ended
												</span>
											)}
											<ChevronRight aria-hidden className="size-4" />
										</span>
									</Link>
								</li>
							))}
						</ul>
					) : (
						<p className="text-muted-foreground rounded-[16px] border border-dashed p-4 text-sm">
							No practices yet. Your logs will show up here.
						</p>
					)}
				</section>
			</div>
		</main>
	);
}
