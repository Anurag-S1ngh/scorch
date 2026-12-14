/*
               Copyright © 2008, UChicago Argonne, LLC
                       All Rights Reserved

                        WBGT, Version 1.1

                     James C. Liljegren
              Decision & Information Sciences Division

                     OPEN SOURCE LICENSE

Redistribution and use in source and binary forms, with or without modification,
are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice,
   this list of conditions and the following disclaimer.  Software changes,
   modifications, or derivative works, should be noted with comments and
   the author and organization’s name.

2. Redistributions in binary form must reproduce the above copyright notice,
   this list of conditions and the following disclaimer in the documentation
   and/or other materials provided with the distribution.

3. Neither the names of UChicago Argonne, LLC or the Department of Energy
   nor the names of its contributors may be used to endorse or promote products
   derived from this software without specific prior written permission.

4. The software and the end-user documentation included with the
   redistribution, if any, must include the following acknowledgment:

   "This product includes software produced by UChicago Argonne, LLC
   under Contract No. DE-AC02-06CH11357 with the Department of Energy.”

DISCLAIMER

THE SOFTWARE IS SUPPLIED "AS IS" WITHOUT WARRANTY OF ANY KIND.

NEITHER THE UNITED STATES GOVERNMENT, NOR THE UNITED STATES DEPARTMENT OF ENERGY,
NOR UCHICAGO ARGONNE, LLC, NOR ANY OF THEIR EMPLOYEES, MAKES ANY WARRANTY, EXPRESS
OR IMPLIED, OR ASSUMES ANY LEGAL LIABILITY OR RESPONSIBILITY FOR THE ACCURACY,
COMPLETENESS, OR USEFULNESS OF ANY INFORMATION, DATA, APPARATUS, PRODUCT, OR
PROCESS DISCLOSED, OR REPRESENTS THAT ITS USE WOULD NOT INFRINGE PRIVATELY OWNED RIGHTS.

Reference: Liljegren, J. C., R. A. Carhart, P. Lawday, S. Tschopp, and R. Sharp:
Modeling the Wet Bulb Globe Temperature Using Standard Meteorological Measurements.
Journal of Occupational and Environmental Hygiene, vol. 5:10, pp. 645-655, 2008.
Solar position routine by Nels Larson, Pacific Northwest National Laboratory.

Modifications (Scorch project, 2026): ported from C (wbgt.c, v1.1) to TypeScript.
Arithmetic is double precision instead of float. Input time is a UTC instant
instead of local standard time plus offset. The psychrometric wet bulb and the
unused solar position outputs were removed. Non-convergence returns null
instead of -9999. Out-of-range inputs throw instead of returning -1.
*/

const PI = Math.PI;
const TWOPI = 2 * Math.PI;
const DEG_RAD = PI / 180;
const RAD_DEG = 180 / PI;

const SOLAR_CONST = 1367;
const STEFANB = 5.6696e-8;
const Cp = 1003.5;
const M_AIR = 28.97;
const M_H2O = 18.015;
const RATIO = (Cp * M_AIR) / M_H2O;
const R_GAS = 8314.34;
const R_AIR = R_GAS / M_AIR;
const Pr = Cp / (Cp + 1.25 * R_AIR);

const EMIS_WICK = 0.95;
const ALB_WICK = 0.4;
const D_WICK = 0.007;
const L_WICK = 0.0254;
const EMIS_GLOBE = 0.95;
const ALB_GLOBE = 0.05;
const D_GLOBE = 0.0508;
const EMIS_SFC = 0.999;
const ALB_SFC = 0.45;

const CZA_MIN = 0.00873;
const NORMSOLAR_MAX = 0.85;
const REF_HEIGHT = 2.0;
const MIN_SPEED = 0.13;
const CONVERGENCE = 0.02;
const MAX_ITER = 50;

