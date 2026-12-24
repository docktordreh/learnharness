import { createHmac, timingSafeEqual } from "node:crypto";

export const WEB_SESSION_COOKIE = "lh_web_session";
const SESSION_SECONDS = 60 * 60 * 8;

type WebAuthEnv = Record<string, string | undefined>;

function config(env: WebAuthEnv) {
	const username = env.LH_WEB_AUTH_USERNAME;
	const password = env.LH_WEB_AUTH_PASSWORD;
	const secret = env.LH_WEB_AUTH_SECRET;
	const configured = [username, password, secret].some((value) => value !== undefined);
	if (!configured) return undefined;
	if (!username || username.length > 128 || !password || password.length < 16 || !secret || secret.length < 32) {
		throw new Error("Web authentication is incompletely or weakly configured.");
	}
	return { username, password, secret };
}

function equalText(actual: string, expected: string): boolean {
	const left = Buffer.from(actual);
	const right = Buffer.from(expected);
	return left.length === right.length && timingSafeEqual(left, right);
}

function signature(expiry: string, secret: string): string {
	return createHmac("sha256", secret).update(`v1.${expiry}`).digest("base64url");
}

export function webAuthEnabled(env: WebAuthEnv = process.env): boolean {
	return config(env) !== undefined;
}

export function webLoginAccepted(username: unknown, password: unknown, env: WebAuthEnv = process.env): boolean {
	const settings = config(env);
	if (!settings || typeof username !== "string" || typeof password !== "string") return false;
	return equalText(username, settings.username) && equalText(password, settings.password);
}

export function createWebSession(now = Date.now(), env: WebAuthEnv = process.env): string {
	const settings = config(env);
	if (!settings) throw new Error("Web authentication is not configured.");
	const expiry = String(Math.floor(now / 1000) + SESSION_SECONDS);
	return `v1.${expiry}.${signature(expiry, settings.secret)}`;
}

export function validWebSession(token: string | undefined, now = Date.now(), env: WebAuthEnv = process.env): boolean {
	const settings = config(env);
	if (!settings || !token) return false;
	const match = /^v1\.(\d{10})\.([A-Za-z0-9_-]{43})$/.exec(token);
	if (!match) return false;
	const expiryText = match[1];
	const suppliedSignature = match[2];
	if (!expiryText || !suppliedSignature) return false;
	const expiry = Number(expiryText);
	const current = Math.floor(now / 1000);
	if (!Number.isSafeInteger(expiry) || expiry <= current || expiry > current + SESSION_SECONDS) return false;
	return equalText(suppliedSignature, signature(expiryText, settings.secret));
}

export function webAuthRequestRefusal(request: Request, env: WebAuthEnv = process.env): string | undefined {
	if (!webAuthEnabled(env)) return;
	const cookie = request.headers.get("cookie") ?? "";
	const token = cookie.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${WEB_SESSION_COOKIE}=`))?.slice(WEB_SESSION_COOKIE.length + 1);
	return validWebSession(token, Date.now(), env) ? undefined : "Sign in required.";
}

export function webSessionCookie(token: string, secure = true): string {
	return `${WEB_SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_SECONDS}${secure ? "; Secure" : ""}`;
}

export function expiredWebSessionCookie(secure = true): string {
	return `${WEB_SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure ? "; Secure" : ""}`;
}
