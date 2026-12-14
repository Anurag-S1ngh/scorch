"use client";

import { Button } from "@scorch/ui/components/button";
import { Input } from "@scorch/ui/components/input";
import { Label } from "@scorch/ui/components/label";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@workos-inc/authkit-nextjs/components";
import { LocateFixed } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import Loader from "@/components/loader";
import { PageHeader, selectClass } from "@/components/page-header";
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

	if (loading) return <Loader />;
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
		<main>
			<PageHeader eyebrow="Setup" title="Your team" width="max-w-[67rem]">
				<p>
					Where and how you practice. Scorch uses this to forecast WBGT and
					apply the right UIL rules.
				</p>
			</PageHeader>
			<div className="mx-auto w-full max-w-[67rem] px-5 pb-12 min-[721px]:px-6">
				<form
					className="bg-beige grid gap-5 rounded-[24px] p-5 sm:p-6"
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
					<div className="grid gap-2">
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

					<fieldset className="grid gap-3">
						<legend className="mb-2 text-sm font-medium">
							Practice field location
						</legend>
						<div className="flex flex-wrap gap-2">
							{PLACES.map((p) => {
								const picked =
									form.latitude === String(p.latitude) &&
									form.longitude === String(p.longitude);
								return (
									<Button
										key={p.name}
										type="button"
										size="sm"
										variant={picked ? "default" : "outline"}
										aria-pressed={picked}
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
								);
							})}
							<Button
								type="button"
								size="sm"
								variant="outline"
								onClick={useMyLocation}
								className="text-fam-blue-text hover:text-fam-blue-text gap-1.5"
							>
								<LocateFixed aria-hidden />
								Use my location
							</Button>
						</div>
						<div className="grid grid-cols-2 gap-3">
							<div className="grid gap-2">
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
							<div className="grid gap-2">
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

					<div className="grid gap-3 sm:grid-cols-2">
						<div className="grid gap-2">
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
						<div className="grid gap-2">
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
					<p className="text-muted-foreground -mt-2 text-sm">
						Not sure of your class? Check the map in the{" "}
						<a
							className="text-foreground underline underline-offset-2"
							href="https://www.uiltexas.org/health/info/heat-stress-and-athletic-participation"
							target="_blank"
							rel="noreferrer"
						>
							UIL heat plan
						</a>
						.
					</p>

					<div className="grid grid-cols-2 gap-3">
						<div className="grid gap-2">
							<Label htmlFor="start">Usual start time</Label>
							<Input
								id="start"
								required
								type="time"
								value={form.usualStartTime}
								onChange={set("usualStartTime")}
							/>
						</div>
						<div className="grid gap-2">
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

					<Button
						type="submit"
						size="lg"
						className="w-full"
						disabled={save.isPending}
					>
						{save.isPending ? "Saving..." : "Save team"}
					</Button>
				</form>
			</div>
		</main>
	);
}
