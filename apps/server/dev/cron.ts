// Local dev only: Cloudflare cron triggers don't run under Bun, so poll every minute.
setInterval(async () => {
	const { runScheduled } = await import("../src/scheduled");
	const sent = await runScheduled().catch((e) => {
		console.error("cron", e);
		return 0;
	});
	if (sent) console.log(`cron: sent ${sent} pre-practice alert(s)`);
}, 60_000);
