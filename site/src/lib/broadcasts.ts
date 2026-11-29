// What the public page shows of the Broadcasts, and how their times read.
// Pure: no EmDash or Astro imports, and the caller passes `now`.

export interface Broadcast {
	title: string;
	startsAt: Date;
	link: string;
	published: boolean;
}

/** A Broadcast as the page renders it, with its start in Mountain Time. */
export interface ShownBroadcast {
	title: string;
	link: string;
	/** The start as an ISO instant, for the browser's "where you are" line. */
	startsAt: string;
	/** e.g. "Sunday" */
	weekday: string;
	/** e.g. "December 6" */
	date: string;
	/** e.g. "10:00 AM" */
	time: string;
	/** "MST" or "MDT" */
	zone: string;
}

export interface BroadcastsForPage {
	/** The soonest shown Broadcast, which may already have started; null when none is shown. */
	hero: ShownBroadcast | null;
	/** The other shown Broadcasts, soonest first. */
	alsoComingUp: ShownBroadcast[];
}

const TIME_ZONE = "America/Denver";
const SHOWN_FOR_MS = 24 * 60 * 60 * 1000;

const dayFormat = new Intl.DateTimeFormat("en-US", {
	timeZone: TIME_ZONE,
	weekday: "long",
	month: "long",
	day: "numeric",
});
const timeFormat = new Intl.DateTimeFormat("en-US", {
	timeZone: TIME_ZONE,
	hour: "numeric",
	minute: "2-digit",
	timeZoneName: "short",
});

/** A published Broadcast stays shown until 24 h after it starts. */
function isShown(broadcast: Broadcast, now: Date): boolean {
	return broadcast.published && now.getTime() < broadcast.startsAt.getTime() + SHOWN_FOR_MS;
}

function part(parts: Intl.DateTimeFormatPart[], type: Intl.DateTimeFormatPartTypes): string {
	return parts.find((p) => p.type === type)?.value ?? "";
}

function toShown(broadcast: Broadcast): ShownBroadcast {
	const day = dayFormat.formatToParts(broadcast.startsAt);
	const time = timeFormat.formatToParts(broadcast.startsAt);
	return {
		title: broadcast.title,
		link: broadcast.link,
		startsAt: broadcast.startsAt.toISOString(),
		weekday: part(day, "weekday"),
		date: `${part(day, "month")} ${part(day, "day")}`,
		time: `${part(time, "hour")}:${part(time, "minute")} ${part(time, "dayPeriod")}`,
		zone: part(time, "timeZoneName"),
	};
}

export function broadcastsForPage(broadcasts: Broadcast[], now: Date): BroadcastsForPage {
	const [hero, ...rest] = broadcasts
		.filter((b) => isShown(b, now))
		.sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
	return {
		hero: hero ? toShown(hero) : null,
		alsoComingUp: rest.map(toShown),
	};
}
