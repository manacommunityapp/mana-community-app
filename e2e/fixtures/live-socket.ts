import { type Page, type WebSocketRoute } from "@playwright/test";

/**
 * Stands in for the server's live connection: it accepts the STOMP handshake, remembers what the
 * page subscribed to, and lets a test push events to it.
 */
export async function fakeLiveSocket(page: Page) {
  const subscriptions = new Map<string, { socket: WebSocketRoute; id: string }>();

  // Only the app's socket; the dev server's own reload socket is on another path.
  await page.routeWebSocket(/\/ws$/, (socket) => {
    socket.onMessage((data) => {
      for (const frame of String(data).split("\0")) {
        const lines = frame.replace(/^[\r\n]+/, "").split("\n");
        const headers = Object.fromEntries(
          lines.slice(1).filter((l) => l.includes(":")).map((l) => [l.slice(0, l.indexOf(":")), l.slice(l.indexOf(":") + 1).trim()]),
        );
        if (lines[0] === "CONNECT" || lines[0] === "STOMP") {
          socket.send("CONNECTED\nversion:1.2\nheart-beat:0,0\n\n\0");
        } else if (lines[0] === "SUBSCRIBE") {
          subscriptions.set(headers.destination, { socket, id: headers.id });
        }
      }
    });
  });

  const send = (destination: string, body: string) => {
    const target = subscriptions.get(destination);
    if (!target) throw new Error(`The page has not subscribed to ${destination}`);
    target.socket.send(`MESSAGE\nsubscription:${target.id}\nmessage-id:${Date.now()}\ndestination:${destination}\n\n${body}\0`);
  };

  return {
    isSubscribed: (destination: string) => subscriptions.has(destination),
    /** An event in the `{type, payload}` envelope. */
    push(destination: string, type: string, payload: unknown) {
      send(destination, JSON.stringify({ type, payload, timestamp: new Date().toISOString() }));
    },
    /** A message the server sends as it is, such as a match score update. */
    pushRaw(destination: string, message: unknown) {
      send(destination, JSON.stringify(message));
    },
  };
}
