import { describe, expect, it } from "vitest";
import { GET } from "./pages/robots.txt";

describe("/robots.txt", () => {
	it("keeps every crawler out, with no Sitemap line", async () => {
		const res = await (GET as () => Response | Promise<Response>)();
		expect(res.status).toBe(200);
		expect(res.headers.get("Content-Type")).toMatch(/^text\/plain/);
		expect(await res.text()).toBe("User-agent: *\nDisallow: /\n");
	});
});
