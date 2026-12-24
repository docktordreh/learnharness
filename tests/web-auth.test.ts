import assert from "node:assert/strict";
import { describe, it } from "node:test";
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
});
