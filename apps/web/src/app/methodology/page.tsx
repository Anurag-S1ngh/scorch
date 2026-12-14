import { SAFETY_MARGIN_F, ZONE_THRESHOLDS, type Zone } from "@scorch/api/uil";
import type { Metadata } from "next";

import { PageHeader } from "@/components/page-header";
import { ZoneChip } from "@/components/zone";

import validation from "@/data/wbgt-validation.json";

export const metadata: Metadata = {
	title: "Methodology · Scorch",
	description:
		"How Scorch estimates WBGT, how it was validated, and which Texas UIL rules it applies.",
};

const pct = (x: number) => `${Math.round(x * 100)}%`;

/** UIL chart range for zone `row` (0 green ... 4 black), e.g. Class 2 yellow "79.7–84.6". */
function zoneRange(uilClass: 2 | 3, row: number) {
	const t = ZONE_THRESHOLDS[uilClass];
	if (row === 0) return `< ${t[0].toFixed(1)}`;
	if (row === 4) return `≥ ${t[3].toFixed(1)}`;
	return `${(t[row - 1] as number).toFixed(1)}–${((t[row] as number) - 0.1).toFixed(1)}`;
}

function ValidationChart() {
	const pts = validation.points as [number, number, number][];
	const all = [...pts.map((p) => p[0]), ...pts.map((p) => p[1])];
	const lo = Math.floor(Math.min(...all) / 5) * 5;
	const hi = Math.ceil(Math.max(...all) / 5) * 5;
	const S = 300;
	const P = 32;
	const x = (v: number) => P + ((v - lo) / (hi - lo)) * (S - 2 * P);
	const y = (v: number) => S - P - ((v - lo) / (hi - lo)) * (S - 2 * P);
	const ticks = Array.from(
		{ length: (hi - lo) / 10 + 1 },
		(_, i) => lo + i * 10,
	);
	return (
		<figure className="grid gap-2">
			<div className="bg-beige rounded-[20px] p-4 sm:p-6">
				<svg
					viewBox={`0 0 ${S} ${S}`}
					className="mx-auto w-full max-w-md"
					role="img"
					aria-label={`Scatter plot of ${validation.n} hourly WBGT values: Scorch against the UNC/SERCC tool. Points cluster along the diagonal.`}
				>
					{/* ±1.5 °F band around perfect agreement */}
					<polygon
						points={`${x(lo)},${y(lo + 1.5)} ${x(hi - 1.5)},${y(hi)} ${x(hi)},${y(hi)} ${x(hi)},${y(hi - 1.5)} ${x(lo + 1.5)},${y(lo)} ${x(lo)},${y(lo)}`}
						className="fill-green-600/15"
					/>
					<line
						x1={x(lo)}
						y1={y(lo)}
						x2={x(hi)}
						y2={y(hi)}
						className="stroke-muted-foreground"
						strokeDasharray="4 3"
					/>
					{ticks.map((t) => (
						<g key={t} className="fill-muted-foreground text-[9px]">
							<text x={x(t)} y={S - P + 14} textAnchor="middle">
								{t}
							</text>
							<text x={P - 6} y={y(t) + 3} textAnchor="end">
								{t}
							</text>
						</g>
					))}
					<line
						x1={P}
						y1={S - P}
						x2={S - P}
						y2={S - P}
						className="stroke-border"
					/>
					<line x1={P} y1={P} x2={P} y2={S - P} className="stroke-border" />
					{pts.map(([unc, ours, sun], i) => (
						<circle
							key={i}
							cx={x(unc)}
							cy={y(ours)}
							r={2.2}
							className={sun ? "fill-orange-500/70" : "fill-sky-500/60"}
						/>
					))}
				</svg>
			</div>
			<figcaption className="text-muted-foreground text-xs">
				Horizontal: UNC/SERCC tool (°F). Vertical: Scorch (°F). Orange = sun up,
				blue = night. Shaded: within ±1.5°F. Generated{" "}
				{new Date(validation.generatedAt).toLocaleDateString("en-US", {
					dateStyle: "medium",
				})}{" "}
				for {validation.cities.join(", ")} (UNC model run {validation.uncRun}).
			</figcaption>
		</figure>
	);
}

