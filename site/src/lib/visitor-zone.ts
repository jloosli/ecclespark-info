// The optional "where you are" line under the hero time, for visitors outside Mountain Time.
// Pure: the browser script passes in the visitor's time zone.

import { type WallClock, wallClock } from "./wall-clock";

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
	const mountain = wallClock(startsAt);
	if (visitor.time === mountain.time && visitor.weekday === mountain.weekday) return null;
	const weekday = visitor.weekday === mountain.weekday ? "" : `${visitor.weekday} `;
	return `${weekday}${visitor.time} where you are (${visitor.zone})`;
}
