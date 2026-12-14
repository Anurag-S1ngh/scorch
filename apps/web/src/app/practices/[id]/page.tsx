"use client";

import { ZONES, type Zone } from "@scorch/api/uil";
import { Button } from "@scorch/ui/components/button";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@workos-inc/authkit-nextjs/components";
import Link from "next/link";
import { use } from "react";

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

	if (loading) return null;
	if (!user) return <SignInPrompt what="see this practice log" />;
	if (report.isLoading)
		return (
			<main className="container mx-auto max-w-2xl px-4 py-6 text-sm">
				Loading log...
			</main>
		);
	if (!report.data)
		return (
			<main className="container mx-auto max-w-2xl px-4 py-6 text-sm">
				Practice not found.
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
		<main className="container mx-auto grid max-w-2xl gap-5 px-4 py-6 print:max-w-none print:py-0">
			<div className="flex items-start justify-between gap-4">
				<div>
					<h1 className="text-xl font-semibold">WBGT practice log</h1>
					<p className="text-muted-foreground text-sm">
						{team.name} · UIL Class {team.uilClass} ·{" "}
						{formatDateTime(new Date(practice.startedAt), tz)}
						{practice.mode === "replay" && " · REPLAY of past weather"}
					</p>
				</div>
				<div className="flex gap-2 print:hidden">
					<Link href="/practice" className="text-sm underline">
						Back
					</Link>
					<Button size="sm" onClick={() => window.print()}>
						Print
					</Button>
				</div>
			</div>

			<dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
				<div className="border p-3">
					<dt className="text-muted-foreground text-xs">Hottest zone</dt>
					<dd className="mt-1">
						{hottest ? <ZoneChip zone={hottest} /> : "n/a"}
					</dd>
				</div>
				<div className="border p-3">
					<dt className="text-muted-foreground text-xs">Duration</dt>
					<dd className="mt-1 font-medium">
						{duration === null ? "Not ended" : formatDuration(duration)}
					</dd>
				</div>
				<div className="border p-3">
					<dt className="text-muted-foreground text-xs">WBGT readings</dt>
					<dd className="mt-1 font-medium">{readings.length}</dd>
				</div>
				<div className="border p-3">
					<dt className="text-muted-foreground text-xs">
						Rest breaks / cooling checks
					</dt>
					<dd className="mt-1 font-medium">
						{breaks} / {coolingChecks}
					</dd>
				</div>
			</dl>

			<table className="w-full border text-sm">
				<thead className="bg-muted text-left text-xs">
					<tr>
						<th className="px-3 py-2 font-medium">Time</th>
						<th className="px-3 py-2 font-medium">Event</th>
						<th className="px-3 py-2 font-medium">WBGT (°F, est.)</th>
						<th className="px-3 py-2 font-medium">Zone</th>
					</tr>
				</thead>
				<tbody className="divide-y">
					{events.map((e) => (
						<tr key={e.id}>
							<td className="px-3 py-1.5 tabular-nums">
								{formatTime(new Date(e.at), tz)}
							</td>
							<td className="px-3 py-1.5">{EVENT_LABEL[e.type] ?? e.type}</td>
							<td className="px-3 py-1.5 tabular-nums">
								{e.wbgtF?.toFixed(1) ?? ""}
							</td>
							<td className="px-3 py-1.5">
								{e.zone ? <ZoneChip zone={e.zone as Zone} /> : ""}
							</td>
						</tr>
					))}
				</tbody>
			</table>

			<p className="text-muted-foreground text-xs">
				WBGT is estimated with the Liljegren et al. (2008) model from{" "}
				{readings[0]?.source === "nws-forecast"
					? "the National Weather Service forecast"
					: "Open-Meteo historical weather"}{" "}
				for the team's field. Zones follow the Texas UIL WBGT Activity
				Guidelines with a +1°F safety margin. Scorch is decision support, not a
				substitute for on-site judgment or medical care.
			</p>
		</main>
	);
}
