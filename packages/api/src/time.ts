/** Offset of `timeZone` from UTC at instant `ms`, in milliseconds (e.g. CDT is -5 h). */
function offsetMs(ms: number, timeZone: string) {
	const parts: Record<string, string> = Object.fromEntries(
		new Intl.DateTimeFormat("en-US", {
			timeZone,
			hourCycle: "h23",
			year: "numeric",
			month: "2-digit",
			day: "2-digit",
			hour: "2-digit",
			minute: "2-digit",
			second: "2-digit",
		})
			.formatToParts(ms)
			.map((p) => [p.type, p.value]),
	);
	const n = (k: string) => Number(parts[k]);
	const wall = Date.UTC(
		n("year"),
		n("month") - 1,
		n("day"),
		n("hour"),
		n("minute"),
		n("second"),
	);
	return wall - Math.floor(ms / 1000) * 1000;
}

/** The UTC instant of a wall-clock date ("2026-08-10") and time ("16:00") in `timeZone`. */
export function zonedTimeToUtc(date: string, time: string, timeZone: string) {
	const asIfUtc = Date.parse(`${date}T${time}:00Z`);
	if (Number.isNaN(asIfUtc))
		throw new RangeError(`bad date/time: ${date} ${time}`);
	const first = asIfUtc - offsetMs(asIfUtc, timeZone);
	// re-check once: the offset can differ on the other side of a DST change
	return new Date(asIfUtc - offsetMs(first, timeZone));
}

/** Today's date ("YYYY-MM-DD") in `timeZone`. */
export function todayIn(timeZone: string, now = new Date()) {
	return new Intl.DateTimeFormat("en-CA", { timeZone }).format(now);
}
