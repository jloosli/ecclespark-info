/** The parts of EmDash's site settings that the header shows. */
export interface SiteIdentitySettings {
	title?: string;
	tagline?: string;
}

const DEFAULT_SITE_TITLE = "Eccles Park Ward Information";
const DEFAULT_SITE_TAGLINE = "The Church of Jesus Christ of Latter-day Saints";

/** The site title and tagline from Settings, falling back to the seed's values when unset or blank. */
export function siteIdentity(settings?: SiteIdentitySettings) {
	return {
		siteTitle: settings?.title?.trim() || DEFAULT_SITE_TITLE,
		siteTagline: settings?.tagline?.trim() || DEFAULT_SITE_TAGLINE,
	};
}
