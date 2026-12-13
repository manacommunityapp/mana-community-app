import { apiClient } from "./apiClient";
import type { QueuedRequest } from "../../lib/requestQueue";

/** Sends a queued write with the method it was made with. */
export async function replayQueuedRequest(req: QueuedRequest): Promise<void> {
  const options = { headers: req.headers };
  switch (req.method) {
    case "PUT":
      await apiClient.put(req.url, req.body, options);
      break;
    case "PATCH":
      await apiClient.patch(req.url, req.body, options);
      break;
    case "DELETE":
      await apiClient.delete(req.url, options);
      break;
    default:
      await apiClient.post(req.url, req.body, options);
  }
}
