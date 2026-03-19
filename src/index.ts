import { Hono } from "hono";
import { logger } from "hono/logger";
import { cors } from "hono/cors";
import { serve } from "@hono/node-server";
import { createNodeWebSocket } from "@hono/node-ws";
import { Hocuspocus } from "@hocuspocus/server";
import * as Y from "yjs";
import { config } from "./config.js";
import { loadDocument, saveDocument, checkDatabase } from "./db.js";

let totalConnections = 0;

const hocuspocus = new Hocuspocus({
  quiet: true,

  // async onAuthenticate({ token }) {
  //   if (!token) throw new Error("Token required");
  //   return { userId: "123" }; // TODO: Implement session verification
  // },

  async onLoadDocument({ document, documentName }) {
    const stored = await loadDocument(documentName);
    if (stored) {
      Y.applyUpdate(document, stored);
    }
  },

  async onStoreDocument({ document, documentName }) {
    const state = Y.encodeStateAsUpdate(document);
    await saveDocument(documentName, state);
  },

  connected() {
    totalConnections++;
    return Promise.resolve();
  },
});

const app = new Hono();
const { injectWebSocket, upgradeWebSocket } = createNodeWebSocket({ app });

app.use(logger());
app.use(cors());

app.get("/", (c) => c.text("Collaboration server is running"));

app.get("/health", async (c) => {
  const dbHealthy = await checkDatabase();
  return c.json({
    status: dbHealthy ? "healthy" : "degraded",
    database: dbHealthy ? "connected" : "disconnected",
    activeConnections: hocuspocus.getConnectionsCount(),
    activeDocuments: hocuspocus.getDocumentsCount(),
    totalConnections,
    uptime: process.uptime(),
  });
});

app.get(
  "/collaboration",
  upgradeWebSocket((c) => {
    const req = c.env.incoming;
    return {
      onOpen(_evt, ws) {
        hocuspocus.handleConnection(ws.raw, req);
      },
    };
  }),
);

async function main() {
  const server = serve({ fetch: app.fetch, port: config.port }, (info) => {
    console.log(
      `Collaboration server listening on http://localhost:${info.port}`,
    );
  });

  injectWebSocket(server);
}

main().catch(console.error);
