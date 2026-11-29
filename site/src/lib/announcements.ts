// Which Announcements the public page shows, and in what order.
// Pure: no EmDash or Astro imports, and the caller passes `now`.

/** An Announcement as loaded from EmDash. `Body` is whatever the page renders (Portable Text). */
export interface Announcement<Body> {
	body: Body;
	/** When the Announcement stops being shown; null shows it until it is unpublished. */
	showUntil: Date | null;
	publishedAt: Date | null;
	published: boolean;
}

/** A published Announcement is shown while `show_until` is empty or still ahead. */
function isShown(announcement: Announcement<unknown>, now: Date): boolean {
	return (
		announcement.published &&
		(announcement.showUntil === null || now.getTime() < announcement.showUntil.getTime())
	);
}

/** The bodies of the shown Announcements, newest first. */
export function announcementsForPage<Body>(announcements: Announcement<Body>[], now: Date): Body[] {
	return announcements
		.filter((a) => isShown(a, now))
		.sort((a, b) => (b.publishedAt?.getTime() ?? 0) - (a.publishedAt?.getTime() ?? 0))
		.map((a) => a.body);
}
