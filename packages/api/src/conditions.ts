import {
	type Activity,
	rulesFor,
	SAFETY_MARGIN_F,
	type UilClass,
	type Zone,
	zoneFor,
} from "./uil";
import {
	nwsForecast,
	openMeteoHistory,
	type WeatherHour,
	wbgtForHour,
} from "./weather";

export interface Field {
	latitude: number;
	longitude: number;
	uilClass: UilClass;
}

export interface HeatHour {
	time: Date;
	/** Estimated WBGT, °F, one decimal. */
	wbgtF: number;
	/** WBGT plus the safety margin; this is what picks the zone. */
	zoneWbgtF: number;
	zone: Zone;
}

export type WeatherSource = "nws-forecast" | "open-meteo-archive";

const HOUR = 3_600_000;
const round1 = (x: number) => Math.round(x * 10) / 10;
const toF = (c: number) => (c * 9) / 5 + 32;
const utcDate = (t: number) => new Date(t).toISOString().slice(0, 10);

/**
 * Hourly WBGT and UIL zone for a field between two instants. Ranges starting more than a few
 * hours ago use the Open-Meteo archive (replay, pre-season stats); otherwise the NWS forecast.
 */
export async function heatSeries(
	field: Field,
	start: Date,
	end: Date,
	now = new Date(),
): Promise<{ source: WeatherSource; hours: HeatHour[] }> {
	const historical = start.getTime() < now.getTime() - 3 * HOUR;
	const source: WeatherSource = historical
		? "open-meteo-archive"
		: "nws-forecast";
	const weather = historical
		? await openMeteoHistory(
				field.latitude,
				field.longitude,
				utcDate(start.getTime() - HOUR),
				utcDate(end.getTime() + HOUR),
			)
		: await nwsForecast(field.latitude, field.longitude);

	const hours: HeatHour[] = [];
	for (const w of weather) {
		// keep the hours that overlap [start, end], plus one on each side for interpolation-free lookup
		if (
			w.time.getTime() < start.getTime() - HOUR ||
			w.time.getTime() > end.getTime() + HOUR
		)
			continue;
		const h = heatHour(w, field);
		if (h) hours.push(h);
	}
	return { source, hours };
}

function heatHour(w: WeatherHour, field: Field): HeatHour | null {
	const r = wbgtForHour(w, field.latitude, field.longitude);
	if (!r) return null; // model did not converge for this hour's inputs
	const wbgtF = round1(toF(r.wbgt));
	const zoneWbgtF = round1(wbgtF + SAFETY_MARGIN_F);
	return {
		time: w.time,
		wbgtF,
		zoneWbgtF,
		zone: zoneFor(zoneWbgtF, field.uilClass),
	};
}

/** The hour in a series closest to `time`, if one is within 45 minutes. */
export function hourAt(hours: HeatHour[], time: Date): HeatHour | null {
	let best: HeatHour | null = null;
	for (const h of hours) {
		if (
			!best ||
			Math.abs(h.time.getTime() - time.getTime()) <
				Math.abs(best.time.getTime() - time.getTime())
		)
			best = h;
	}
	return best && Math.abs(best.time.getTime() - time.getTime()) <= 45 * 60_000
		? best
		: null;
}

/** WBGT, zone and the rules that apply for one field, activity and time. */
export async function getZone(
	field: Field,
	activity: Activity,
	time: Date,
	now = new Date(),
) {
	const { source, hours } = await heatSeries(field, time, time, now);
	const hour = hourAt(hours, time);
	if (!hour) return null;
	return { source, ...hour, ...rulesFor(hour.zone, activity) };
}
