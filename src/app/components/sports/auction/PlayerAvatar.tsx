import { useState } from "react";
import type { CSSProperties, ReactNode } from "react";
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
  /** The initials. They stay underneath the picture, so a slow or broken image never leaves a blank circle. */
  children: ReactNode;
}

/** A player badge: the profile picture over the player's initials. */
export function PlayerAvatar({ imageUrl, name, className, style, portrait = false, children }: PlayerAvatarProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const hasPicture = Boolean(imageUrl) && failedUrl !== imageUrl;
  const classes = [className, portrait && hasPicture ? "player-ring--portrait" : ""].filter(Boolean).join(" ");

  return (
    <div className={classes || undefined} style={{ ...style, position: "relative" }} data-testid="player-avatar" data-portrait={portrait && hasPicture ? "true" : undefined}>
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
