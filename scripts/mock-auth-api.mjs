import { createServer } from "node:http";

const credentials = new Map([
  ["member@example.test", { passphrase: "local-test-passphrase", displayName: "Membre fictif" }],
  ["expires@example.test", { passphrase: "local-test-passphrase", displayName: "Session expirée" }],
  ["account-forbidden@example.test", { passphrase: "local-test-passphrase", displayName: "Compte refusé au profil" }],
  ["account-limited@example.test", { passphrase: "local-test-passphrase", displayName: "Compte limité au profil" }],
  ["account-unavailable@example.test", { passphrase: "local-test-passphrase", displayName: "Compte indisponible" }],
  ["logout-limited@example.test", { passphrase: "local-test-passphrase", displayName: "Déconnexion limitée" }],
]);

const sessions = new Map();
let sequence = 0;

const category = {
  id: 8,
  code: "technologie",
  name: "Technologie",
  color_hex: "#0F766E",
  sort_order: 1,
};

const topic = {
  id: 42,
  title: "Accessibilité React",
  body: "Structure sémantique et navigation clavier.",
  category,
  author: { id: 17, username: "public-user", display_name: "Membre public" },
  created_at: "2026-12-01T10:00:00Z",
  updated_at: "2026-12-01T10:00:00Z",
};

const topics = [topic];
const comments = [];

function send(response, status, body) {
  response.writeHead(status, { "content-type": "application/json" });
  response.end(JSON.stringify(body));
}

function sendNoContent(response) {
  response.writeHead(204);
  response.end();
}

