import { NextResponse, type NextRequest } from "next/server";
import { apiRequestRefusal } from "./src/server/desktop-access.ts";
import { validWebSession, webAuthEnabled, WEB_SESSION_COOKIE } from "./src/server/web-auth.ts";

/** Protects API methods, including SSE and spending/settings routes. The one
 * streamed document route enforces the identical all-method request policy
 * inside its handler, avoiding Next's silently truncated Proxy body clone.
 * No public callback or worker bypass: legitimate self-HTTP still needs the capability. */
export function proxy(request: NextRequest) {
	const pathname = request.nextUrl.pathname;
	if (pathname === "/api/auth/login" || pathname === "/api/auth/logout" || pathname === "/login") {
		if (pathname.startsWith("/api/")) {
			const refusal = apiRequestRefusal(request);
			if (refusal) {
				return NextResponse.json({ error: refusal }, { status: 403, headers: { "Cache-Control": "no-store" } });
			}
		}
		return NextResponse.next();
	}

	if (pathname === "/api" || pathname.startsWith("/api/")) {
		const refusal = apiRequestRefusal(request);
		if (refusal) {
			return NextResponse.json({ error: refusal }, { status: 403, headers: { "Cache-Control": "no-store" } });
		}
	}

	if (!webAuthEnabled()) return NextResponse.next();
	if (validWebSession(request.cookies.get(WEB_SESSION_COOKIE)?.value)) return NextResponse.next();

	if (pathname === "/api" || pathname.startsWith("/api/")) {
		return NextResponse.json({ error: "Sign in required." }, { status: 401, headers: { "Cache-Control": "no-store" } });
	}
	const login = new URLSearchParams({ next: pathname });
	return new NextResponse(null, {
		status: 307,
		headers: {
			Location: `/login?${login.toString()}`,
			"Cache-Control": "no-store",
		},
	});
}

export const config = {
	// Protect page routes as well as APIs, including the streamed document route.
	// Static assets remain public. The streamed document handler enforces the
	// same auth policy itself because Proxy body cloning can truncate its upload.
	matcher: ["/((?!_next/static|_next/image|favicon.ico|api/plugins/[^/]+/documents/markdown/?$).*)"],
};
