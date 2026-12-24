import { useCallback, useEffect, useState } from "react";
import {
  applyStreamUpdate,
  makeDefaultStream,
  sportsStreamingService,
  type MatchStream,
} from "../../../services/sports/sportsStreamingService";

/** Changes arrive over the live connection; the slow refresh covers the times it is down. */
const FALLBACK_REFRESH_MS = 30_000;

export function useMatchStream(matchId: number) {
  const [stream, setStream] = useState<MatchStream>(() => makeDefaultStream(matchId));
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setStream(await sportsStreamingService.getStream(matchId));
      setLoaded(true);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [matchId]);

  useEffect(() => {
    setStream(makeDefaultStream(matchId));
    setLoaded(false);
    void refresh();
    const unsubscribe = sportsStreamingService.subscribe(matchId, (update) =>
      setStream((current) => applyStreamUpdate(current, update)));
    const timer = setInterval(() => void refresh(), FALLBACK_REFRESH_MS);
    return () => {
      unsubscribe();
      clearInterval(timer);
    };
  }, [matchId, refresh]);

  return { stream, setStream, loaded, failed, refresh };
}
