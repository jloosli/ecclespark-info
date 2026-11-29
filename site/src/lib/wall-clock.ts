// How an instant reads on a wall clock, by default in the Meeting's time zone.
// Pure: no EmDash or Astro imports.

/** The Meeting's time zone; every time on the site is shown in it. */
export const MEETING_TIME_ZONE = "America/Denver";

export interface WallClock {
	/** e.g. "Sunday" */
	weekday: string;
	/** e.g. "December 6" */
	date: string;
	/** e.g. "10:00 AM" */
	time: string;
	/** e.g. "MST" or "MDT" */
	zone: string;
}

/** Throws a RangeError for an unknown time zone. */
export function wallClock(at: Date, timeZone: string = MEETING_TIME_ZONE): WallClock {
	const parts = new Intl.DateTimeFormat("en-US", {
		timeZone,
		weekday: "long",
		month: "long",
		day: "numeric",
		hour: "numeric",
		minute: "2-digit",
		timeZoneName: "short",
	}).formatToParts(at);
	const part = (type: Intl.DateTimeFormatPartTypes) =>
		parts.find((p) => p.type === type)?.value ?? "";
	return {
		weekday: part("weekday"),
		date: `${part("month")} ${part("day")}`,
		// Built from parts so AM/PM always follows a plain space (en-US may use U+202F).
		time: `${part("hour")}:${part("minute")} ${part("dayPeriod")}`,
		zone: part("timeZoneName"),
	};
}
