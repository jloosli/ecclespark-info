// The optional "where you are" line under the hero time, for visitors outside Mountain Time.
// Pure: the browser script passes in the visitor's time zone.

const MOUNTAIN = "America/Denver";

interface WallClock {
	weekday: string;
	time: string;
	zone: string;
}

function wallClock(at: Date, timeZone: string): WallClock {
	const parts = new Intl.DateTimeFormat("en-US", {
		timeZone,
		weekday: "long",
		hour: "numeric",
		minute: "2-digit",
		timeZoneName: "short",
	}).formatToParts(at);
	const part = (type: Intl.DateTimeFormatPartTypes) =>
		parts.find((p) => p.type === type)?.value ?? "";
	return {
		weekday: part("weekday"),
		// Built from parts so AM/PM always follows a plain space (en-US may use U+202F).
		time: `${part("hour")}:${part("minute")} ${part("dayPeriod")}`,
		zone: part("timeZoneName"),
	};
}

/**
 * e.g. "11:00 AM where you are (CST)", with the weekday first when it differs from Denver's.
 * Null when the visitor's wall-clock time matches Mountain Time, or their zone is unknown.
 */
export function visitorZoneLine(startsAt: Date, visitorTimeZone: string): string | null {
	let visitor: WallClock;
	try {
		visitor = wallClock(startsAt, visitorTimeZone);
	} catch {
		return null;
	}
	const mountain = wallClock(startsAt, MOUNTAIN);
	if (visitor.time === mountain.time && visitor.weekday === mountain.weekday) return null;
	const weekday = visitor.weekday === mountain.weekday ? "" : `${visitor.weekday} `;
	return `${weekday}${visitor.time} where you are (${visitor.zone})`;
}
