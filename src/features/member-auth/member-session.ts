import "server-only";

import { cookies, headers } from "next/headers";
import { AuthApiError, createMemberAuthApi } from "@/data/member-auth-api";
import { getPublicApiBaseUrl } from "@/data/public-api";
import type { MemberProfile } from "@/domain/member";

const SESSION_COOKIE = "estm_member_session";

export type CurrentMemberResult =
  | { status: "authenticated"; profile: MemberProfile }
  | { status: "unauthenticated"; expired: boolean }
  | { status: "forbidden" | "rate-limited" | "unavailable" };

export type AuthState =
  | { status: "authenticated"; profile: MemberProfile }
  | { status: "unauthenticated" };

export async function readMemberSessionToken(): Promise<string | undefined> {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}

export async function hasMemberSessionCookie(): Promise<boolean> {
  return Boolean(await readMemberSessionToken());
}

export async function setMemberSession(token: string, expiresIn: number): Promise<void> {
  const requestHeaders = await headers();
  const forwardedProtocol = requestHeaders.get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim()
    .toLowerCase();
  const secure = process.env.NODE_ENV === "production" || forwardedProtocol === "https";

  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: expiresIn,
  });
}

export async function clearMemberSession(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function getCurrentMember(): Promise<CurrentMemberResult> {
  const token = await readMemberSessionToken();
  if (!token) return { status: "unauthenticated", expired: false };

  try {
    const profile = await createMemberAuthApi(getPublicApiBaseUrl()).getProfile(token);
    return { status: "authenticated", profile };
  } catch (error) {
    if (error instanceof AuthApiError && error.status === 401) {
      return { status: "unauthenticated", expired: true };
    }
    if (error instanceof AuthApiError && error.code === "forbidden") {
      return { status: "forbidden" };
    }
    if (error instanceof AuthApiError && error.code === "rate-limited") {
      return { status: "rate-limited" };
    }
    return { status: "unavailable" };
  }
}

export async function getAuthState(): Promise<AuthState> {
  const currentMember = await getCurrentMember();
  if (currentMember.status === "authenticated") {
    return { status: "authenticated", profile: currentMember.profile };
  }
  return { status: "unauthenticated" };
}
