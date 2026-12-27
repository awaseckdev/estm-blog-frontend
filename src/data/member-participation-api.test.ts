import { describe, expect, it, vi } from "vitest";
import {
  createMemberParticipationApi,
  ParticipationApiError,
} from "./member-participation-api";

describe("member participation API", () => {
  it("posts a topic with the member session and idempotency key", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ id: 43, title: "Nouveau sujet" }), { status: 201 }),
    );
    const api = createMemberParticipationApi("https://api.example.test", fetcher);

    await expect(api.addTopic({
      accessToken: "member-token",
      title: "Nouveau sujet",
      body: "Contenu du sujet.",
      categoryId: "8",
      idempotencyKey: "topic-request-1",
    })).resolves.toEqual({ id: "43", title: "Nouveau sujet" });

    expect(fetcher).toHaveBeenCalledWith(
      new URL("https://api.example.test/api/v1/topics"),
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Authorization: "Bearer member-token",
          "Idempotency-Key": "topic-request-1",
        }),
        body: JSON.stringify({
          title: "Nouveau sujet",
          body: "Contenu du sujet.",
          category_id: 8,
        }),
      }),
    );
  });

  it("posts a comment with the member session and idempotency key", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 201 }));
    const api = createMemberParticipationApi("https://api.example.test", fetcher);

    await api.addComment({
      accessToken: "member-token",
      topicId: "42",
      body: "Un commentaire utile.",
      idempotencyKey: "request-1",
    });

    expect(fetcher).toHaveBeenCalledWith(
      new URL("https://api.example.test/api/v1/topics/42/comments"),
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Authorization: "Bearer member-token",
          "Idempotency-Key": "request-1",
          "Content-Type": "application/json",
        }),
        body: JSON.stringify({ body: "Un commentaire utile." }),
      }),
    );
  });

  it.each([
    [401, "unauthorized"],
    [403, "forbidden"],
    [422, "validation"],
    [429, "rate-limited"],
    [409, "duplicate"],
  ] as const)("classifies HTTP %i as %s", async (status, code) => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status }));
    const api = createMemberParticipationApi("https://api.example.test", fetcher);

    await expect(api.addComment({
      accessToken: "member-token",
      topicId: "42",
      body: "Un commentaire.",
      idempotencyKey: "request-1",
    })).rejects.toMatchObject<Partial<ParticipationApiError>>({ code, status });
  });
});
