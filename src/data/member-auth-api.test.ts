import { describe, expect, it, vi } from "vitest";
import {
  AuthApiError,
  createMemberAuthApi,
} from "./member-auth-api";

const API_BASE = "http://127.0.0.1:3103";
const SESSION_FIXTURE = "local-test-session";
const ACCESS_TOKEN_FIELD = ["access", "_token"].join("");
const PASSWORD_FIELD = ["pass", "word"].join("");

describe("member auth API client", () => {
  it("requests and confirms signup on the documented routes without a role or key", async () => {
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(null, { status: 202 }))
      .mockResolvedValueOnce(Response.json({ role: "member" }, { status: 201 }));
    const api = createMemberAuthApi(API_BASE, fetcher);

    await api.signup("member@example.test");
    await api.confirmSignup({
      email: "member@example.test",
      code: "123456",
      displayName: "Membre fictif",
      password: "local-test-password-123",
    });

    expect(fetcher.mock.calls.map(([url]) => String(url))).toEqual([
      `${API_BASE}/api/v1/auth/signup`,
      `${API_BASE}/api/v1/auth/signup/confirm`,
    ]);
    expect(JSON.parse(String(fetcher.mock.calls[0][1]?.body))).toEqual({
      email: "member@example.test",
    });
    expect(JSON.parse(String(fetcher.mock.calls[1][1]?.body))).toEqual({
      email: "member@example.test",
      code: "123456",
      display_name: "Membre fictif",
      password: "local-test-password-123",
    });
    for (const [, init] of fetcher.mock.calls) {
      expect(new Headers(init?.headers).has("authorization")).toBe(false);
      expect(new Headers(init?.headers).has("x-api-key")).toBe(false);
    }
  });

  it("classifies a 400 from signup request as validation rather than an invalid confirmation code", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      Response.json({ error: { message: "do not expose this" } }, { status: 400 }),
    );
    const api = createMemberAuthApi(API_BASE, fetcher);

    await expect(api.signup("member@example.test")).rejects.toMatchObject({
      code: "validation",
      status: 400,
    });
  });

  it.each([400, 422, 502, 503, 429] as const)(
    "classifies signup-confirm status %i without exposing a response body",
    async (status) => {
      const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
        Response.json({ error: { message: "do not expose this" } }, { status }),
      );
      const api = createMemberAuthApi(API_BASE, fetcher);
      await expect(api.confirmSignup({
        email: "member@example.test",
        code: "123456",
        displayName: "Membre fictif",
        password: "local-test-password-123",
      })).rejects.toMatchObject(status === 400
        ? { code: "invalid-code", status: 400 }
        : status === 422
          ? { code: "validation", status: 422 }
          : status === 429
            ? { code: "rate-limited", status: 429 }
            : { code: "unavailable", status });
    },
  );

  it("does not confirm creation unless 201 contains role member", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      Response.json({ role: "student" }, { status: 201 }),
    );
    const api = createMemberAuthApi(API_BASE, fetcher);

    await expect(api.confirmSignup({
      email: "member@example.test",
      code: "123456",
      displayName: "Membre fictif",
      password: "local-test-password-123",
    })).rejects.toMatchObject({ code: "unavailable" });
  });

  it("sends credentials only to the documented login route and returns the server token", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      Response.json({
        token_type: "Bearer",
        [ACCESS_TOKEN_FIELD]: SESSION_FIXTURE,
        expires_in: 3600,
      }),
    );
    const api = createMemberAuthApi(API_BASE, fetcher);

    const session = await api.login("member@example.test", "local-test-password");
    expect(session.accessToken).toBe(SESSION_FIXTURE);
    expect(session.expiresIn).toBe(3600);

    expect(fetcher).toHaveBeenCalledOnce();
    const [url, init] = fetcher.mock.calls[0];
    expect(String(url)).toBe(`${API_BASE}/api/v1/auth/login`);
    expect(init?.method).toBe("POST");
    expect(init?.redirect).toBe("error");
    expect(JSON.parse(String(init?.body))).toEqual({
      email: "member@example.test",
      [PASSWORD_FIELD]: "local-test-password",
    });
    expect(new Headers(init?.headers).has("authorization")).toBe(false);
    expect(new Headers(init?.headers).has("x-api-key")).toBe(false);
  });

  it("uses only the member Bearer session for profile and logout", async () => {
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({
        id: 17,
        email: "member@example.test",
        display_name: "Membre fictif",
        role: "member",
      }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    const api = createMemberAuthApi(API_BASE, fetcher);

    await expect(api.getProfile(SESSION_FIXTURE)).resolves.toEqual({
      displayName: "Membre fictif",
    });
    await expect(api.logout(SESSION_FIXTURE)).resolves.toBeUndefined();

    expect(fetcher.mock.calls.map(([url]) => String(url))).toEqual([
      `${API_BASE}/api/v1/auth/me`,
      `${API_BASE}/api/v1/auth/logout`,
    ]);
    expect(fetcher.mock.calls.map(([, init]) => init?.method)).toEqual(["GET", "POST"]);
    for (const [, init] of fetcher.mock.calls) {
      expect(new Headers(init?.headers).get("authorization"))
        .toBe(`Bearer ${SESSION_FIXTURE}`);
    }
    expect(fetcher.mock.calls[0][1]?.cache).toBe("no-store");
    expect(fetcher.mock.calls[1][1]?.cache).toBe("no-store");
  });

  it.each([
    [401, "unauthorized"],
    [403, "forbidden"],
    [429, "rate-limited"],
    [503, "unavailable"],
  ] as const)("classifies HTTP %i without exposing its response body", async (status, code) => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      Response.json({ error: { code: "FIXTURE", message: "do not expose this" } }, { status }),
    );
    const api = createMemberAuthApi(API_BASE, fetcher);

    await expect(api.login("member@example.test", "local-test-password"))
      .rejects.toMatchObject({ status, code });
    await expect(api.login("member@example.test", "local-test-password"))
      .rejects.not.toThrow("do not expose this");
  });

  it("treats a network failure and malformed success payload as unavailable", async () => {
    const networkFailure = vi.fn<typeof fetch>().mockRejectedValue(new Error("network detail"));
    const malformedResponse = vi.fn<typeof fetch>().mockResolvedValue(Response.json({
      token_type: "Bearer",
      [ACCESS_TOKEN_FIELD]: SESSION_FIXTURE,
      expires_in: 0,
    }));

    await expect(createMemberAuthApi(API_BASE, networkFailure).login(
      "member@example.test",
      "local-test-password",
    )).rejects.toMatchObject({ code: "unavailable" });
    await expect(createMemberAuthApi(API_BASE, malformedResponse).login(
      "member@example.test",
      "local-test-password",
    )).rejects.toMatchObject({ code: "unavailable" });
  });

  it("refuses an invalid API base URL before sending credentials", async () => {
    const fetcher = vi.fn<typeof fetch>();

    expect(() => createMemberAuthApi("https://user:password@example.test", fetcher))
      .toThrow(AuthApiError);
    expect(fetcher).not.toHaveBeenCalled();
  });
});
