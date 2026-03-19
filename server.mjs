import { Hono } from "hono";
import { Hocuspocus } from "@hocuspocus/server";
import { serve } from "@hono/node-server";
import { createNodeWebSocket } from "@hono/node-ws";

const hocuspocus = new Hocuspocus({
  port: 0,
});

const app = new Hono();
const { injectWebSocket, upgradeWebSocket } = createNodeWebSocket({ app });

app.get("/", (c) => c.text("Hocuspocus collaboration server is running"));

app.get(
  "/collaboration",
  upgradeWebSocket((c) => ({
    onOpen(_evt, ws) {
      hocuspocus.handleConnection(ws.raw, c.req.raw);
    },
  }))
);

const port = 1234;
const server = serve({ fetch: app.fetch, port }, (info) => {
  console.log(`Hocuspocus server listening on http://localhost:${info.port}`);
});

injectWebSocket(server);
