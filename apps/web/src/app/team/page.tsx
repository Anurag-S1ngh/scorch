"use client";

import { Button } from "@scorch/ui/components/button";
import { Input } from "@scorch/ui/components/input";
import { Label } from "@scorch/ui/components/label";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@workos-inc/authkit-nextjs/components";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { SignInPrompt } from "@/components/sign-in-prompt";
import { orpc } from "@/utils/orpc";

type Timezone = "America/Chicago" | "America/Denver";
const PLACES: {
	name: string;
	latitude: number;
	longitude: number;
	timezone: Timezone;
}[] = [
	{
		name: "Houston",
		latitude: 29.76,
		longitude: -95.37,
		timezone: "America/Chicago",
	},
	{
		name: "Dallas",
		latitude: 32.78,
		longitude: -96.8,
		timezone: "America/Chicago",
	},
	{
		name: "San Antonio",
		latitude: 29.42,
		longitude: -98.49,
		timezone: "America/Chicago",
	},
	{
		name: "Austin",
		latitude: 30.27,
		longitude: -97.74,
		timezone: "America/Chicago",
	},
	{
		name: "Brownsville",
		latitude: 25.9,
		longitude: -97.5,
		timezone: "America/Chicago",
	},
	{
		name: "Corpus Christi",
		latitude: 27.8,
		longitude: -97.4,
		timezone: "America/Chicago",
	},
	{
		name: "Lubbock",
		latitude: 33.58,
		longitude: -101.85,
		timezone: "America/Chicago",
	},
	{
		name: "El Paso",
		latitude: 31.76,
		longitude: -106.49,
		timezone: "America/Denver",
	},
];

const selectClass =
	"h-8 w-full border border-input bg-transparent px-2.5 text-xs outline-none focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring/50 dark:bg-input/30";

export default function TeamPage() {
	const { user, loading } = useAuth();
	const team = useQuery({
		...orpc.team.mine.queryOptions(),
		enabled: Boolean(user),
	});
	const router = useRouter();
	const queryClient = useQueryClient();
	const [form, setForm] = useState({
		name: "",
		latitude: "",
		longitude: "",
		uilClass: "3",
		activity: "football",
		usualStartTime: "16:00",
		timezone: "America/Chicago" as Timezone,
	});

	useEffect(() => {
		const t = team.data;
		if (t)
			setForm({
				name: t.name,
				latitude: String(t.latitude),
				longitude: String(t.longitude),
				uilClass: String(t.uilClass),
				activity: t.activity,
				usualStartTime: t.usualStartTime,
				timezone: t.timezone as Timezone,
			});
	}, [team.data]);

	const save = useMutation(
		orpc.team.save.mutationOptions({
			onSuccess: () => {
				queryClient.invalidateQueries({ queryKey: orpc.team.mine.key() });
				toast.success("Team saved");
				router.push("/practice");
			},
			onError: (e) => toast.error(e.message),
		}),
	);

	if (loading) return null;
	if (!user) return <SignInPrompt what="set up your team" />;

	const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
		setForm((f) => ({ ...f, [key]: e.target.value }));

	function useMyLocation() {
		navigator.geolocation.getCurrentPosition(
			(pos) =>
				setForm((f) => ({
					...f,
					latitude: pos.coords.latitude.toFixed(4),
					longitude: pos.coords.longitude.toFixed(4),
				})),
			() =>
				toast.error(
					"Couldn't get your location. Pick a city or enter coordinates.",
				),
		);
	}

	return (
		<main className="container mx-auto max-w-lg px-4 py-6">
			<h1 className="mb-1 text-xl font-semibold">Your team</h1>
			<p className="text-muted-foreground mb-6 text-sm">
				Where and how you practice. Scorch uses this to forecast WBGT and apply
				the right UIL rules.
			</p>
			<form
				className="grid gap-4"
				onSubmit={(e) => {
					e.preventDefault();
					save.mutate({
						name: form.name,
						latitude: Number(form.latitude),
						longitude: Number(form.longitude),
						uilClass: form.uilClass === "2" ? 2 : 3,
						activity: form.activity as "football" | "other" | "band",
						usualStartTime: form.usualStartTime,
						timezone: form.timezone,
					});
				}}
			>
				<div className="grid gap-1.5">
					<Label htmlFor="name">Team name</Label>
					<Input
						id="name"
						required
						maxLength={80}
						value={form.name}
						onChange={set("name")}
						placeholder="Westfield HS Varsity Football"
					/>
				</div>

				<fieldset className="grid gap-1.5">
					<legend className="mb-1.5 text-xs font-medium">
						Practice field location
					</legend>
					<div className="flex flex-wrap gap-1.5">
						{PLACES.map((p) => (
							<Button
								key={p.name}
								type="button"
								size="sm"
								variant="outline"
								onClick={() =>
									setForm((f) => ({
										...f,
										latitude: String(p.latitude),
										longitude: String(p.longitude),
										timezone: p.timezone,
									}))
								}
							>
								{p.name}
							</Button>
						))}
						<Button
							type="button"
							size="sm"
							variant="secondary"
							onClick={useMyLocation}
						>
							Use my location
						</Button>
					</div>
					<div className="grid grid-cols-2 gap-2">
						<div className="grid gap-1.5">
							<Label htmlFor="lat">Latitude</Label>
							<Input
								id="lat"
								required
								type="number"
								step="any"
								min={24}
								max={50}
								value={form.latitude}
								onChange={set("latitude")}
							/>
						</div>
						<div className="grid gap-1.5">
							<Label htmlFor="lon">Longitude</Label>
							<Input
								id="lon"
								required
								type="number"
								step="any"
								min={-125}
								max={-66}
								value={form.longitude}
								onChange={set("longitude")}
							/>
						</div>
					</div>
				</fieldset>

				<div className="grid grid-cols-2 gap-2">
					<div className="grid gap-1.5">
						<Label htmlFor="uilClass">UIL WBGT class</Label>
						<select
							id="uilClass"
							className={selectClass}
							value={form.uilClass}
							onChange={set("uilClass")}
						>
							<option value="3">Class 3 (most of Texas)</option>
							<option value="2">Class 2</option>
						</select>
					</div>
					<div className="grid gap-1.5">
						<Label htmlFor="activity">Activity</Label>
						<select
							id="activity"
							className={selectClass}
							value={form.activity}
							onChange={set("activity")}
						>
							<option value="football">Football</option>
							<option value="other">Other sport</option>
							<option value="band">Marching band</option>
						</select>
					</div>
				</div>
				<p className="text-muted-foreground -mt-2 text-xs">
					Not sure of your class? Check the map in the{" "}
					<a
						className="underline"
						href="https://www.uiltexas.org/health/info/heat-stress-and-athletic-participation"
						target="_blank"
						rel="noreferrer"
					>
						UIL heat plan
					</a>
					.
				</p>

				<div className="grid grid-cols-2 gap-2">
					<div className="grid gap-1.5">
						<Label htmlFor="start">Usual start time</Label>
						<Input
							id="start"
							required
							type="time"
							value={form.usualStartTime}
							onChange={set("usualStartTime")}
						/>
					</div>
					<div className="grid gap-1.5">
						<Label htmlFor="tz">Time zone</Label>
						<select
							id="tz"
							className={selectClass}
							value={form.timezone}
							onChange={set("timezone")}
						>
							<option value="America/Chicago">Central</option>
							<option value="America/Denver">Mountain (El Paso)</option>
						</select>
					</div>
				</div>

				<Button type="submit" disabled={save.isPending}>
					{save.isPending ? "Saving..." : "Save team"}
				</Button>
			</form>
		</main>
	);
}
