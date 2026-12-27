import { createServer } from "node:http";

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

const comment = {
  id: 51,
  topic_id: 42,
  parent_id: null,
  body: "Merci pour ces repères.",
  author: { id: 19, username: "commenter", display_name: "Auteur public" },
  created_at: "2026-12-02T10:00:00Z",
};

let mode = "normal";

function send(response, status, body) {
  response.writeHead(status, { "content-type": "application/json" });
  response.end(JSON.stringify(body));
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? "/", "http://127.0.0.1:3101");

  if (request.method === "GET" && url.pathname === "/health") {
    send(response, 200, { status: "ok" });
    return;
  }

  if (request.method === "POST" && url.pathname === "/__test/mode") {
    let raw = "";
    for await (const chunk of request) raw += chunk;
    try {
      const body = JSON.parse(raw);
      if (body.mode === "normal" || body.mode === "empty-comments" || body.mode === "unavailable") {
        mode = body.mode;
        response.writeHead(204);
        response.end();
        return;
      }
    } catch {
      // Invalid test controls are rejected below without exposing request content.
    }
    send(response, 400, { detail: "Invalid test mode" });
    return;
  }

  if (mode === "unavailable") {
    send(response, 503, { detail: "test-only unavailable response" });
    return;
  }

  if (request.method !== "GET") {
    send(response, 405, { detail: "Method not allowed" });
    return;
  }
  if (url.pathname === "/api/v1/categories") {
    send(response, 200, [category]);
    return;
  }
  if (url.pathname === "/api/v1/topics") {
    send(response, 200, { items: [topic], offset: 0, limit: 100 });
    return;
  }
  if (url.pathname === "/api/v1/topics/42") {
    send(response, 200, topic);
    return;
  }
  if (url.pathname === "/api/v1/topics/42/comments") {
    send(response, 200, mode === "empty-comments" ? [] : [comment]);
    return;
  }
  if (/^\/api\/v1\/topics\/\d+(?:\/comments)?$/.test(url.pathname)) {
    send(response, 404, { detail: "Not found" });
    return;
  }
  send(response, 404, { detail: "Not found" });
});

server.listen(3101, "127.0.0.1");
