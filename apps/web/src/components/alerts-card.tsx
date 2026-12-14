"use client";

import { Button } from "@scorch/ui/components/button";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { client } from "@/utils/orpc";

type Status = "loading" | "unsupported" | "blocked" | "off" | "on";

/** "16:00" -> "4:00 PM" */
const label = (t: string) => {
	const [h = 0, m = 0] = t.split(":").map(Number);
	return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};

async function currentSubscription() {
	const reg = await navigator.serviceWorker.ready;
	return reg.pushManager.getSubscription();
}

/** Pre-practice push alerts for this device: turn on/off and send a test. */
export function AlertsCard({ usualStartTime }: { usualStartTime: string }) {
	const [status, setStatus] = useState<Status>("loading");
	const [busy, setBusy] = useState(false);

	useEffect(() => {
		if (
			!("serviceWorker" in navigator) ||
			!("PushManager" in window) ||
			!("Notification" in window)
		) {
			setStatus("unsupported");
			return;
		}
		if (Notification.permission === "denied") {
			setStatus("blocked");
			return;
		}
		currentSubscription()
			.then((s) => setStatus(s ? "on" : "off"))
			.catch(() => setStatus("off"));
	}, []);

	async function turnOn() {
		setBusy(true);
		try {
			const publicKey = await client.alerts.publicKey();
			if (!publicKey)
				throw new Error("Alerts aren't configured on the server.");
			if ((await Notification.requestPermission()) !== "granted") {
				setStatus("blocked");
				return;
			}
			const reg = await navigator.serviceWorker.ready;
			const sub =
				(await reg.pushManager.getSubscription()) ??
				(await reg.pushManager.subscribe({
					userVisibleOnly: true,
					applicationServerKey: publicKey,
				}));
			const json = sub.toJSON();
			await client.alerts.subscribe({
				endpoint: sub.endpoint,
				keys: { p256dh: json.keys?.p256dh ?? "", auth: json.keys?.auth ?? "" },
			});
			setStatus("on");
			toast.success("Alerts are on for this device");
		} catch (e) {
			toast.error((e as Error).message);
		} finally {
			setBusy(false);
		}
	}

	async function turnOff() {
		setBusy(true);
		try {
			const sub = await currentSubscription();
			if (sub) {
				await client.alerts.unsubscribe({ endpoint: sub.endpoint });
				await sub.unsubscribe();
			}
			setStatus("off");
		} catch (e) {
			toast.error((e as Error).message);
		} finally {
			setBusy(false);
		}
	}

	async function test() {
		setBusy(true);
		try {
			const { sent } = await client.alerts.test();
			toast.success(
				`Test alert sent to ${sent} device${sent === 1 ? "" : "s"}`,
			);
		} catch (e) {
			toast.error((e as Error).message);
		} finally {
			setBusy(false);
		}
	}

	return (
		<section className="grid gap-2 border p-4">
			<h2 className="text-sm font-medium">Pre-practice alerts</h2>
			<p className="text-sm">
				15 minutes before your usual {label(usualStartTime)} practice, Scorch
				sends this device the forecast zone and the rules that come with it.
				That's the UIL &quot;within 15 minutes before practice&quot; check, done
				for you.
			</p>
			{status === "unsupported" && (
				<p className="text-muted-foreground text-sm">
					This browser can&apos;t receive alerts. On iPhone, add Scorch to your
					Home Screen first.
				</p>
			)}
			{status === "blocked" && (
				<p className="text-muted-foreground text-sm">
					Notifications are blocked for this site. Allow them in browser
					settings.
				</p>
			)}
			{status === "off" && (
				<Button className="justify-self-start" onClick={turnOn} disabled={busy}>
					Turn on alerts
				</Button>
			)}
			{status === "on" && (
				<div className="flex flex-wrap gap-2">
					<Button onClick={test} disabled={busy}>
						Send a test alert
					</Button>
					<Button variant="outline" onClick={turnOff} disabled={busy}>
						Turn off
					</Button>
				</div>
			)}
		</section>
	);
}
