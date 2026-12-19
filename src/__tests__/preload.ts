import { mock } from "bun:test";

import { EmailMessage } from "./mocks/cloudflare-email";

mock.module("cloudflare:email", () => ({
	EmailMessage,
}));