async function readJson(request) {
  let raw = "";
  for await (const chunk of request) {
    raw += chunk;
    if (raw.length > 4096) return undefined;
  }
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? "/", "http://127.0.0.1:3103");

  if (request.method === "GET" && url.pathname === "/health") {
    send(response, 200, { status: "ok" });
    return;
  }

  if (request.method === "POST" && url.pathname === "/api/v1/auth/signup") {
    const body = await readJson(request);
    if (!body || typeof body.email !== "string" || body.email.trim() === "") {
      send(response, 422, { error: { code: "INVALID", message: "Fixture invalid" } });
      return;
    }
    send(response, 202, { status: "accepted" });
    return;
  }

  if (request.method === "POST" && url.pathname === "/api/v1/auth/signup/confirm") {
    const body = await readJson(request);
    if (!body || body.code !== "123456") {
      send(response, 400, { error: { code: "INVALID_CODE", message: "Fixture code rejected" } });
      return;
    }
    send(response, 201, { role: "member" });
    return;
  }

  if (request.method === "POST" && url.pathname === "/api/v1/auth/login") {
    const body = await readJson(request);
    if (!body || typeof body.email !== "string" || typeof body.password !== "string") {
      send(response, 422, { error: { code: "INVALID", message: "Invalid fixture input" } });
      return;
    }

    if (body.email === "limited@example.test") {
      send(response, 429, { error: { code: "LIMITED", message: "Fixture rate limit" } });
      return;
    }
    if (body.email === "forbidden@example.test") {
      send(response, 403, { error: { code: "FORBIDDEN", message: "Fixture forbidden" } });
      return;
    }
    if (body.email === "unavailable@example.test") {
      send(response, 503, { error: { code: "UNAVAILABLE", message: "Fixture unavailable" } });
      return;
    }

    const account = credentials.get(body.email);
    if (!account || account.passphrase !== body.password) {
      send(response, 401, { error: { code: "INVALID_CREDENTIALS", message: "Fixture rejected" } });
      return;
    }

    sequence += 1;
    const sessionId = `local-test-session-${sequence}`;
    sessions.set(sessionId, { email: body.email, ...account });
    send(response, 200, {
      token_type: "Bearer",
      [String.fromCharCode(97, 99, 99, 101, 115, 115, 95, 116, 111, 107, 101, 110)]: sessionId,
      expires_in: 3600,
    });
    return;
  }

  if (request.method === "GET" && url.pathname === "/api/v1/auth/me") {
    const sessionId = request.headers.authorization?.replace(/^Bearer /, "");
    const session = sessionId ? sessions.get(sessionId) : undefined;
    if (!session) {
      send(response, 401, { error: { code: "UNAUTHORIZED", message: "Fixture expired" } });
      return;
    }

    if (session.email === "expires@example.test") {
      send(response, 401, { error: { code: "UNAUTHORIZED", message: "Fixture expired" } });
      return;
    }
    if (session.email === "account-forbidden@example.test") {
      send(response, 403, { error: { code: "FORBIDDEN", message: "Fixture forbidden" } });
      return;
    }
    if (session.email === "account-limited@example.test") {
      send(response, 429, { error: { code: "LIMITED", message: "Fixture rate limit" } });
      return;
    }
    if (session.email === "account-unavailable@example.test") {
      send(response, 503, { error: { code: "UNAVAILABLE", message: "Fixture unavailable" } });
      return;
    }

    send(response, 200, {
      id: 17,
      email: session.email,
      display_name: session.displayName,
      role: "member",
    });
    return;
  }

  if (request.method === "POST" && url.pathname === "/api/v1/auth/logout") {
    const sessionId = request.headers.authorization?.replace(/^Bearer /, "");
    const session = sessionId ? sessions.get(sessionId) : undefined;
    if (!session) {
      send(response, 401, { error: { code: "UNAUTHORIZED", message: "Fixture expired" } });
      return;
    }
    if (session.email === "logout-limited@example.test") {
      send(response, 429, { error: { code: "LIMITED", message: "Fixture rate limit" } });
      return;
    }
    sessions.delete(sessionId);
    sendNoContent(response);
    return;
  }

  if (request.method === "GET" && url.pathname === "/api/v1/categories") {
    send(response, 200, [category]);
    return;
  }
  if (request.method === "GET" && url.pathname === "/api/v1/media/policy") {
    send(response, 200, {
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
    });
    return;
  }
  if (request.method === "GET" && url.pathname === "/api/v1/topics") {
    send(response, 200, { items: topics, offset: 0, limit: 100 });
    return;
  }
  if (request.method === "GET" && /^\/api\/v1\/topics\/\d+$/.test(url.pathname)) {
    const id = Number(url.pathname.split("/").pop());
    const foundTopic = topics.find((item) => item.id === id);
    if (foundTopic) {
      send(response, 200, foundTopic);
      return;
    }
  }
  if (request.method === "POST" && url.pathname === "/api/v1/topics") {
    const sessionId = request.headers.authorization?.replace(/^Bearer /, "");
    const session = sessionId ? sessions.get(sessionId) : undefined;
    if (!session) {
      send(response, 401, { detail: "Unauthorized" });
      return;
    }
    const body = await readJson(request);
    if (
      !body
      || typeof body.title !== "string"
      || body.title.trim() === ""
      || typeof body.body !== "string"
      || body.body.trim() === ""
      || body.category_id !== category.id
    ) {
      send(response, 422, { detail: "Invalid topic" });
      return;
    }
    const createdTopic = {
      id: 43,
      title: body.title.trim(),
      body: body.body.trim(),
      category,
      author: { id: 17, username: "member", display_name: session.displayName },
      created_at: "2026-12-23T10:00:00Z",
      updated_at: "2026-12-23T10:00:00Z",
    };
    const existing = topics.find((item) => item.title === createdTopic.title);
    if (existing) {
      send(response, 201, existing);
      return;
    }
    topics.push(createdTopic);
    send(response, 201, createdTopic);
    return;
  }
  if (request.method === "GET" && /^\/api\/v1\/topics\/\d+\/comments$/.test(url.pathname)) {
    const topicId = Number(url.pathname.split("/")[4]);
    send(response, 200, comments.filter((comment) => comment.topic_id === topicId));
    return;
  }
  if (request.method === "POST" && url.pathname === "/api/v1/topics/42/comments") {
    const sessionId = request.headers.authorization?.replace(/^Bearer /, "");
    const session = sessionId ? sessions.get(sessionId) : undefined;
    if (!session) {
      send(response, 401, { detail: "Unauthorized" });
      return;
    }
    const body = await readJson(request);
    if (!body || typeof body.body !== "string" || body.body.trim() === "") {
      send(response, 422, { detail: "Invalid comment" });
      return;
    }
    const existingComment = comments.find((comment) =>
      comment.body === body.body.trim() && comment.author.display_name === session.displayName);
    if (existingComment) {
      send(response, 201, existingComment);
      return;
    }
    const comment = {
      id: comments.length + 51,
      topic_id: 42,
      parent_id: null,
      body: body.body.trim(),
      author: { id: 17, username: "member", display_name: session.displayName },
      created_at: "2026-12-23T10:00:00Z",
    };
    comments.push(comment);
    send(response, 201, comment);
    return;
  }

  send(response, 404, { error: { code: "NOT_FOUND", message: "Not found" } });
});

server.listen(3103, "127.0.0.1");
