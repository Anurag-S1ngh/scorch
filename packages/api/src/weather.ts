import { calculateWbgt, solarElevation } from "./wbgt";

/** One hour of surface weather. */
export interface WeatherHour {
	/** The instant the values represent (the middle of an hourly mean, or an instantaneous forecast). */
	time: Date;
	/** °C */
	airTemperature: number;
	/** % */
	relativeHumidity: number;
	/** m/s at 10 m */
	windSpeed10m: number;
	/** Station pressure, hPa */
	pressure: number;
	/** Global horizontal irradiance averaged over the hour, W/m2 */
	solar: number;
}

const HOUR = 3_600_000;

export function wbgtForHour(
	hour: WeatherHour,
	latitude: number,
	longitude: number,
) {
	return calculateWbgt({
		time: hour.time,
		averagingMinutes: 0, // time is already the representative instant
		latitude,
		longitude,
		solar: hour.solar,
		pressure: hour.pressure,
		airTemperature: hour.airTemperature,
		relativeHumidity: hour.relativeHumidity,
		windSpeed: hour.windSpeed10m,
		windHeight: 10,
		// shortcut: neither source gives a vertical temperature gradient; 0 picks the stable night class
		verticalTemperatureDifference: 0,
		// open fields; UNC also adjusts wind for local tree cover, which we skip
		urban: false,
	});
}

// ---------------------------------------------------------------------------
// NWS gridpoint forecast (live). Same inputs as the UNC/SERCC WBGT tool.

const NWS_HEADERS = {
	"User-Agent": "scorch-heat-safety",
	Accept: "application/geo+json",
};

interface NwsLayer {
	uom: string;
	values: { validTime: string; value: number | null }[];
}

/** Expands NWS "start/duration" values into one entry per hour, keyed by hour start (ms). */
export function expandNwsLayer(values: NwsLayer["values"]) {
	const hours = new Map<number, number>();
	for (const { validTime, value } of values) {
		if (value === null) continue;
		const [start = "", duration = ""] = validTime.split("/");
		const m = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?)?$/.exec(duration);
		const t0 = Date.parse(start);
		if (!m || Number.isNaN(t0))
			throw new Error(`bad NWS validTime: ${validTime}`);
		const span = Number(m[1] ?? 0) * 24 + Number(m[2] ?? 0);
		for (let h = 0; h < span; h++) hours.set(t0 + h * HOUR, value);
	}
	return hours;
}

function layer(props: Record<string, NwsLayer>, name: string, uom: string) {
	const l = props[name];
	if (l?.uom !== uom)
		throw new Error(`NWS ${name}: expected ${uom}, got ${l?.uom}`);
	return expandNwsLayer(l.values);
}

/** Hourly forecast for the next ~7 days from the NWS gridpoint API (US only). */
export async function nwsForecast(
	latitude: number,
	longitude: number,
): Promise<WeatherHour[]> {
	const point = await fetchJson(
		`https://api.weather.gov/points/${latitude.toFixed(4)},${longitude.toFixed(4)}`,
		NWS_HEADERS,
	);
	const props = (
		await fetchJson(point.properties.forecastGridData, NWS_HEADERS)
	).properties;

	const temperature = layer(props, "temperature", "wmoUnit:degC");
	const humidity = layer(props, "relativeHumidity", "wmoUnit:percent");
	const wind = layer(props, "windSpeed", "wmoUnit:km_h-1");
	const sky = layer(props, "skyCover", "wmoUnit:percent");
	const elevation: number = props.elevation?.value ?? 0;
	// standard atmosphere; NWS gives no pressure and WBGT barely depends on it
	const pressure = 1013.25 * (1 - 2.25577e-5 * elevation) ** 5.25588;

	const hours: WeatherHour[] = [];
	for (const [start, airTemperature] of [...temperature].sort(
		(a, b) => a[0] - b[0],
	)) {
		const relativeHumidity = humidity.get(start);
		const windKmh = wind.get(start);
		const skyCover = sky.get(start);
		if (
			relativeHumidity === undefined ||
			windKmh === undefined ||
			skyCover === undefined
		)
			continue;
		hours.push({
			time: new Date(start), // NDFD hourly values are valid at the top of the hour
			airTemperature,
			relativeHumidity,
			windSpeed10m: windKmh / 3.6,
			pressure,
			solar: solarFromSkyCover(new Date(start), latitude, longitude, skyCover),
		});
	}
	return hours;
}

/**
 * Clear-sky irradiance reduced by cloud cover, as in the UNC/SERCC tool
 * (Clark & Konrad 2020, Appendix B; Kasten & Czeplak 1980).
 */
export function solarFromSkyCover(
	time: Date,
	latitude: number,
	longitude: number,
	skyCoverPercent: number,
) {
	const elevation = solarElevation(time, latitude, longitude);
	const clearSky = Math.max(
		0,
		990 * Math.sin(elevation * (Math.PI / 180)) - 30,
	);
	return clearSky * (1 - 0.75 * (skyCoverPercent / 100) ** 3.4);
}

// ---------------------------------------------------------------------------
// Open-Meteo archive (history, replay, pre-season stats). Lags real time by ~5 days.

/** Hourly observed-reanalysis weather between two UTC dates (YYYY-MM-DD, inclusive). */
export async function openMeteoHistory(
	latitude: number,
	longitude: number,
	startDate: string,
	endDate: string,
): Promise<WeatherHour[]> {
	const { hourly: h } = await fetchJson(
		"https://archive-api.open-meteo.com/v1/archive" +
			`?latitude=${latitude}&longitude=${longitude}&start_date=${startDate}&end_date=${endDate}` +
			"&hourly=temperature_2m,relative_humidity_2m,surface_pressure,wind_speed_10m,shortwave_radiation" +
			"&wind_speed_unit=ms&timezone=GMT",
	);
	const hours: WeatherHour[] = [];
	for (let k = 0; k < h.time.length; k++) {
		const row = [
			h.temperature_2m[k],
			h.relative_humidity_2m[k],
			h.wind_speed_10m[k],
			h.surface_pressure[k],
			h.shortwave_radiation[k],
		];
		if (row.some((v) => v === null)) continue;
		hours.push({
			// shortwave_radiation is the mean of the preceding hour, so its middle is 30 min before the label
			time: new Date(Date.parse(`${h.time[k]}Z`) - HOUR / 2),
			airTemperature: h.temperature_2m[k],
			relativeHumidity: h.relative_humidity_2m[k],
			windSpeed10m: h.wind_speed_10m[k],
			pressure: h.surface_pressure[k],
			solar: h.shortwave_radiation[k],
		});
	}
	return hours;
}

async function fetchJson(url: string, headers?: Record<string, string>) {
	const res = await fetch(url, { headers });
	if (!res.ok) throw new Error(`${res.status} ${res.statusText} from ${url}`);
	return res.json() as Promise<any>;
}
