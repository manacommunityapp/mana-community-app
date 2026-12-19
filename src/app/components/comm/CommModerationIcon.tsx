import type { SVGProps } from "react";

/**
 * Custom Comm Moderation governance icon combining a rounded community chat
 * bubble with an interior moderation shield-check badge, matching Lucide stroke styling.
 */
export function CommModerationIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M21 11.5a8.5 8.5 0 0 1-12.56 7.47L3 20.5l1.53-5.44A8.5 8.5 0 1 1 21 11.5z" />
      <path d="M12 7.25 15.25 8.5v2.75c0 2.05-1.38 3.65-3.25 4.25-1.87-.6-3.25-2.2-3.25-4.25V8.5L12 7.25z" />
      <path d="m10.7 11.35 1 1 1.75-1.85" />
    </svg>
  );
}