export default function MethodologyPage() {
	return (
		<main>
			<PageHeader
				eyebrow="Methodology"
				title="How Scorch works"
				width="max-w-[67rem]"
			>
				<p>
					What we estimate, where the numbers come from, how we checked them,
					and where they can be wrong.
				</p>
			</PageHeader>
			<div className="mx-auto grid w-full max-w-[67rem] gap-12 px-5 pb-16 text-[15px] leading-relaxed min-[721px]:px-6">
				<section className="grid gap-3">
					<h2 className="font-serif text-[28px] leading-tight font-medium tracking-[-0.03em]">
						1. Wet bulb globe temperature
					</h2>
					<p>
						WBGT combines heat, humidity, sun and wind into one number:{" "}
						<b>
							0.7 × natural wet bulb + 0.2 × black globe + 0.1 × air temperature
						</b>
						. Scorch estimates it with the Liljegren et al. (2008) model, the
						method the UNC/SERCC forecast tool linked by UIL uses. We ported
						Argonne National Laboratory&apos;s reference C code (v1.1) to
						TypeScript so it runs in the browser and on Cloudflare Workers.
					</p>
					<p>
						<b>Port check:</b> on 5,000 random Texas-range inputs, our port
						matches the original algorithm (via the <code>lwbgt</code> reference
						build) to within <b>0.014°C</b>.
					</p>
				</section>

				<section className="grid gap-3">
					<h2 className="font-serif text-[28px] leading-tight font-medium tracking-[-0.03em]">
						2. Weather inputs
					</h2>
					<ul className="list-disc space-y-1 pl-5">
						<li>
							<b>Live practices and alerts:</b> National Weather Service
							gridpoint forecast for the field (temperature, humidity, wind, sky
							cover). Sunlight is estimated from sky cover with the Kasten &amp;
							Czeplak (1980) formula, as in the UNC/SERCC tool (Clark &amp;
							Konrad, 2020).
						</li>
						<li>
							<b>Replays and pre-season statistics:</b> Open-Meteo historical
							weather (hourly temperature, humidity, pressure, wind and
							measured-model solar radiation), 10 Augusts per field.
						</li>
					</ul>
				</section>

				<section className="grid gap-3">
					<h2 className="font-serif text-[28px] leading-tight font-medium tracking-[-0.03em]">
						3. Validation
					</h2>
					<p>
						We compared Scorch&apos;s live estimate with the UNC/SERCC WBGT
						tool, the forecast resource UIL points schools to, for the same
						hours at four Texas cities.
					</p>
					<dl className="grid grid-cols-3 gap-2 sm:gap-3">
						<div className="bg-beige rounded-[20px] p-3 sm:p-4">
							<dt className="text-muted-foreground text-xs font-medium">
								Within ±1.5°F
							</dt>
							<dd className="mt-1 font-serif text-2xl font-medium tabular-nums sm:text-3xl">
								{pct(validation.within15)}
							</dd>
						</div>
						<div className="bg-beige rounded-[20px] p-3 sm:p-4">
							<dt className="text-muted-foreground text-xs font-medium">
								Typical error
							</dt>
							<dd className="mt-1 font-serif text-2xl font-medium tabular-nums sm:text-3xl">
								{validation.maeF.toFixed(1)}°F
							</dd>
						</div>
						<div className="bg-beige rounded-[20px] p-3 sm:p-4">
							<dt className="text-muted-foreground text-xs font-medium">
								Bias
							</dt>
							<dd className="mt-1 font-serif text-2xl font-medium tabular-nums sm:text-3xl">
								{validation.biasF > 0 ? "+" : ""}
								{validation.biasF.toFixed(1)}°F
							</dd>
						</div>
					</dl>
					<ValidationChart />
					<p>
						Agreement is best in daylight, when practices happen; at night
						Scorch reads cooler. The likely cause is wind: UNC adjusts the wind
						for local tree cover and Scorch does not. We did <b>not</b> validate
						against the NWS&apos;s own WBGT product: it uses a different
						regression (Dimiceli) that published measurements show runs 4–6°F
						cool (Clark &amp; Konrad, 2020).
					</p>
					<p>
						<b>Safety margin:</b> because Scorch reads slightly low, which is
						the unsafe direction, it adds <b>+{SAFETY_MARGIN_F}°F</b> before
						choosing a zone. Both numbers are always shown.
					</p>
					<p className="text-muted-foreground">
						Honest limit: this comparison used December forecasts (
						{Math.min(...validation.points.map((p) => p[0]))}–
						{Math.max(...validation.points.map((p) => p[0]))}°F). Agreement in
						the 80–95°F range where the zones matter is not yet measured; we
						plan to repeat it next summer and against on-site WBGT meters.
					</p>
				</section>

				<section id="uil-rules" className="grid gap-3">
					<h2 className="font-serif text-[28px] leading-tight font-medium tracking-[-0.03em]">
						4. Texas UIL rules applied
					</h2>
					<p>
						From the UIL Heat Stress &amp; Athletic Participation plan, required
						for outdoor athletic and marching band activities from August 1,
						2026. Values are WBGT in °F.
					</p>
					<div className="bg-beige overflow-x-auto rounded-[20px]">
						<table className="w-full text-sm">
							<thead className="bg-muted text-muted-foreground text-left font-mono text-[11px] tracking-[0.06em] uppercase">
								<tr>
									<th className="px-3 py-2.5 font-medium whitespace-nowrap">
										Zone
									</th>
									<th className="px-3 py-2.5 font-medium whitespace-nowrap">
										Class 2
									</th>
									<th className="px-3 py-2.5 font-medium whitespace-nowrap">
										Class 3
									</th>
									<th className="px-3 py-2.5 font-medium whitespace-nowrap">
										Main rule
									</th>
								</tr>
							</thead>
							<tbody className="divide-y">
								{(
									[
										["Green", "Normal; 3 breaks/h × 3 min"],
										["Yellow", "3 breaks/h × 4 min; cooling tub on site"],
										[
											"Orange",
											"Max 2 h; 4 breaks/h × 4 min; football: helmet, shoulder pads, shorts",
										],
										[
											"Red",
											"Max 1 h; 20 min rest per hour; football: no pads, no conditioning",
										],
										["Black", "No outdoor practice"],
									] as const
								).map(([name, rule], row) => (
									<tr key={name}>
										<td className="px-3 py-2.5">
											<ZoneChip zone={name.toLowerCase() as Zone} />
										</td>
										<td className="px-3 py-2.5 whitespace-nowrap tabular-nums">
											{zoneRange(2, row)}
										</td>
										<td className="px-3 py-2.5 whitespace-nowrap tabular-nums">
											{zoneRange(3, row)}
										</td>
										<td className="px-3 py-2.5">{rule}</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
					<p>
						Readings: within 15 minutes before practice, then every 30 minutes.
						A cooler reading never extends the practice limit. Source:{" "}
						<a
							className="text-foreground underline underline-offset-2"
							href="https://www.uiltexas.org/health/info/heat-stress-and-athletic-participation"
						>
							uiltexas.org heat stress plan
						</a>
						. UIL allows &quot;internet-based weather station software or
						application&quot; for these readings.
					</p>
				</section>

				<section className="grid gap-3">
					<h2 className="font-serif text-[28px] leading-tight font-medium tracking-[-0.03em]">
						5. Limits
					</h2>
					<ul className="list-disc space-y-1 pl-5">
						<li>
							Scorch estimates conditions for a forecast grid cell, not your
							exact field. Turf, shade, buildings and local wind can move WBGT
							by more than one zone.
						</li>
						<li>
							An on-site WBGT meter, when you have one, beats any forecast. Use
							Scorch to plan and to keep the record.
						</li>
						<li>
							Scorch is decision support for heat-safety rules. It is not
							medical advice and does not replace an athletic trainer, an
							emergency action plan, or judgment on the field.
						</li>
					</ul>
				</section>

				<section className="text-muted-foreground grid gap-2 text-xs">
					<h2 className="text-foreground font-serif text-lg font-medium tracking-[-0.02em]">
						Sources and credits
					</h2>
					<ul className="list-disc space-y-1 pl-5">
						<li>
							Liljegren, Carhart, Lawday, Tschopp &amp; Sharp (2008), Modeling
							the Wet Bulb Globe Temperature Using Standard Meteorological
							Measurements, J. Occup. Environ. Hyg. 5:10.
						</li>
						<li>
							This product includes software produced by UChicago Argonne, LLC
							under Contract No. DE-AC02-06CH11357 with the Department of
							Energy. (WBGT v1.1, Copyright © 2008 UChicago Argonne, LLC; solar
							position routine by Nels Larson, PNNL.)
						</li>
						<li>
							Clark &amp; Konrad (2020), Accuracy Assessment of Experimental
							WBGT Forecasts, NOAA SERCC / CISA.
						</li>
						<li>
							Forecast data: National Weather Service (api.weather.gov), public
							domain.
						</li>
						<li>
							Historical weather:{" "}
							<a className="underline" href="https://open-meteo.com/">
								Open-Meteo.com
							</a>
							, licensed CC BY 4.0.
						</li>
						<li>
							Comparison reference: UNC Convergence / SERCC WBGT forecast tool.
						</li>
					</ul>
				</section>
			</div>
		</main>
	);
}
