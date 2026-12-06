import { readFileSync } from "node:fs";

import { type ParseError, parse } from "jsonc-parser";
import { describe, expect, it } from "vitest";

// Wrangler's "add it on your behalf?" prompt (d1/r2/kv create) appends extra bindings with
// its own names and "remote": true. The site only reads these bindings, so anything else
// in the config is a leftover from that prompt, not a new feature.
const errors: ParseError[] = [];
const config = parse(readFileSync(new URL("./wrangler.jsonc", import.meta.url), "utf-8"), errors, {
	allowTrailingComma: true,
});

const names = (list: { binding?: string; name?: string }[] | undefined) =>
	(list ?? []).map((b) => b.binding ?? b.name);

describe("wrangler.jsonc", () => {
	it("parses", () => {
		expect(errors).toEqual([]);
	});

	it("declares exactly the bindings the site uses", () => {
		expect(names(config.d1_databases)).toEqual(["DB"]);
		expect(names(config.r2_buckets)).toEqual(["MEDIA"]);
		expect(names(config.kv_namespaces)).toEqual(["SESSION"]);
		expect(names(config.durable_objects?.bindings)).toEqual(["EMDASH_ROOMS"]);
	});

	it("points the bindings at the real resources", () => {
		expect(config.d1_databases[0]).toMatchObject({
			database_name: "ecclespark-info",
			database_id: expect.stringMatching(/^[0-9a-f-]{36}$/),
		});
		expect(config.r2_buckets[0].bucket_name).toBe("ecclespark-info-media");
		expect(config.kv_namespaces[0].id).toMatch(/^[0-9a-f]{32}$/);
	});

	it("has no binding set to use a remote resource in local dev", () => {
		expect(JSON.stringify(config)).not.toContain('"remote"');
	});
});
