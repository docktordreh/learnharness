import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { NextRequest } from "next/server";
import { proxy } from "../proxy.ts";
import {
	createWebSession,
	expiredWebSessionCookie,
	validWebSession,
	webAuthEnabled,
	webLoginAccepted,
	webAuthRequestRefusal,
	webSessionCookie,
} from "../src/server/web-auth.ts";

const now = 1_800_000_000_000;
const env = {
	LH_WEB_AUTH_USERNAME: "learnharness",
	LH_WEB_AUTH_PASSWORD: "a-very-long-test-password",
	LH_WEB_AUTH_SECRET: "test-session-secret-with-at-least-32-characters",
};

describe("single-account web authentication", () => {
	it("is disabled only when every web-auth setting is absent", () => {
		assert.equal(webAuthEnabled({}), false);
		assert.throws(() => webAuthEnabled({ LH_WEB_AUTH_USERNAME: "learnharness" }));
		assert.equal(webAuthEnabled(env), true);
	});

	it("compares the configured username and password and rejects malformed input", () => {
		assert.equal(webLoginAccepted("learnharness", "a-very-long-test-password", env), true);
		assert.equal(webLoginAccepted("other", "a-very-long-test-password", env), false);
		assert.equal(webLoginAccepted("learnharness", "wrong", env), false);
		assert.equal(webLoginAccepted(undefined, undefined, env), false);
	});

	it("signs a time-limited cookie and rejects tampering or expiry", () => {
		const token = createWebSession(now, env);
		assert.equal(validWebSession(token, now, env), true);
		assert.equal(validWebSession(`${token.slice(0, -1)}x`, now, env), false);
		assert.equal(validWebSession(token, now + 8 * 60 * 60 * 1000, env), false);
		assert.equal(validWebSession(token, now, { ...env, LH_WEB_AUTH_SECRET: "different-session-secret-with-at-least-32" }), false);
	});

	it("sets secure, HTTP-only, same-site cookies and clears them on logout", () => {
		const token = createWebSession(now, env);
		assert.match(webSessionCookie(token), /HttpOnly; SameSite=Lax; Max-Age=28800; Secure$/);
		assert.match(expiredWebSessionCookie(), /Max-Age=0; Secure$/);
	});

	it("protects the body-stream route using its incoming session cookie", () => {
		const token = createWebSession(Date.now(), env);
		assert.equal(webAuthRequestRefusal(new Request("https://learnharness.example.test/upload"), env), "Sign in required.");
		assert.equal(webAuthRequestRefusal(new Request("https://learnharness.example.test/upload", {
			headers: { cookie: `other=x; lh_web_session=${token}` },
		}), env), undefined);
	});

	it("redirects protected pages to an absolute HTTPS-safe login location", () => {
		const names = ["LH_WEB_AUTH_USERNAME", "LH_WEB_AUTH_PASSWORD", "LH_WEB_AUTH_SECRET"] as const;
		const previous = names.map((name) => process.env[name]);
		try {
			for (const [name, value] of names.map((name) => [name, env[name]] as const)) process.env[name] = value;
			const response = proxy(new NextRequest("https://learnharness.example.test/settings"));
			assert.equal(response?.status, 307);
			assert.equal(response?.headers.get("location"), "https://learnharness.example.test/login?next=%2Fsettings");
		} finally {
			for (const [index, name] of names.entries()) {
				if (previous[index] === undefined) delete process.env[name];
				else process.env[name] = previous[index];
			}
		}
	});
});
