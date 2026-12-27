import { describe, expect, it, vi } from "vitest";
import { createPublicApiClient, PublicApiError } from "./public-api";
import { createApiTopicRepository, apiTopicSlug } from "@/features/topics/api-topic-repository";

const categoryPayload = {
  id: 8,
  code: "technologie",
  name: "Technologie",
  color_hex: "#0F766E",
  sort_order: 3,
};

const topicPayload = {
  id: 42,
  title: "Accessibilité React",
  body: "Structure sémantique et navigation clavier.",
  category: categoryPayload,
  author: {
    id: 17,
    username: "public-user",
    display_name: "Membre public",
    email: "private@example.test",
  },
  created_at: "2026-12-01T10:00:00Z",
  updated_at: "2026-12-01T10:00:00Z",
  private_note: "must not pass through",
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("public API client", () => {
  it("reads the media policy without presenting an upload as implemented", async () => {
    const policy = {
      status: "not_implemented",
      image_input_formats: ["image/jpeg", "image/png", "image/webp"],
      image_output_format: "image/webp",
      image_max_bytes: 10485760,
      image_max_pixels: 24000000,
      video_input_formats: ["video/mp4", "video/webm", "video/quicktime"],
      video_output_format: "video/webm",
      video_source_max_seconds: 60,
      video_final_clip_seconds: 30,
      video_max_bytes: 104857600,
      processing_states: ["pending", "ready", "failed"],
      documented_errors: [413, 415, 422, 429],
    };
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse(policy));
    const client = createPublicApiClient("https://api.example.test/", fetcher);

    await expect(client.getMediaPolicy()).resolves.toMatchObject({
      status: "not_implemented",
      videoSourceMaxSeconds: 60,
      videoFinalClipSeconds: 30,
    });
    expect(fetcher).toHaveBeenCalledWith(
      new URL("https://api.example.test/api/v1/media/policy"),
      expect.objectContaining({ method: "GET" }),
    );
  });

  it("maps public categories and topics without forwarding credentials or extra fields", async () => {
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse([categoryPayload]))
      .mockResolvedValueOnce(jsonResponse({ items: [topicPayload], offset: 0, limit: 100 }));
    const client = createPublicApiClient("https://api.example.test/", fetcher);

    await expect(client.listCategories()).resolves.toEqual([
      { id: "8", slug: "technologie", name: "Technologie", color: "#0F766E" },
    ]);
    const topics = await client.listTopics();

    expect(topics).toHaveLength(1);
    expect(topics[0]).toEqual({
      id: "42",
      slug: "accessibilite-react-42",
      title: "Accessibilité React",
      excerpt: "Structure sémantique et navigation clavier.",
      body: "Structure sémantique et navigation clavier.",
      author: { id: "17", displayName: "Membre public" },
      category: { id: "8", slug: "technologie", name: "Technologie", color: "#0F766E" },
      publishedAt: "2026-12-01T10:00:00Z",
    });
    expect(Object.keys(topics[0].author).sort()).toEqual(["displayName", "id"]);

    for (const [url, options] of fetcher.mock.calls) {
      expect(url).toBeInstanceOf(URL);
      expect(options?.headers).toEqual({ Accept: "application/json" });
      expect(options?.cache).toBe("no-store");
    }
  });

  it("loads all topic pages rather than silently truncating the public list", async () => {
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse({ items: [topicPayload], offset: 0, limit: 1 }))
      .mockResolvedValueOnce(jsonResponse({ items: [], offset: 1, limit: 1 }));
    const client = createPublicApiClient("https://api.example.test", fetcher);

    await client.listTopics();

    expect(fetcher).toHaveBeenNthCalledWith(
      1,
      new URL("https://api.example.test/api/v1/topics?offset=0&limit=100"),
      expect.any(Object),
    );
    expect(fetcher).toHaveBeenNthCalledWith(
      2,
      new URL("https://api.example.test/api/v1/topics?offset=1&limit=100"),
      expect.any(Object),
    );
  });

  it("converts malformed responses and HTTP failures into safe API errors", async () => {
    const client = createPublicApiClient(
      "https://api.example.test",
      vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ items: "not-an-array", offset: 0, limit: 20 })),
    );
    await expect(client.listTopics()).rejects.toBeInstanceOf(PublicApiError);

    const unavailable = createPublicApiClient(
      "https://api.example.test",
      vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ detail: "private server detail" }, 503)),
    );
    await expect(unavailable.listCategories()).rejects.toMatchObject({
      name: "PublicApiError",
      status: 503,
      message: "Le service public est temporairement indisponible.",
    });
  });

  it("rejects API base URLs that could smuggle credentials or query secrets into requests", () => {
    expect(() => createPublicApiClient("https://user:pass@api.example.test/?key=example"))
      .toThrow(PublicApiError);
  });

  it("resolves a local topic slug to its API ID, then loads details and public comments", async () => {
    const commentPayload = {
      id: 51,
      topic_id: 42,
      parent_id: null,
      body: "Merci pour ces repères.",
      author: { id: 19, username: "commenter", display_name: "Auteur public" },
      created_at: "2026-12-02T10:00:00Z",
    };
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse(topicPayload))
      .mockResolvedValueOnce(jsonResponse([commentPayload]));
    const client = createPublicApiClient("https://api.example.test", fetcher);
    const repository = createApiTopicRepository(client);
    const slug = apiTopicSlug(topicPayload.title, topicPayload.id);

    await expect(repository.findBySlug(slug)).resolves.toMatchObject({
      id: "42",
      slug,
      title: "Accessibilité React",
    });
    await expect(repository.commentsFor("42")).resolves.toEqual([
      {
        id: "51",
        topicId: "42",
        author: { id: "19", displayName: "Auteur public" },
        body: "Merci pour ces repères.",
        parentId: null,
        publishedAt: "2026-12-02T10:00:00Z",
      },
    ]);

    expect(fetcher.mock.calls.map(([url]) => url)).toEqual([
      new URL("https://api.example.test/api/v1/topics/42"),
      new URL("https://api.example.test/api/v1/topics/42/comments"),
    ]);
  });

  it("preserves API 404 status for the route to render a not-found page", async () => {
    const client = createPublicApiClient(
      "https://api.example.test",
      vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ detail: "not found" }, 404)),
    );

    await expect(client.getTopic("42")).rejects.toMatchObject({
      name: "PublicApiError",
      status: 404,
    });
  });
});
