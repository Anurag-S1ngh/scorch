"use client";

import { ZONES, type Zone } from "@scorch/api/uil";
import { Button, buttonVariants } from "@scorch/ui/components/button";
import { cn } from "@scorch/ui/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@workos-inc/authkit-nextjs/components";
import { ArrowLeft, Printer } from "lucide-react";
import Link from "next/link";
import { use } from "react";

import Loader from "@/components/loader";
import { PageHeader } from "@/components/page-header";
import { SignInPrompt } from "@/components/sign-in-prompt";
import { ZoneChip } from "@/components/zone";
import {
	EVENT_LABEL,
	formatDateTime,
	formatDuration,
	formatTime,
} from "@/utils/format";
import { orpc } from "@/utils/orpc";

export default function PracticeReportPage({
	params,
}: {
	params: Promise<{ id: string }>;
}) {
	const { id } = use(params);
	const { user, loading } = useAuth();
	const report = useQuery({
		...orpc.practice.get.queryOptions({ input: { practiceId: id } }),
		enabled: Boolean(user),
	});

	if (loading) return <Loader />;
	if (!user) return <SignInPrompt what="see this practice log" />;
	if (report.isLoading) return <Loader label="Loading log" />;
	if (!report.data)
		return (
			<main className="mx-auto grid w-full max-w-md justify-items-center gap-4 px-4 py-16 text-center">
				<p className="font-serif text-2xl tracking-[-0.02em]">
					Practice not found.
				</p>
				<Link
					href="/practice"
					className={cn(buttonVariants({ variant: "outline" }))}
				>
					<ArrowLeft aria-hidden />
					Back to practice
				</Link>
			</main>
		);

	const { practice, team, events } = report.data;
	const tz = team.timezone;
	const readings = events.filter((e) => e.type === "reading");
	const hottest = readings.reduce<Zone | null>((max, e) => {
		const z = e.zone as Zone | null;
		return z && (!max || ZONES.indexOf(z) > ZONES.indexOf(max)) ? z : max;
	}, null);
	const breaks = events.filter((e) => e.type === "break_start").length;
	const coolingChecks = events.filter(
		(e) => e.type === "cooling_zone_check",
	).length;
	const duration = practice.endedAt
		? new Date(practice.endedAt).getTime() -
			new Date(practice.startedAt).getTime()
		: null;

	return (
		<main>
			<PageHeader
				eyebrow="Compliance record"
				title="WBGT practice log"
				width="max-w-[67rem] print:max-w-none"
				actions={
					<>
						<Link
							href="/practice"
							className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
						>
							<ArrowLeft aria-hidden />
							Back
						</Link>
						<Button size="sm" onClick={() => window.print()}>
							<Printer aria-hidden />
							Print
						</Button>
					</>
				}
			>
				<p>
					{team.name} · UIL Class {team.uilClass} ·{" "}
					{formatDateTime(new Date(practice.startedAt), tz)}
					{practice.mode === "replay" && " · REPLAY of past weather"}
				</p>
			</PageHeader>
			<div className="mx-auto grid w-full max-w-[67rem] gap-5 px-5 pb-12 min-[721px]:px-6 print:max-w-none print:px-0">
				<dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
					<div className="bg-beige rounded-[20px] p-4 print:ring-1 print:ring-black/20">
						<dt className="text-muted-foreground text-xs font-medium">
							Hottest zone
						</dt>
						<dd className="mt-1.5">
							{hottest ? <ZoneChip zone={hottest} /> : "n/a"}
						</dd>
					</div>
					<div className="bg-beige rounded-[20px] p-4 print:ring-1 print:ring-black/20">
						<dt className="text-muted-foreground text-xs font-medium">
							Duration
						</dt>
						<dd className="mt-1.5 font-serif text-2xl leading-none font-medium tabular-nums">
							{duration === null ? "Not ended" : formatDuration(duration)}
						</dd>
					</div>
					<div className="bg-beige rounded-[20px] p-4 print:ring-1 print:ring-black/20">
						<dt className="text-muted-foreground text-xs font-medium">
							WBGT readings
						</dt>
						<dd className="mt-1.5 font-serif text-2xl leading-none font-medium tabular-nums">
							{readings.length}
						</dd>
					</div>
					<div className="bg-beige rounded-[20px] p-4 print:ring-1 print:ring-black/20">
						<dt className="text-muted-foreground text-xs font-medium">
							Rest breaks / cooling checks
						</dt>
						<dd className="mt-1.5 font-serif text-2xl leading-none font-medium tabular-nums">
							{breaks} / {coolingChecks}
						</dd>
					</div>
				</dl>

				<div className="bg-beige overflow-x-auto rounded-[20px] print:overflow-visible print:ring-1 print:ring-black/20">
					<table className="w-full text-sm">
						<thead className="bg-muted text-muted-foreground text-left font-mono text-[11px] tracking-[0.06em] uppercase">
							<tr>
								<th className="px-4 py-2.5 font-medium whitespace-nowrap">
									Time
								</th>
								<th className="px-4 py-2.5 font-medium whitespace-nowrap">
									Event
								</th>
								<th className="px-4 py-2.5 font-medium whitespace-nowrap">
									WBGT (°F, est.)
								</th>
								<th className="px-4 py-2.5 font-medium whitespace-nowrap">
									Zone
								</th>
							</tr>
						</thead>
						<tbody className="divide-y">
							{events.map((e) => (
								<tr key={e.id}>
									<td className="px-4 py-2 tabular-nums">
										{formatTime(new Date(e.at), tz)}
									</td>
									<td className="px-4 py-2">{EVENT_LABEL[e.type] ?? e.type}</td>
									<td className="px-4 py-2 tabular-nums">
										{e.wbgtF?.toFixed(1) ?? ""}
									</td>
									<td className="px-4 py-2">
										{e.zone ? <ZoneChip zone={e.zone as Zone} /> : ""}
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>

				<p className="text-muted-foreground text-xs leading-relaxed">
					WBGT is estimated with the Liljegren et al. (2008) model from{" "}
					{readings[0]?.source === "nws-forecast"
						? "the National Weather Service forecast"
						: "Open-Meteo historical weather"}{" "}
					for the team's field. Zones follow the Texas UIL WBGT Activity
					Guidelines with a +1°F safety margin. Scorch is decision support, not
					a substitute for on-site judgment or medical care.
				</p>
			</div>
		</main>
	);
}
