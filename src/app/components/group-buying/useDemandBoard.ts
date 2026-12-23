import { useEffect, useState } from "react";
import { useAuth } from "../../../contexts/AuthContext";
import { groupBuyingService, type DemandItem } from "../../../services/group-buying/groupBuyingService";
import { groupBuyingError } from "./useGroupOrder";

export function useDemandBoard() {
  const { user } = useAuth();
  const [revision, setRevision] = useState(0);
  const scope = `${user?.userId}:${user?.communityId}:${revision}`;
  const [result, setResult] = useState<{ scope: string; items: DemandItem[]; error?: string }>();

  useEffect(() => {
    let active = true;
    void groupBuyingService.fetchDemandBoard().then((items) => {
      if (active) setResult({ scope, items });
    }).catch((error: unknown) => {
      if (active) setResult({ scope, items: [], error: groupBuyingError(error, "Could not load community requests. Please try again.") });
    });
    return () => { active = false; };
  }, [scope]);

  return {
    items: result?.scope === scope ? result.items : [],
    error: result?.scope === scope ? result.error : undefined,
    loading: result?.scope !== scope,
    reload: () => setRevision((value) => value + 1),
  };
}