export interface WbgtInput {
	/** End of the averaging period, as a UTC instant. */
	time: Date;
	/** Averaging period of the inputs, minutes. Open-Meteo hourly radiation is 60. */
	averagingMinutes: number;
	latitude: number;
	longitude: number;
	/** Global horizontal solar irradiance, W/m2. */
	solar: number;
	/** Station (surface) pressure, hPa. */
	pressure: number;
	/** Air temperature, °C. */
	airTemperature: number;
	/** Relative humidity, %. */
	relativeHumidity: number;
	/** Wind speed, m/s, measured at windHeight. */
	windSpeed: number;
	/** Height of the wind measurement, m. */
	windHeight: number;
	/** Vertical temperature difference (upper minus lower), °C. Only used at night. */
	verticalTemperatureDifference: number;
	urban: boolean;
}

export interface WbgtResult {
	/** Outdoor wet bulb globe temperature, °C. */
	wbgt: number;
	globe: number;
	naturalWetBulb: number;
	/** Wind speed used at 2 m, m/s. */
	windSpeed2m: number;
}

/** Solar elevation in degrees (refraction-corrected) at a UTC instant. */
export function solarElevation(
	time: Date,
	latitude: number,
	longitude: number,
) {
	const day =
		time.getUTCDate() + (time.getUTCHours() + time.getUTCMinutes() / 60) / 24;
	return solarPosition(
		time.getUTCFullYear(),
		time.getUTCMonth() + 1,
		day,
		latitude,
		longitude,
	).elevation;
}

/** Fractional part with the sign of x, like C modf. */
const modf = (x: number) => x - Math.trunc(x);

export function calculateWbgt(input: WbgtInput): WbgtResult | null {
	const { time, latitude, longitude, airTemperature } = input;
	// convert time to GMT and center in the averaging period
	const hourGmt =
		time.getUTCHours() +
		(time.getUTCMinutes() - 0.5 * input.averagingMinutes) / 60;
	const dday = time.getUTCDate() + hourGmt / 24;

	const { elevation, distance } = solarPosition(
		time.getUTCFullYear(),
		time.getUTCMonth() + 1,
		dday,
		latitude,
		longitude,
	);
	const cza = Math.cos((90 - elevation) * DEG_RAD);

	let solar = input.solar;
	let fdir = 0;
	let toasolar = (SOLAR_CONST * Math.max(0, cza)) / (distance * distance);
	if (cza < CZA_MIN) toasolar = 0;
	if (toasolar > 0) {
		const normsolar = Math.min(solar / toasolar, NORMSOLAR_MAX);
		solar = normsolar * toasolar;
		if (normsolar > 0) {
			fdir = Math.exp(3 - 1.34 * normsolar - 1.65 / normsolar);
			fdir = Math.max(Math.min(fdir, 0.9), 0);
		}
	}

	let speed = input.windSpeed;
	if (input.windHeight !== REF_HEIGHT) {
		const stabilityClass = stabilityClassSrdt(
			cza > 0,
			speed,
			solar,
			input.verticalTemperatureDifference,
		);
		speed = estimateWindSpeed(
			speed,
			input.windHeight,
			stabilityClass,
			input.urban,
		);
	}

	const tk = airTemperature + 273.15;
	const rh = 0.01 * input.relativeHumidity;
	const globe = globeTemperature(
		tk,
		rh,
		input.pressure,
		speed,
		solar,
		fdir,
		cza,
	);
	const naturalWetBulb = naturalWetBulbTemperature(
		tk,
		rh,
		input.pressure,
		speed,
		solar,
		fdir,
		cza,
	);
	if (globe === null || naturalWetBulb === null) return null;

	return {
		wbgt: 0.1 * airTemperature + 0.2 * globe + 0.7 * naturalWetBulb,
		globe,
		naturalWetBulb,
		windSpeed2m: speed,
	};
}

