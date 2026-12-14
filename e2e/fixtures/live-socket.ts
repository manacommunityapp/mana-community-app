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

  return {
    isSubscribed: (destination: string) => subscriptions.has(destination),
    push(destination: string, type: string, payload: unknown) {
      const target = subscriptions.get(destination);
      if (!target) throw new Error(`The page has not subscribed to ${destination}`);
      const body = JSON.stringify({ type, payload, timestamp: new Date().toISOString() });
      target.socket.send(`MESSAGE\nsubscription:${target.id}\nmessage-id:${Date.now()}\ndestination:${destination}\n\n${body}\0`);
    },
  };
}
