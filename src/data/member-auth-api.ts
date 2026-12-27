import "server-only";

import type { MemberProfile } from "@/domain/member";

export type AuthApiErrorCode =
  | "unauthorized"
  | "forbidden"
  | "rate-limited"
  | "validation"
  | "invalid-code"
  | "unavailable";

export class AuthApiError extends Error {
  constructor(
    readonly code: AuthApiErrorCode,
    readonly status?: number,
  ) {
    super("La requête d’authentification n’a pas abouti.");
    this.name = "AuthApiError";
  }
}

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requiredString(record: JsonRecord, key: string): string {
  const value = record[key];
  if (typeof value !== "string" || value.trim() === "") {
    throw new AuthApiError("unavailable");
  }
  return value;
}

function classifyStatus(status: number, path?: string): AuthApiErrorCode {
  if (status === 401) return "unauthorized";
  if (status === 403) return "forbidden";
  if (status === 429) return "rate-limited";
  if (status === 400) return path === "api/v1/auth/signup" ? "validation" : "invalid-code";
  if (status === 422) return "validation";
  return "unavailable";
}

function parseTokenResponse(value: unknown): { accessToken: string; expiresIn: number } {
  if (!isRecord(value)) throw new AuthApiError("unavailable");

  const bearer = requiredString(value, "access_token");
  const tokenType = value.token_type;
  const expiresIn = value.expires_in;
  if (
    (tokenType !== undefined && (typeof tokenType !== "string" || tokenType.toLowerCase() !== "bearer"))
    || typeof expiresIn !== "number"
    || !Number.isSafeInteger(expiresIn)
    || expiresIn <= 0
    || /[\r\n]/.test(bearer)
  ) {
    throw new AuthApiError("unavailable");
  }

  return { accessToken: bearer, expiresIn };
}

function parseProfile(value: unknown): MemberProfile {
  if (!isRecord(value)) throw new AuthApiError("unavailable");

  const id = value.id;
  const role = value.role;
  if (
    typeof id !== "number"
    || !Number.isSafeInteger(id)
    || id <= 0
    || (role !== "member" && role !== "student" && role !== "super_admin")
  ) {
    throw new AuthApiError("unavailable");
  }
  requiredString(value, "email");

  return { displayName: requiredString(value, "display_name") };
}

export function createMemberAuthApi(baseUrl: string | undefined, fetcher: typeof fetch = fetch) {
  let base: URL;
  try {
    if (!baseUrl) throw new Error("Missing API URL");
    base = new URL(baseUrl);
  } catch {
    throw new AuthApiError("unavailable");
  }

  if (
    (base.protocol !== "https:" && base.protocol !== "http:")
    || base.username
    || base.password
    || base.search
    || base.hash
  ) {
    throw new AuthApiError("unavailable");
  }
  base.pathname = `${base.pathname.replace(/\/+$/, "")}/`;

  async function request(
    path:
      | "api/v1/auth/login"
      | "api/v1/auth/me"
      | "api/v1/auth/logout"
      | "api/v1/auth/signup"
      | "api/v1/auth/signup/confirm",
    init: RequestInit,
    expectedStatus: number,
  ): Promise<Response> {
    let response: Response;
    try {
      response = await fetcher(new URL(path, base), {
        ...init,
        cache: "no-store",
        redirect: "error",
      });
    } catch {
      throw new AuthApiError("unavailable");
    }

    if (response.status !== expectedStatus) {
      throw new AuthApiError(classifyStatus(response.status, path), response.status);
    }
    return response;
  }

  return {
    async signup(email: string): Promise<void> {
      await request(
        "api/v1/auth/signup",
        {
          method: "POST",
          headers: { Accept: "application/json", "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        },
        202,
      );
    },

    async confirmSignup(input: {
      email: string;
      code: string;
      displayName: string;
      password: string;
    }): Promise<void> {
      const response = await request(
        "api/v1/auth/signup/confirm",
        {
          method: "POST",
          headers: { Accept: "application/json", "Content-Type": "application/json" },
          body: JSON.stringify({
            email: input.email,
            code: input.code,
            display_name: input.displayName,
            password: input.password,
          }),
        },
        201,
      );
      try {
        const value = await response.json() as unknown;
        if (!isRecord(value) || value.role !== "member") {
          throw new AuthApiError("unavailable");
        }
      } catch (error) {
        if (error instanceof AuthApiError) throw error;
        throw new AuthApiError("unavailable");
      }
    },

    async login(email: string, password: string): Promise<{ accessToken: string; expiresIn: number }> {
      const response = await request(
        "api/v1/auth/login",
        {
          method: "POST",
          headers: { Accept: "application/json", "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        },
        200,
      );
      try {
        return parseTokenResponse(await response.json() as unknown);
      } catch (error) {
        if (error instanceof AuthApiError) throw error;
        throw new AuthApiError("unavailable");
      }
    },

    async getProfile(accessToken: string): Promise<MemberProfile> {
      const response = await request(
        "api/v1/auth/me",
        {
          method: "GET",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
        },
        200,
      );
      try {
        return parseProfile(await response.json() as unknown);
      } catch (error) {
        if (error instanceof AuthApiError) throw error;
        throw new AuthApiError("unavailable");
      }
    },

    async logout(accessToken: string): Promise<void> {
      await request(
        "api/v1/auth/logout",
        {
          method: "POST",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
        },
        204,
      );
    },
  };
}
