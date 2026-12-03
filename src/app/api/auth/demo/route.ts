import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { COOKIE_NAME, encodeSession, sessionCookieOptions } from "@/lib/session";

function cleanName(value: FormDataEntryValue | null) {
  const raw = typeof value === "string" ? value.trim() : "";
  const safe = raw.replace(/[\u0000-\u001f<>]/g, "").slice(0, 32);
  return safe.length >= 2 ? safe : "Treinador Demo";
}

export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const name = cleanName(form?.get("name") ?? null);
  const session = {
    id: `demo_${randomUUID().slice(0, 8)}`,
    name,
    demo: true,
  };

  const response = NextResponse.redirect(new URL("/app", request.url), 303);
  response.cookies.set(COOKIE_NAME, encodeSession(session), sessionCookieOptions());
  return response;
}

export async function GET(request: Request) {
  const response = NextResponse.redirect(new URL("/app", request.url), 303);
  response.cookies.set(
    COOKIE_NAME,
    encodeSession({ id: `demo_${randomUUID().slice(0, 8)}`, name: "Treinador Demo", demo: true }),
    sessionCookieOptions(),
  );
  return response;
}
