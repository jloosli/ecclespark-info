// What the public page shows of the Broadcasts, and how their times read.
// Pure: no EmDash or Astro imports, and the caller passes `now`.

import { type WallClock, wallClock } from "./wall-clock";

export interface Broadcast {
	title: string;
	startsAt: Date;
	link: string;
	published: boolean;
}

/** A Broadcast as the page renders it, with its start in Mountain Time. */
export interface ShownBroadcast extends WallClock {
	title: string;
	link: string;
	/** The start as an ISO instant, for the browser's "where you are" line. */
	startsAt: string;
}

export interface BroadcastsForPage {
	/** The soonest shown Broadcast, which may already have started; null when none is shown. */
	hero: ShownBroadcast | null;
	/** The other shown Broadcasts, soonest first. */
	alsoComingUp: ShownBroadcast[];
}

const SHOWN_FOR_MS = 24 * 60 * 60 * 1000;

/** A published Broadcast stays shown until 24 h after it starts. */
function isShown(broadcast: Broadcast, now: Date): boolean {
	return broadcast.published && now.getTime() < broadcast.startsAt.getTime() + SHOWN_FOR_MS;
}

function toShown(broadcast: Broadcast): ShownBroadcast {
	return {
		title: broadcast.title,
		link: broadcast.link,
		startsAt: broadcast.startsAt.toISOString(),
		...wallClock(broadcast.startsAt),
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
