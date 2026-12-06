import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import { defineConfig } from "vitest/config";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig({
	resolve: {
		tsconfigPaths: true,
	},
	test: {
		environment: "jsdom",
		coverage: {
			provider: "v8",
			include: ["src/**/*.{ts,tsx}"],
			exclude: [
				"src/main.tsx",
				"src/components/ui/atoms/**", // shadcn / Base UI primitives
				"**/api/**", // Supabase fetchers
				"**/hooks/**", // TanStack Query wrappers
				"**/types/**",
				"**/*.d.ts",
				"**/*.test.{ts,tsx}",
			],
		},
		setupFiles: ["./src/test/setup.ts"],
	},
	plugins: [react(), babel({ presets: [reactCompilerPreset()] }), tailwindcss()],
});