function naturalWetBulbTemperature(
	tair: number,
	rh: number,
	pair: number,
	speed: number,
	solar: number,
	fdir: number,
	cza: number,
): number | null {
	const a = 0.56; // from Bedingfield and Drew
	const tsfc = tair;
	const sza = Math.acos(cza);
	const eair = rh * esat(tair);
	let prev = dewPoint(eair); // first guess is the dew point temperature
	for (let iter = 0; iter < MAX_ITER; iter++) {
		const tref = 0.5 * (prev + tair); // evaluate properties at the average temperature
		const h = hCylinderInAir(D_WICK, L_WICK, tref, pair, speed);
		const fatm =
			STEFANB *
				EMIS_WICK *
				(0.5 * (emisAtm(tair, rh) * tair ** 4 + EMIS_SFC * tsfc ** 4) -
					prev ** 4) +
			(1 - ALB_WICK) *
				solar *
				((1 - fdir) * (1 + (0.25 * D_WICK) / L_WICK) +
					fdir * (Math.tan(sza) / PI + (0.25 * D_WICK) / L_WICK) +
					ALB_SFC);
		const ewick = esat(prev);
		const density = (pair * 100) / (R_AIR * tref);
		const sc = viscosity(tref) / (density * diffusivity(tref, pair));
		const next =
			tair -
			(((evap(tref) / RATIO) * (ewick - eair)) / (pair - ewick)) *
				(Pr / sc) ** a +
			fatm / h;
		if (Math.abs(next - prev) < CONVERGENCE) return next - 273.15;
		prev = 0.9 * prev + 0.1 * next;
	}
	return null;
}

function globeTemperature(
	tair: number,
	rh: number,
	pair: number,
	speed: number,
	solar: number,
	fdir: number,
	cza: number,
): number | null {
	const tsfc = tair;
	let prev = tair; // first guess is the air temperature
	for (let iter = 0; iter < MAX_ITER; iter++) {
		const tref = 0.5 * (prev + tair);
		const h = hSphereInAir(D_GLOBE, tref, pair, speed);
		const next =
			(0.5 * (emisAtm(tair, rh) * tair ** 4 + EMIS_SFC * tsfc ** 4) -
				(h / (STEFANB * EMIS_GLOBE)) * (prev - tair) +
				(solar / (2 * STEFANB * EMIS_GLOBE)) *
					(1 - ALB_GLOBE) *
					(fdir * (1 / (2 * cza) - 1) + 1 + ALB_SFC)) **
			0.25;
		if (Math.abs(next - prev) < CONVERGENCE) return next - 273.15;
		prev = 0.9 * prev + 0.1 * next;
	}
	return null;
}

/** Convective heat transfer coefficient for a long cylinder in cross flow, W/(m2 K). Bedingfield and Drew, eqn 32. */
function hCylinderInAir(
	diameter: number,
	_length: number,
	tair: number,
	pair: number,
	speed: number,
) {
	const density = (pair * 100) / (R_AIR * tair);
	const re =
		(Math.max(speed, MIN_SPEED) * density * diameter) / viscosity(tair);
	const nu = 0.281 * re ** (1 - 0.4) * Pr ** (1 - 0.56);
	return (nu * thermalConductivity(tair)) / diameter;
}

/** Convective heat transfer coefficient for flow around a sphere, W/(m2 K). BSL p. 409. */
function hSphereInAir(
	diameter: number,
	tair: number,
	pair: number,
	speed: number,
) {
	const density = (pair * 100) / (R_AIR * tair);
	const re =
		(Math.max(speed, MIN_SPEED) * density * diameter) / viscosity(tair);
	const nu = 2.0 + 0.6 * Math.sqrt(re) * Pr ** 0.3333;
	return (nu * thermalConductivity(tair)) / diameter;
}

/** Saturation vapor pressure over liquid water, mb. Buck (1981), with the moist-air correction for pressure > 800 mb. */
function esat(tk: number) {
	const y = (tk - 273.15) / (tk - 32.18);
	return 1.004 * 6.1121 * Math.exp(17.502 * y);
}

