import { NextResponse } from "next/server";
import { expiredWebSessionCookie } from "@/src/server";

export async function POST() {
	const response = NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
	response.headers.append("Set-Cookie", expiredWebSessionCookie());
	return response;
}
