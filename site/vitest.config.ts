import { defineConfig } from "vitest/config";

// Plain Vitest (no Astro getViteConfig): tests cover pure modules and config files.
export default defineConfig({
	test: {
		include: ["src/**/*.test.ts", "seed/**/*.test.ts", "*.test.ts"],
	},
});
