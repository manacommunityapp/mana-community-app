import { useState } from "react";
import type { CSSProperties, KeyboardEvent, MouseEvent, ReactNode } from "react";
import { AuthenticatedImage } from "../../commons/AuthenticatedImage";

interface PlayerAvatarProps {
  /** Profile picture link from the server; initials are shown when it is missing or fails to load. */
  imageUrl?: string | null;
  name: string;
  className?: string;
  style?: CSSProperties;
  /**
   * Show a picture as a tall portrait frame instead of a circle. Initials stay a circle, and a picture
   * that fails to load goes back to one.
   */
  portrait?: boolean;
  /** Optional click handler invoked when a picture is shown and clicked (e.g. open zoom modal). */
  onPhotoClick?: (info: { imageUrl: string; name: string }) => void;
  /** Optional override for data-testid (defaults to "player-avatar"). */
  testId?: string;
  /** The initials. They stay underneath the picture, so a slow or broken image never leaves a blank circle. */
  children: ReactNode;
}

/** A player badge: the profile picture over the player's initials. */
export function PlayerAvatar({ imageUrl, name, className, style, portrait = false, onPhotoClick, testId = "player-avatar", children }: PlayerAvatarProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const hasPicture = Boolean(imageUrl) && failedUrl !== imageUrl;
  const isZoomable = hasPicture && Boolean(onPhotoClick);
  const classes = [className, portrait && hasPicture ? "player-ring--portrait" : ""].filter(Boolean).join(" ");

  const handleClick = isZoomable
    ? (e: MouseEvent<HTMLDivElement>) => {
        e.stopPropagation();
        if (imageUrl) onPhotoClick?.({ imageUrl, name });
      }
    : undefined;

  const handleKeyDown = isZoomable
    ? (e: KeyboardEvent<HTMLDivElement>) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          e.stopPropagation();
          if (imageUrl) onPhotoClick?.({ imageUrl, name });
        }
      }
    : undefined;

  return (
    <div
      className={classes || undefined}
      style={{ ...style, position: "relative", ...(isZoomable ? { cursor: "zoom-in" } : {}) }}
      data-testid={testId}
      data-portrait={portrait && hasPicture ? "true" : undefined}
      role={isZoomable ? "button" : undefined}
      tabIndex={isZoomable ? 0 : undefined}
      aria-label={isZoomable ? `View ${name}'s photo` : undefined}
      title={isZoomable ? `Click to zoom ${name}'s photo` : undefined}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
    >
      {children}
      {hasPicture && (
        <AuthenticatedImage
          src={imageUrl}
          alt={name}
          loading="lazy"
          renderFallback={() => null}
          onExhausted={() => setFailedUrl(imageUrl ?? null)}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            objectPosition: "center top",
            borderRadius: "inherit",
          }}
        />
      )}
    </div>
  );
}
