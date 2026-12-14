// Texas UIL WBGT Activity Guidelines (required from August 1, 2026).
// Source: UIL Heat Stress & Athletic Participation plan, "WBGT Activity Guidelines" chart
// https://www.uiltexas.org/health/info/heat-stress-and-athletic-participation
// Values are WBGT in °F (not air temperature or heat index).

export type UilClass = 2 | 3;
export type Activity = "football" | "other" | "band";
export type Zone = "green" | "yellow" | "orange" | "red" | "black";

export const ZONES: readonly Zone[] = [
	"green",
	"yellow",
	"orange",
	"red",
	"black",
];

/** Lower bound (°F, inclusive) of yellow, orange, red and black for each UIL class. */
export const ZONE_THRESHOLDS: Record<
	UilClass,
	readonly [number, number, number, number]
> = {
	2: [79.7, 84.7, 87.7, 89.8],
	3: [82.0, 87.0, 90.1, 92.1],
};

/**
 * Added to our WBGT before picking a zone. Validation against the UNC/SERCC tool UIL links
 * to showed our estimate reads ~0.9 °F low (scripts/validate-wbgt.ts), and low is the unsafe side.
 */
export const SAFETY_MARGIN_F = 1.0;

/** UIL zone for a WBGT reading in °F. The chart is in tenths, so round to 0.1 first. */
export function zoneFor(wbgtF: number, uilClass: UilClass): Zone {
	const reading = Math.round(wbgtF * 10) / 10;
	const [yellow, orange, red, black] = ZONE_THRESHOLDS[uilClass];
	if (reading >= black) return "black";
	if (reading >= red) return "red";
	if (reading >= orange) return "orange";
	if (reading >= yellow) return "yellow";
	return "green";
}

export interface ZoneRules {
	zone: Zone;
	/** null = no limit, 0 = no outdoor practice. */
	maxPracticeMinutes: number | null;
	/** Rest breaks the practice timer schedules each hour. null when no practice is allowed. */
	breaks: { perHour: number; minutesEach: number } | null;
	coolingZoneRequired: boolean;
	/** Plain-English rules for this zone and activity, closely following the UIL chart. */
	rules: string[];
}

export function rulesFor(zone: Zone, activity: Activity): ZoneRules {
	const football = activity === "football";
	const coolingZone =
		"Rapid cooling zone required on site: a cold-water immersion tub or tarp.";
	switch (zone) {
		case "green":
			return {
				zone,
				maxPracticeMinutes: null,
				breaks: { perHour: 3, minutesEach: 3 },
				coolingZoneRequired: false,
				rules: [
					"Normal activities.",
					"At least 3 separate rest breaks each hour, 3 minutes minimum each.",
				],
			};
		case "yellow":
			return {
				zone,
				maxPracticeMinutes: null,
				breaks: { perHour: 3, minutesEach: 4 },
				coolingZoneRequired: true,
				rules: [
					"Use discretion for intense or prolonged exercise.",
					"At least 3 separate rest breaks each hour, 4 minutes minimum each.",
					coolingZone,
				],
			};
		case "orange":
			return {
				zone,
				maxPracticeMinutes: 120,
				breaks: { perHour: 4, minutesEach: 4 },
				coolingZoneRequired: true,
				rules: [
					"Maximum practice time is 2 hours.",
					...(football
						? [
								"Football: helmet, shoulder pads and shorts only. If WBGT rises to this level during practice, players may keep football pants on.",
							]
						: []),
					"At least 4 separate rest breaks each hour, 4 minutes minimum each.",
					coolingZone,
				],
			};
		case "red":
			return {
				zone,
				maxPracticeMinutes: 60,
				// UIL requires 20 min of rest spread through the hour; the timer splits it 4 x 5 min
				breaks: { perHour: 4, minutesEach: 5 },
				coolingZoneRequired: true,
				rules: [
					"Maximum practice time is 1 hour.",
					...(football
						? [
								"Football: no protective equipment may be worn, and no conditioning activities.",
							]
						: []),
					"20 minutes of rest breaks spread throughout the hour.",
					coolingZone,
				],
			};
		case "black":
			return {
				zone,
				maxPracticeMinutes: 0,
				breaks: null,
				coolingZoneRequired: true,
				rules: ["No outdoor workouts. Delay practice until WBGT is cooler."],
			};
	}
}
