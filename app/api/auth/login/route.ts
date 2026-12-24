import { NextResponse } from "next/server";
import { createWebSession, webAuthEnabled, webLoginAccepted, webSessionCookie } from "@/src/server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
	if (!webAuthEnabled()) {
		return NextResponse.json({ error: "Web sign-in is not configured." }, { status: 503, headers: { "Cache-Control": "no-store" } });
	}
	let body: unknown;
	try {
		const text = await request.text();
		if (Buffer.byteLength(text) > 4096) return NextResponse.json({ error: "Invalid sign-in request." }, { status: 400 });
		body = JSON.parse(text);
	} catch {
		return NextResponse.json({ error: "Invalid sign-in request." }, { status: 400 });
	}
	const record = body && typeof body === "object" ? body as Record<string, unknown> : {};
	if (!webLoginAccepted(record.username, record.password)) {
		return NextResponse.json({ error: "Incorrect username or password." }, { status: 401, headers: { "Cache-Control": "no-store" } });
	}
	const response = NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
	response.headers.append("Set-Cookie", webSessionCookie(createWebSession()));
	return response;
}
