// Local dev only: run the Worker under Bun (workerd's resolver intermittently fails to look up
// Neon hosts on macOS). Maps the `cloudflare:workers` env import to process.env.
import { plugin } from "bun";

plugin({
	name: "cloudflare-workers-env",
	setup(build) {
		build.module("cloudflare:workers", () => ({
			exports: { env: process.env },
			loader: "object",
		}));
	},
});