/** Dew point temperature, K. */
function dewPoint(e: number) {
	const z = Math.log(e / (6.1121 * 1.004));
	return 273.15 + (240.97 * z) / (17.502 - z);
}

/** Viscosity of air, kg/(m s). BSL p. 23. */
function viscosity(tair: number) {
	const sigma = 3.617;
	const epsKappa = 97.0;
	const tr = tair / epsKappa;
	const omega = ((tr - 2.9) / 0.4) * -0.034 + 1.048;
	return (2.6693e-6 * Math.sqrt(M_AIR * tair)) / (sigma * sigma * omega);
}

/** Thermal conductivity of air, W/(m K). BSL p. 257. */
function thermalConductivity(tair: number) {
	return (Cp + 1.25 * R_AIR) * viscosity(tair);
}

/** Diffusivity of water vapor in air, m2/s. BSL p. 505. */
function diffusivity(tair: number, pair: number) {
	const pcrit13 = (36.4 * 218) ** (1 / 3);
	const tcrit512 = (132 * 647.3) ** (5 / 12);
	const tcrit12 = Math.sqrt(132 * 647.3);
	const mmix = Math.sqrt(1 / M_AIR + 1 / M_H2O);
	const patm = pair / 1013.25;
	return (
		((3.64e-4 * (tair / tcrit12) ** 2.334 * pcrit13 * tcrit512 * mmix) / patm) *
		1e-4
	);
}

/** Heat of evaporation, J/(kg K), for 283-313 K. Van Wylen and Sonntag, Table A.1.1. */
function evap(tair: number) {
	return ((313.15 - tair) / 30) * -71100 + 2.4073e6;
}

/** Atmospheric emissivity. Oke (2nd edition), p. 373. */
function emisAtm(tair: number, rh: number) {
	return 0.575 * (rh * esat(tair)) ** 0.143;
}

/** Estimate 2-m wind speed for all stability conditions. EPA-454/5-99-005, section 6.2.5. */
function estimateWindSpeed(
	speed: number,
	zspeed: number,
	stabilityClass: number,
	urban: boolean,
) {
	const urbanExp = [0.15, 0.15, 0.2, 0.25, 0.3, 0.3];
	const ruralExp = [0.07, 0.07, 0.1, 0.15, 0.35, 0.55];
	const exponent = (urban ? urbanExp : ruralExp)[stabilityClass - 1] as number;
	return Math.max(speed * (REF_HEIGHT / zspeed) ** exponent, MIN_SPEED);
}

/** Stability class from solar radiation and delta-T. EPA-454/5-99-005, section 6.2.5. */
function stabilityClassSrdt(
	daytime: boolean,
	speed: number,
	solar: number,
	dT: number,
) {
	const lsrdt = [
		[1, 1, 2, 4, 0, 5, 6, 0],
		[1, 2, 3, 4, 0, 5, 6, 0],
		[2, 2, 3, 4, 0, 4, 4, 0],
		[3, 3, 4, 4, 0, 0, 0, 0],
		[3, 4, 4, 4, 0, 0, 0, 0],
	];
	let i: number;
	let j: number;
	if (daytime) {
		j = solar >= 925 ? 0 : solar >= 675 ? 1 : solar >= 175 ? 2 : 3;
		i = speed >= 6 ? 4 : speed >= 5 ? 3 : speed >= 3 ? 2 : speed >= 2 ? 1 : 0;
	} else {
		j = dT >= 0 ? 6 : 5;
		i = speed >= 2.5 ? 2 : speed >= 2 ? 1 : 0;
	}
	return lsrdt[i]?.[j] as number;
}

