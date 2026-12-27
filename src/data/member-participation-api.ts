import "server-only";

export type ParticipationApiErrorCode =
  | "unauthorized"
  | "forbidden"
  | "validation"
  | "rate-limited"
  | "duplicate"
  | "unavailable";

export class ParticipationApiError extends Error {
  constructor(
    readonly code: ParticipationApiErrorCode,
    readonly status?: number,
  ) {
    super("La participation n’a pas abouti.");
    this.name = "ParticipationApiError";
  }
}

function classifyStatus(status: number): ParticipationApiErrorCode {
  if (status === 401) return "unauthorized";
  if (status === 403) return "forbidden";
  if (status === 422) return "validation";
  if (status === 429) return "rate-limited";
  if (status === 409) return "duplicate";
  return "unavailable";
}

export function createMemberParticipationApi(
  baseUrl: string | undefined,
  fetcher: typeof fetch = fetch,
) {
  let base: URL;
  try {
    if (!baseUrl) throw new Error("Missing API URL");
    base = new URL(baseUrl);
  } catch {
    throw new ParticipationApiError("unavailable");
  }

  if (
    (base.protocol !== "https:" && base.protocol !== "http:")
    || base.username
    || base.password
    || base.search
    || base.hash
  ) {
    throw new ParticipationApiError("unavailable");
  }
  base.pathname = `${base.pathname.replace(/\/+$/, "")}/`;

  return {
    async addTopic(input: {
      accessToken: string;
      title: string;
      body: string;
      categoryId: string;
      idempotencyKey: string;
    }): Promise<{ id: string; title: string }> {
      if (
        !/^\d+$/.test(input.categoryId)
        || /[\r\n]/.test(input.accessToken)
        || input.idempotencyKey.length === 0
        || input.idempotencyKey.length > 100
      ) {
        throw new ParticipationApiError("unavailable");
      }

      let response: Response;
      try {
        response = await fetcher(new URL("api/v1/topics", base), {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            Authorization: `Bearer ${input.accessToken}`,
            "Idempotency-Key": input.idempotencyKey,
          },
          body: JSON.stringify({
            title: input.title,
            body: input.body,
            category_id: Number(input.categoryId),
          }),
          cache: "no-store",
          redirect: "error",
        });
      } catch {
        throw new ParticipationApiError("unavailable");
      }

      if (response.status !== 201) {
        throw new ParticipationApiError(classifyStatus(response.status), response.status);
      }
      try {
        const value = await response.json() as unknown;
        if (
          typeof value !== "object"
          || value === null
          || typeof (value as { id?: unknown }).id !== "number"
          || typeof (value as { title?: unknown }).title !== "string"
        ) {
          throw new ParticipationApiError("unavailable");
        }
        return {
          id: String((value as { id: number }).id),
          title: (value as { title: string }).title,
        };
      } catch (error) {
        if (error instanceof ParticipationApiError) throw error;
        throw new ParticipationApiError("unavailable");
      }
    },

    async addComment(input: {
      accessToken: string;
      topicId: string;
      body: string;
      idempotencyKey: string;
    }): Promise<void> {
      if (!/^\d+$/.test(input.topicId) || /[\r\n]/.test(input.accessToken)) {
        throw new ParticipationApiError("unavailable");
      }

      let response: Response;
      try {
        response = await fetcher(
          new URL(`api/v1/topics/${encodeURIComponent(input.topicId)}/comments`, base),
          {
            method: "POST",
            headers: {
              Accept: "application/json",
              "Content-Type": "application/json",
              Authorization: `Bearer ${input.accessToken}`,
              "Idempotency-Key": input.idempotencyKey,
            },
            body: JSON.stringify({ body: input.body }),
            cache: "no-store",
            redirect: "error",
          },
        );
      } catch {
        throw new ParticipationApiError("unavailable");
      }

      if (response.status === 201 || response.status === 200 || response.status === 204) return;
      throw new ParticipationApiError(classifyStatus(response.status), response.status);
    },
  };
}
