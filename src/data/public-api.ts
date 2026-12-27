import type { Category, Comment, MediaPolicy, PublicUser, Topic } from "@/domain/blog";

const TOPICS_PAGE_SIZE = 100;
const HEX_COLOR_PATTERN = /^#(?:[\da-f]{3}|[\da-f]{6}|[\da-f]{8})$/i;

type JsonRecord = Record<string, unknown>;

export class PublicApiError extends Error {
  constructor(
    message = "Le service public est temporairement indisponible.",
    readonly status?: number,
  ) {
    super(message);
    this.name = "PublicApiError";
  }
}

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requiredString(record: JsonRecord, key: string): string {
  const value = record[key];
  if (typeof value !== "string" || value.trim() === "") {
    throw new PublicApiError();
  }
  return value;
}

function requiredInteger(record: JsonRecord, key: string): number {
  const value = record[key];
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
    throw new PublicApiError();
  }
  return value;
}

function stringArray(record: JsonRecord, key: string): string[] {
  const value = record[key];
  if (!Array.isArray(value) || !value.every((item) => typeof item === "string")) {
    throw new PublicApiError();
  }
  return value;
}

function integerArray(record: JsonRecord, key: string): number[] {
  const value = record[key];
  if (!Array.isArray(value) || !value.every((item) => typeof item === "number" && Number.isInteger(item))) {
    throw new PublicApiError();
  }
  return value;
}

function parseMediaPolicy(value: unknown): MediaPolicy {
  if (!isRecord(value)) throw new PublicApiError();
  return {
    status: requiredString(value, "status"),
    imageInputFormats: stringArray(value, "image_input_formats"),
    imageOutputFormat: requiredString(value, "image_output_format"),
    imageMaxBytes: requiredInteger(value, "image_max_bytes"),
    imageMaxPixels: requiredInteger(value, "image_max_pixels"),
    videoInputFormats: stringArray(value, "video_input_formats"),
    videoOutputFormat: requiredString(value, "video_output_format"),
    videoSourceMaxSeconds: requiredInteger(value, "video_source_max_seconds"),
    videoFinalClipSeconds: requiredInteger(value, "video_final_clip_seconds"),
    videoMaxBytes: requiredInteger(value, "video_max_bytes"),
    processingStates: stringArray(value, "processing_states"),
    documentedErrors: integerArray(value, "documented_errors"),
  };
}

function parseCategory(value: unknown): Category {
  if (!isRecord(value)) throw new PublicApiError();

  const id = requiredInteger(value, "id");
  const name = requiredString(value, "name");
  const code = requiredString(value, "code");
  const color = requiredString(value, "color_hex");
  if (!HEX_COLOR_PATTERN.test(color)) throw new PublicApiError();

  return { id: String(id), slug: code, name, color };
}

function parseAuthor(value: unknown): PublicUser {
  if (!isRecord(value)) throw new PublicApiError();
  return {
    id: String(requiredInteger(value, "id")),
    displayName: requiredString(value, "display_name"),
  };
}

