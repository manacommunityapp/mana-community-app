import React from "react";
import { AuthenticatedImage } from "../../commons/AuthenticatedImage";
import { getCachedTeamLogo } from "./teamImageUtils";

export interface TeamLogoBadgeProps {
  name?: string | null;
  logoUrl?: string | null;
  emoji?: string | null;
  colorHex?: string | null;
  teamId?: number | string | null;
  className?: string;
  textClassName?: string;
  roundedClassName?: string;
}

/**
 * Displays a team's uploaded crest/logo image (using AuthenticatedImage for S3 / private file routes),
 * falling back to cached logo URL, emoji, or two-letter team initials over its jersey color.
 */
export const TeamLogoBadge: React.FC<TeamLogoBadgeProps> = ({
  name,
  logoUrl,
  emoji,
  colorHex = "#4f46e5",
  teamId,
  className = "w-10 h-10",
  textClassName = "text-xs font-extrabold",
  roundedClassName = "rounded-xl",
}) => {
  const safeName = (name || "Team").trim();
  const resolvedLogo =
    logoUrl ||
    getCachedTeamLogo(teamId) ||
    getCachedTeamLogo(safeName) ||
    null;

  const initials = safeName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || "")
    .join("") || safeName.slice(0, 2).toUpperCase();

  const renderFallback = () => (
    <span className={`${textClassName} text-white select-none leading-none`}>
      {emoji || initials}
    </span>
  );

  return (
    <div
      className={`${className} ${roundedClassName} flex items-center justify-center shrink-0 overflow-hidden shadow-xs`}
      style={{ backgroundColor: colorHex || "#4f46e5" }}
      aria-label={safeName}
    >
      {resolvedLogo ? (
        <AuthenticatedImage
          src={resolvedLogo}
          alt={safeName}
          className="w-full h-full object-cover"
          renderFallback={renderFallback}
        />
      ) : (
        renderFallback()
      )}
    </div>
  );
};
