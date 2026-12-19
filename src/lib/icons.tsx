import type { CSSProperties } from "react";

/* ============================================================
   SVG ikonlar — v3 demosunun ikôn dəstindən port edilmiş
   ============================================================ */

const PATHS: Record<string, React.ReactNode> = {
  home: (
    <>
      <path d="M3 10.4 12 3.2l9 7.2" />
      <path d="M5.4 9.4V20.8h13.2V9.4" />
    </>
  ),
  cal: (
    <>
      <rect x="3.2" y="5" width="17.6" height="15.8" rx="2" />
      <path d="M3.2 10h17.6M8 2.8v4M16 2.8v4" />
    </>
  ),
  book: (
    <>
      <path d="M4.2 3.4h11.6a1.8 1.8 0 0 1 1.8 1.8v15.4H6a1.8 1.8 0 0 1-1.8-1.8z" />
      <path d="M17.6 4.2h2.2v16.4" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20.2 20.2-3.6-3.6" />
    </>
  ),
  star: (
    <path d="m12 3.6 2.6 5.7 5.9.7-4.3 4 1.2 5.9L12 17.1l-5.4 2.8 1.2-5.9-4.3-4 5.9-.7z" />
  ),
  chev: <path d="m9 5.6 6.4 6.4L9 18.4" />,
  x: <path d="M6 6l12 12M18 6 6 18" />,
  plus: <path d="M12 4.6v14.8M4.6 12h14.8" />,
  trash: (
    <path d="M4 6.6h16M9.2 6.6V4.4h5.6v2.2M6.4 6.6 7.4 20h9.2l1-13.4" />
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.4" />
      <path d="M12 7.4V12l3.2 2" />
    </>
  ),
  reset: (
    <>
      <path d="M4.6 9.6A8 8 0 1 1 6 16.4" />
      <path d="M4.2 5v4.8H9" />
    </>
  ),
  repeat: (
    <>
      <path d="M4.6 12a7.4 7.4 0 0 1 12.8-5" />
      <path d="M19.4 12a7.4 7.4 0 0 1-12.8 5" />
      <path d="M17.6 3.4v4h-4" />
      <path d="M6.4 20.6v-4h4" />
    </>
  ),
  down: (
    <>
      <path d="M12 4v11" />
      <path d="m7.4 10.6 4.6 4.6 4.6-4.6" />
      <path d="M4.6 19.4h14.8" />
    </>
  ),
  up: (
    <>
      <path d="M12 20V9" />
      <path d="m7.4 13.4 4.6-4.6 4.6 4.6" />
      <path d="M4.6 4.6h14.8" />
    </>
  ),
  copy: (
    <>
      <rect x="8.4" y="8.4" width="11.2" height="11.2" rx="2" />
      <path d="M15.6 5.4H6.2a2 2 0 0 0-2 2v9.4" />
    </>
  ),
  print: (
    <>
      <path d="M7 9.4V3.6h10v5.8" />
      <rect x="3.6" y="9.4" width="16.8" height="7.4" rx="1.6" />
      <path d="M7 14.6h10v5.8H7z" />
    </>
  ),
  link: (
    <path d="M10 13.6a3.4 3.4 0 0 0 4.8 0l2.8-2.8a3.4 3.4 0 0 1-4.8-4.8" />
  ),
  code: (
    <>
      <path d="m9 8.4-4 3.6 4 3.6" />
      <path d="m15 8.4 4 3.6-4 3.6" />
    </>
  ),
  bulb: (
    <>
      <path d="M9.4 17.6h5.2" />
      <path d="M10.4 20.4h3.2" />
      <path d="M12 3.6a5.6 5.6 0 0 0-3.4 10.1v3.9h6.8v-3.9A5.6 5.6 0 0 0 12 3.6z" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.8v2.4M12 18.8v2.4M4.6 12H2.2M21.8 12h-2.4M6.2 6.2 4.5 4.5M19.5 19.5l-1.7-1.7M17.8 6.2l1.7-1.7M4.5 19.5l1.7-1.7" />
    </>
  ),
  moon: <path d="M20 14.4A8.2 8.2 0 0 1 9.6 4 8.4 8.4 0 1 0 20 14.4z" />,
  cap: (
    <>
      <path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z" />
      <path d="M22 10v6" />
      <path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5" />
    </>
  ),
  file: (
    <>
      <path d="M6.2 2.8h7.2L18.8 8v13.2H6.2z" />
      <path d="M13.4 2.8V8h5.4" />
    </>
  ),
  edit: (
    <>
      <path d="M4.6 19.4h4l10-10a2.2 2.2 0 0 0-3.1-3.1l-10 10z" />
      <path d="M14.4 6.9l2.7 2.7" />
    </>
  ),
  logout: (
    <>
      <path d="M14 20.4H6.2a1.8 1.8 0 0 1-1.8-1.8V5.4a1.8 1.8 0 0 1 1.8-1.8H14" />
      <path d="M17 15.4l3.4-3.4L17 8.6" />
      <path d="M20.4 12H9.6" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8.4" r="3.6" />
      <path d="M5.2 20a6.8 6.8 0 0 1 13.6 0" />
    </>
  ),
};

export type IconName = keyof typeof PATHS | string;

export function Icon({
  name,
  size = 16,
  style,
  className,
}: {
  name: IconName;
  size?: number;
  style?: CSSProperties;
  className?: string;
}) {
  const body = PATHS[name] || null;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={style}
      className={className}
    >
      {body}
    </svg>
  );
}

/** JSX-dən kənar yerlərdə (məs. dinamik string) istifadə üçün ikôn adları. */
export const iconNames = Object.keys(PATHS);