function slugPart(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function apiTopicSlug(title: string, id: number | string): string {
  return `${slugPart(title) || "sujet"}-${id}`;
}

function excerptFrom(body: string): string {
  const normalized = body.trim().replace(/\s+/g, " ");
  if (normalized.length <= 180) return normalized;
  return `${normalized.slice(0, 177).trimEnd()}…`;
}

function parseTopic(value: unknown): Topic {
  if (!isRecord(value)) throw new PublicApiError();

  const id = requiredInteger(value, "id");
  const title = requiredString(value, "title");
  const body = requiredString(value, "body");
  const publishedAt = requiredString(value, "created_at");

  return {
    id: String(id),
    slug: apiTopicSlug(title, id),
    title,
    excerpt: excerptFrom(body),
    body,
    author: parseAuthor(value.author),
    category: parseCategory(value.category),
    publishedAt,
  };
}

function parseComment(value: unknown): Comment {
  if (!isRecord(value)) throw new PublicApiError();
  const parentId = value.parent_id;
  if (parentId !== null && (typeof parentId !== "number" || !Number.isInteger(parentId) || parentId < 0)) {
    throw new PublicApiError();
  }

  return {
    id: String(requiredInteger(value, "id")),
    topicId: String(requiredInteger(value, "topic_id")),
    author: parseAuthor(value.author),
    body: requiredString(value, "body"),
    parentId: parentId === null ? null : String(parentId),
    publishedAt: requiredString(value, "created_at"),
  };
}

function parseTopicPage(value: unknown): { items: Topic[]; offset: number; limit: number } {
  if (!isRecord(value) || !Array.isArray(value.items)) throw new PublicApiError();
  const offset = requiredInteger(value, "offset");
  const limit = requiredInteger(value, "limit");
  if (limit === 0) throw new PublicApiError();

  return { items: value.items.map(parseTopic), offset, limit };
}

function parseArray<T>(value: unknown, parser: (item: unknown) => T): T[] {
  if (!Array.isArray(value)) throw new PublicApiError();
  return value.map(parser);
}

export type PublicApiClient = ReturnType<typeof createPublicApiClient>;

export function createPublicApiClient(baseUrl: string, fetcher: typeof fetch = fetch) {
  let base: URL;
  try {
    base = new URL(baseUrl);
  } catch {
    throw new PublicApiError("La configuration du service public est invalide.");
  }
  if (
    (base.protocol !== "https:" && base.protocol !== "http:")
    || base.username
    || base.password
    || base.search
    || base.hash
  ) {
    throw new PublicApiError("La configuration du service public est invalide.");
  }
  base.pathname = `${base.pathname.replace(/\/+$/, "")}/`;

  async function getJson(path: string): Promise<unknown> {
    const url = new URL(path.replace(/^\/+/, ""), base);
    let response: Response;
    try {
      response = await fetcher(url, {
        method: "GET",
        headers: { Accept: "application/json" },
        cache: "no-store",
      });
    } catch {
      throw new PublicApiError();
    }

    if (!response.ok) throw new PublicApiError(undefined, response.status);
    try {
      return await response.json() as unknown;
    } catch {
      throw new PublicApiError();
    }
  }

  return {
    async getMediaPolicy(): Promise<MediaPolicy> {
      return parseMediaPolicy(await getJson("api/v1/media/policy"));
    },

    async listCategories(): Promise<Category[]> {
      return parseArray(await getJson("api/v1/categories"), parseCategory);
    },

    async listTopics(): Promise<Topic[]> {
      const topics: Topic[] = [];
      let offset = 0;

      while (true) {
        const page = parseTopicPage(await getJson(
          `api/v1/topics?offset=${offset}&limit=${TOPICS_PAGE_SIZE}`,
        ));
        if (page.offset !== offset) throw new PublicApiError();
        topics.push(...page.items);
        if (page.items.length === 0 || page.items.length < page.limit) break;
        const nextOffset = offset + page.items.length;
        if (nextOffset <= offset) throw new PublicApiError();
        offset = nextOffset;
      }

      return topics;
    },

    async getTopic(id: string): Promise<Topic> {
      if (!/^\d+$/.test(id)) throw new PublicApiError();
      return parseTopic(await getJson(`api/v1/topics/${encodeURIComponent(id)}`));
    },

    async getComments(topicId: string): Promise<Comment[]> {
      if (!/^\d+$/.test(topicId)) throw new PublicApiError();
      return parseArray(
        await getJson(`api/v1/topics/${encodeURIComponent(topicId)}/comments`),
        parseComment,
      );
    },
  };
}

export function getPublicApiBaseUrl(): string | undefined {
  const configuredUrl = process.env.ESTM_BLOG_API_URL?.trim();
  return configuredUrl || undefined;
}
