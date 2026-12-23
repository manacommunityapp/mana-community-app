import { useEffect, useState } from "react";
import { useAuth } from "../../../contexts/AuthContext";
import { groupBuyingService, type GroupOrder, type OrderReview } from "../../../services/group-buying/groupBuyingService";

export function groupBuyingError(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

/** Loads only the current account's server order; changing workspace hides stale results immediately. */
export function useGroupOrder(orderId: string | undefined, includeReview = false) {
  const { user } = useAuth();
  const [revision, setRevision] = useState(0);
  const key = `${user?.userId}:${user?.communityId}:${orderId}:${includeReview}:${revision}`;
  const [result, setResult] = useState<{ key: string; order?: GroupOrder; review?: OrderReview; error?: string }>();

  useEffect(() => {
    let active = true;
    if (!orderId || !user?.userId) return;
    void groupBuyingService.fetchMyOrder(orderId).then(async (order) => {
      const reviews = includeReview && order?.orderNumber && ["DELIVERED", "PICKED_UP"].includes(order.status)
        ? await groupBuyingService.fetchDealReviews(order.dealId) : [];
      const review = reviews.find((item) => item.orderId === order?.orderNumber);
      if (active) setResult({ key, order, review, error: order ? undefined : "This order was not found in your account." });
    }).catch((error: unknown) => {
      if (active) setResult({ key, error: groupBuyingError(error, "Could not load this order. Please try again.") });
    });
    return () => { active = false; };
  }, [key, orderId, user?.userId, includeReview]);

  return {
    order: result?.key === key ? result.order : undefined,
    review: result?.key === key ? result.review : undefined,
    error: !orderId ? "No order was selected." : result?.key === key ? result.error : undefined,
    loading: Boolean(orderId && user?.userId && result?.key !== key),
    retry: () => setRevision((current) => current + 1),
  };
}
