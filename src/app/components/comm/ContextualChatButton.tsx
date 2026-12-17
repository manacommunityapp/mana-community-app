import React, { useState } from "react";
import { useNavigate } from "react-router";
import { MessageCircle } from "lucide-react";
import { toast } from "sonner";
import {
  commService,
  type CommContextType,
} from "../../../services/chat/commService";
import { useAuth } from "../../../contexts/AuthContext";

interface ContextualChatButtonProps {
  contextType: CommContextType;
  contextId: string | number;
  title: string;
  participantUserIds?: number[];
  label?: string;
  className?: string;
}

/**
 * Reusable trigger across Community, Events, Sports, Sports Booking, Mana Fresh,
 * Interiors, Education, Vendor Marketplace, HRM, and Mana Buddy that opens or
 * creates a persistent contextual thread in the unified Communication Engine.
 */
export const ContextualChatButton: React.FC<ContextualChatButtonProps> = ({
  contextType,
  contextId,
  title,
  participantUserIds = [],
  label = "Chat",
  className = "",
}) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [opening, setOpening] = useState(false);

  const handleOpen = async () => {
    setOpening(true);
    try {
      const conv = await commService.openContextThread(
        contextType,
        String(contextId),
        title,
        participantUserIds,
        user?.communityId ?? undefined
      );
      navigate(`/chat/${conv.id}`);
    } catch {
      toast.error("Could not open conversation");
    } finally {
      setOpening(false);
    }
  };

  return (
    <button
      type="button"
      disabled={opening}
      onClick={handleOpen}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 text-xs font-semibold cursor-pointer disabled:opacity-50 ${className}`}
    >
      <MessageCircle className="w-3.5 h-3.5" />
      {opening ? "Opening..." : label}
    </button>
  );
};