/** Sequential day number of a Gregorian calendar date. */
function dayOfYear(year: number, month: number, day: number) {
	const begmonth = [0, 0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
	const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
	return (begmonth[month] as number) + day + (leap && month > 2 ? 1 : 0);
}

/**
 * Solar elevation (corrected for refraction) and Earth-Sun distance, using the
 * low precision formulas of the 1990 Astronomical Almanac. Nels Larson, PNNL.
 * `day` is the UT day.fraction of the month.
 */
function solarPosition(
	year: number,
	month: number,
	day: number,
	latitude: number,
	longitude: number,
) {
	if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180)
		throw new RangeError("latitude or longitude out of range");
	if (year < 1950 || year > 2049 || day < 0 || day > 33)
		throw new RangeError("date out of range (1950-2049)");

	const deltaYears = year - 2000;
	let deltaDays =
		deltaYears * 365 +
		Math.trunc(deltaYears / 4) +
		dayOfYear(year, month, Math.trunc(day));
	if (year > 2000) deltaDays += 1;
	let daysJ2000 = deltaDays - 1.5; // J2000 is 2000/01/01.5
	const centJ2000 = daysJ2000 / 36525;
	let ut = modf(day);
	daysJ2000 += ut;
	ut *= 24;

	const meanAnomaly = modf((357.528 + 0.9856003 * daysJ2000) / 360) * TWOPI;
	const meanLongitude = modf((280.46 + 0.9856474 * daysJ2000) / 360) * TWOPI;
	const meanObliquity = (23.439 - 4.0e-7 * daysJ2000) * DEG_RAD;
	const eclipticLong =
		(1.915 * Math.sin(meanAnomaly) + 0.02 * Math.sin(2 * meanAnomaly)) *
			DEG_RAD +
		meanLongitude;
	const distance =
		1.00014 -
		0.01671 * Math.cos(meanAnomaly) -
		0.00014 * Math.cos(2 * meanAnomaly);

	let apRa = Math.atan2(
		Math.cos(meanObliquity) * Math.sin(eclipticLong),
		Math.cos(eclipticLong),
	);
	if (apRa < 0) apRa += TWOPI;
	apRa = modf(apRa / TWOPI) * 24;
	const apDec = Math.asin(Math.sin(meanObliquity) * Math.sin(eclipticLong));

	let gmst0h =
		24110.54841 +
		centJ2000 * (8640184.812866 + centJ2000 * (0.093104 - centJ2000 * 6.2e-6));
	gmst0h = modf(gmst0h / 3600 / 24) * 24;
	if (gmst0h < 0) gmst0h += 24;

	let lmst = gmst0h + ut * 1.00273790934 + longitude / 15;
	lmst = modf(lmst / 24) * 24;
	if (lmst < 0) lmst += 24;

	let localHa = lmst - apRa;
	if (localHa < -12) localHa += 24;
	else if (localHa > 12) localHa -= 24;

	const lat = latitude * DEG_RAD;
	localHa = (localHa / 24) * TWOPI;

	const altitudeRad = Math.asin(
		Math.sin(apDec) * Math.sin(lat) +
			Math.cos(apDec) * Math.cos(localHa) * Math.cos(lat),
	);
	// avoid tangent overflow at altitudes of +-90 degrees
	const tanAlt =
		Math.abs(altitudeRad) < 1.57079615 ? Math.tan(altitudeRad) : 6.0e6;
	const altitude = altitudeRad * RAD_DEG;

	const pressure = 1013.25; // standard sea-level pressure, mb
	const temp = 15.0; // standard sea-level temperature, °C
	let refraction = 0;
	if (!(altitude < -1 || tanAlt === 6.0e6)) {
		refraction =
			altitude < 19.225
				? ((0.1594 + altitude * (0.0196 + 0.00002 * altitude)) * pressure) /
					((1 + altitude * (0.505 + 0.0845 * altitude)) * (273 + temp))
				: (0.00452 * (pressure / (273 + temp))) / tanAlt;
	}
	// Liljegren adds the refraction correction to match Michalsky's sunae program
	return { elevation: altitude + refraction, distance };
}
