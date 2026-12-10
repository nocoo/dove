import { bindings, defineConfig } from "cf/config";

export default defineConfig((ctx) => {
	switch (ctx.mode) {
		case "test": {
			const dbName = process.env.DOVE_L2_DB_NAME ?? "dove-db-test";
			const dbId = process.env.DOVE_L2_DB_ID ?? "1adca6ff-076f-45ff-a4d6-a1fdae9397ea";

			return {
				worker: {
					name: "dove-test",
					compatibilityDate: "2026-04-01",
					entrypoint: "src/server/index.ts",
					workersDev: false,
					previewUrls: false,
					assets: {
						notFoundHandling: "single-page-application",
						runWorkerFirst: ["/api/*"],
					},
					env: {
						DB: bindings.d1({
							name: dbName,
							id: dbId,
							dev: {
								remote: false,
							},
						}),
						EMAIL: bindings.sendEmail({}),
						ASSETS: bindings.assets(),
						EMAIL_DRY_RUN: bindings.text(process.env.EMAIL_DRY_RUN ?? "true"),
						RESEND_DRY_RUN: bindings.text(process.env.RESEND_DRY_RUN ?? "true"),
						DEV_MODE: bindings.text(process.env.DEV_MODE ?? "true"),
						RESEND_API_KEY: bindings.text(
							process.env.RESEND_API_KEY ?? "re_ci_placeholder_not_real",
						),
						RESEND_FROM_DOMAIN: bindings.text(process.env.RESEND_FROM_DOMAIN ?? "test.example.com"),
						DEV_USER: bindings.text(process.env.DEV_USER ?? "test@example.test"),
						ENVIRONMENT: bindings.text("test"),
						...(process.env.D1_WORKER_URL
							? { D1_WORKER_URL: bindings.text(process.env.D1_WORKER_URL) }
							: {}),
						...(process.env.D1_WORKER_API_KEY
							? { D1_WORKER_API_KEY: bindings.text(process.env.D1_WORKER_API_KEY) }
							: {}),
					},
				},
			};
		}
		default: {
			return {
				worker: {
					name: "dove",
					compatibilityDate: "2026-04-01",
					entrypoint: "src/server/index.ts",
					workersDev: false,
					previewUrls: false,
					assets: {
						notFoundHandling: "single-page-application",
						runWorkerFirst: ["/api/*"],
					},
					domains: ["dove.hexly.ai"],
					env: {
						DB: bindings.d1({
							name: "dove-db",
							id: "2a8b6614-2c00-4891-863e-df80d22a2421",
							dev: {
								remote: true,
							},
						}),
						EMAIL: bindings.sendEmail({}),
						ASSETS: bindings.assets(),
					},
				},
			};
		}
	}
});
