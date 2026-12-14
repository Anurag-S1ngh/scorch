export const formatTime = (at: Date | number, timeZone: string) =>
	new Intl.DateTimeFormat("en-US", {
		timeZone,
		hour: "numeric",
		minute: "2-digit",
	}).format(at);

export const formatDateTime = (at: Date | number, timeZone: string) =>
	new Intl.DateTimeFormat("en-US", {
		timeZone,
		weekday: "short",
		month: "short",
		day: "numeric",
		year: "numeric",
		hour: "numeric",
		minute: "2-digit",
		timeZoneName: "short",
	}).format(at);

/** "12:05" for a duration in ms (minutes:seconds, or hours:minutes:seconds past an hour). */
export function formatDuration(ms: number) {
	const total = Math.max(0, Math.floor(ms / 1000));
	const h = Math.floor(total / 3600);
	const m = Math.floor((total % 3600) / 60);
	const s = String(total % 60).padStart(2, "0");
	return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}

export const EVENT_LABEL: Record<string, string> = {
	practice_start: "Practice started",
	practice_end: "Practice ended",
	reading: "WBGT reading",
	zone_change: "Zone changed",
	break_start: "Rest break started",
	break_end: "Rest break ended",
	cooling_zone_check: "Cooling zone confirmed",
	note: "Note",
};
