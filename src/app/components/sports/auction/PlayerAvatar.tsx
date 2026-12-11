import type { CSSProperties, ReactNode } from "react";
import { AuthenticatedImage } from "../../commons/AuthenticatedImage";

interface PlayerAvatarProps {
  /** Profile picture link from the server; initials are shown when it is missing or fails to load. */
  imageUrl?: string | null;
  name: string;
  className?: string;
  style?: CSSProperties;
  /** The initials. They stay underneath the picture, so a slow or broken image never leaves a blank circle. */
  children: ReactNode;
}

/** A round player badge: the profile picture over the player's initials. */
export function PlayerAvatar({ imageUrl, name, className, style, children }: PlayerAvatarProps) {
  return (
    <div className={className} style={{ ...style, position: "relative" }} data-testid="player-avatar">
      {children}
      {imageUrl && (
        <AuthenticatedImage
          src={imageUrl}
          alt={name}
          loading="lazy"
          renderFallback={() => null}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            borderRadius: "50%",
          }}
        />
      )}
    </div>
  );
}
