import { resolve } from "node:path";

import { cloudflare } from "@cloudflare/vite-plugin";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

import pkg from "./package.json" with { type: "json" };

const persistPath = process.env.CF_PERSIST_TO;

export default defineConfig({
	plugins: [
		react(),
		cloudflare({
			...(persistPath ? { persistState: { path: persistPath } } : {}),
		}),
	],
	publicDir: "src/client/public",
	server: {
		host: "127.0.0.1",
		port: 7034,
	},
	define: {
		__APP_VERSION__: JSON.stringify(pkg.version),
	},
	resolve: {
		alias: {
			"@": resolve(import.meta.dirname, "src"),
		},
	},
});
