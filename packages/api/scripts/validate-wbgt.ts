// Compares our live WBGT (Liljegren on NWS gridpoint forecasts) with the UNC/SERCC WBGT tool
// that Texas UIL links to (Liljegren on NWS NDFD). NWS's own WBGT product is not a reference:
// it uses the Dimiceli regression, which runs 4-6 °F cool (Clark & Konrad, 2020).
// Run: bun run validate:wbgt   (add --out <file.json> to save the comparison for the methodology page)
import { nwsForecast, wbgtForHour } from "../src/weather";

const UNC = "https://wbgt.oasis.unc.edu/wbgt_v6";
const cities = [
	{ name: "Houston", lat: 29.76, lon: -95.37 },
	{ name: "Dallas", lat: 32.78, lon: -96.8 },
	{ name: "San Antonio", lat: 29.42, lon: -98.49 },
	{ name: "Brownsville", lat: 25.9, lon: -97.5 },
];
const toF = (c: number) => (c * 9) / 5 + 32;

async function get(url: string) {
	const res = await fetch(url, {
		headers: { "User-Agent": "scorch-wbgt-validation" },
	});
	if (!res.ok) throw new Error(`${res.status} ${url}`);
	return res;
}

// The newest model run is the first <option> of the tool's "date" select.
const page = await (await get(`${UNC}/index_v2.php`)).text();
const run = /<option value="(\d{10})">/.exec(page)?.[1];
if (!run) throw new Error("could not find the latest UNC model run");

const rows: { city: string; ours: number; unc: number; sunUp: boolean }[] = [];
for (const c of cities) {
	const unc = await (
		await get(
			`${UNC}/dataNdates_v2_mixmodel.php?lat=${c.lat}&lon=${c.lon}&date=${run}&region=`,
		)
	).json();
	// "actual" uses forecast sky cover; timestamps are UTC ms
	const uncAt = new Map<number, number>(
		unc.WB_ActualDate as [number, number][],
	);
	for (const hour of await nwsForecast(c.lat, c.lon)) {
		const ref = uncAt.get(hour.time.getTime());
		const r = wbgtForHour(hour, c.lat, c.lon);
		if (ref !== undefined && r)
			rows.push({
				city: c.name,
				ours: toF(r.wbgt),
				unc: ref,
				sunUp: hour.solar > 0,
			});
	}
}

function report(label: string, sub: typeof rows) {
	const d = sub.map((r) => r.ours - r.unc);
	const bias = d.reduce((a, b) => a + b, 0) / d.length;
	const mae = d.reduce((a, b) => a + Math.abs(b), 0) / d.length;
	const within = d.filter((x) => Math.abs(x) <= 1.5).length / d.length;
	console.log(
		`${label.padEnd(14)} n=${String(d.length).padStart(3)}  bias=${bias.toFixed(2).padStart(5)}°F  MAE=${mae.toFixed(2)}°F  within ±1.5°F=${(within * 100).toFixed(0)}%`,
	);
}

console.log(
	`UNC run ${run}; reference range ${Math.min(...rows.map((r) => r.unc))}–${Math.max(...rows.map((r) => r.unc))}°F`,
);
report("all", rows);
report(
	"sun up",
	rows.filter((r) => r.sunUp),
);
report(
	"night",
	rows.filter((r) => !r.sunUp),
);
for (const c of cities)
	report(
		`  ${c.name}`,
		rows.filter((r) => r.city === c.name),
	);

const outIndex = process.argv.indexOf("--out");
if (outIndex > 0) {
	const d = rows.map((r) => r.ours - r.unc);
	const file = process.argv[outIndex + 1] as string;
	await Bun.write(
		file,
		`${JSON.stringify(
			{
				generatedAt: new Date().toISOString(),
				uncRun: run,
				cities: cities.map((c) => c.name),
				n: rows.length,
				biasF: d.reduce((a, b) => a + b, 0) / d.length,
				maeF: d.reduce((a, b) => a + Math.abs(b), 0) / d.length,
				within15: d.filter((x) => Math.abs(x) <= 1.5).length / d.length,
				points: rows.map((r) => [Math.round(r.unc * 10) / 10, Math.round(r.ours * 10) / 10, r.sunUp ? 1 : 0]),
			},
			null,
			0,
		)}\n`,
	);
	console.log(`wrote ${file}`);
}

