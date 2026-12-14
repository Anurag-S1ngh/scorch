import { expect, test } from "bun:test";

import { alertDue } from "./alerts";

const TX = "America/Chicago";
const at = (iso: string) => new Date(iso);

test("due from 15 min before the usual start until it starts, once per local day", () => {
	// 4:00 PM CDT = 21:00Z
	expect(alertDue("16:00", TX, null, at("2026-08-18T20:44:00Z")).due).toBe(
		false,
	);
	expect(alertDue("16:00", TX, null, at("2026-08-18T20:45:00Z")).due).toBe(
		true,
	);
	expect(alertDue("16:00", TX, null, at("2026-08-18T20:59:00Z")).due).toBe(
		true,
	);
	expect(alertDue("16:00", TX, null, at("2026-08-18T21:00:00Z")).due).toBe(
		false,
	);
	expect(
		alertDue("16:00", TX, "2026-08-18", at("2026-08-18T20:50:00Z")).due,
	).toBe(false);
	expect(
		alertDue("16:00", TX, "2026-08-17", at("2026-08-18T20:50:00Z")).due,
	).toBe(true);
});

test("uses the team's local date, not UTC (evening practice crosses UTC midnight)", () => {
	// 7:30 PM CDT Aug 18 = 00:30Z Aug 19
	const r = alertDue("19:30", TX, null, at("2026-08-19T00:20:00Z"));
	expect(r.due).toBe(true);
	expect(r.date).toBe("2026-08-18");
});
