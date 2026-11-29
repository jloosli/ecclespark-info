import type { APIRoute } from "astro";

// Overrides EmDash's generated /robots.txt (no Sitemap line). The site stays
// unlisted by a rule in code, so it survives a reinstall. Keep no static
// robots.txt in public/.
export const prerender = false;

export const GET: APIRoute = () =>
	new Response("User-agent: *\nDisallow: /\n", {
		headers: { "Content-Type": "text/plain; charset=utf-8" },
	});
