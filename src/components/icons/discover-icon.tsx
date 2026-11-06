import type { SVGProps } from "react";

export function DiscoverIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <path d="m3 9 9-7 9 7v12H3Z" />
      <path d="M9 21V12h6v9" />
    </svg>
  );
}
