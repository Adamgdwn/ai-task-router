import type { Plugin } from "vite";
import { handleClassification } from "./handler.ts";

// Opt-in preview only. Refuse LAN binding or a forwarded host even in development.
export function jevPreview(): Plugin {
  let remaining = 100;
  return {
    name: "router-jev-preview",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use("/api/classify", async (req, res) => {
        const host = req.headers.host ?? "";
        if (!/^127\.0\.0\.1:\d+$/.test(host) || req.socket.remoteAddress !== "127.0.0.1" ||
            req.method !== "POST" || Number(req.headers["content-length"] ?? Infinity) > 4096) {
          res.writeHead(403).end();
          return;
        }
        try {
          const chunks: Buffer[] = [];
          for await (const chunk of req) chunks.push(chunk);
          const request = new Request(`http://${host}/api/classify`, {
            method: "POST", headers: req.headers as Record<string, string>, body: Buffer.concat(chunks),
          });
          const reply = await handleClassification(request, process.env.TYPESAFE_API_KEY, async () => remaining-- > 0);
          res.writeHead(reply.status, Object.fromEntries(reply.headers)).end(await reply.text());
        } catch {
          res.writeHead(503).end();
        }
      });
    },
  };
}
