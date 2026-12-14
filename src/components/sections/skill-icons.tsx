import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface SkillIconProps {
  name: string;
  className?: string;
}

type GlyphFactory = () => ReactNode;

const LANGUAGE_GLYPHS: Record<string, GlyphFactory> = {
  typescript: () => (
    <>
      <rect x="2" y="2" width="12" height="12" rx="2" />
      <path d="M4.6 6.2h4.2M6.7 6.2v5.3" />
      <path d="M12.2 7.6c-.4-.3-.9-.4-1.3-.3-.6.1-1 .5-1 1 0 .6.5.9 1.2 1.1.7.2 1.2.5 1.2 1.1 0 .6-.5 1.1-1.3 1.1-.5 0-1-.2-1.3-.5" />
    </>
  ),
  javascript: () => (
    <>
      <rect x="2" y="2" width="12" height="12" rx="2" />
      <path d="M6.6 6.2v3.9a1.2 1.2 0 0 1-2.2.6" />
      <path d="M12 7.6c-.4-.3-.8-.4-1.3-.3-.6.1-.9.5-.9 1 0 .6.4.9 1.1 1.1.7.2 1.2.5 1.2 1.1 0 .6-.5 1.1-1.2 1.1-.5 0-1-.2-1.3-.5" />
    </>
  ),
  python: () => (
    <>
      <path d="M8 2.2c-2.1 0-2.4.9-2.4 2v1.4h4.4v1H4.4c-1.1 0-2 .8-2 2.4s.9 2.4 2 2.4h1.4V9.9c0-1 .8-1.8 1.8-1.8h2.6c.9 0 1.6-.7 1.6-1.6V4.2c0-1.1-.7-2-2-2H8Z" />
      <path d="M10.4 5.6v4.3c0 1-.8 1.8-1.8 1.8H6v2.1c0 1.1.7 2 2 2 2.1 0 2.4-.9 2.4-2v-1.4h1.2c1.1 0 2-.8 2-2.4s-.9-2.4-2-2.4h-1.2" />
      <circle cx="7" cy="4.1" r="0.6" fill="currentColor" stroke="none" />
      <circle cx="9" cy="11.9" r="0.6" fill="currentColor" stroke="none" />
    </>
  ),
  java: () => (
    <>
      <path d="M4.2 8.2h6.6v2.1a3.3 3.3 0 0 1-6.6 0V8.2Z" />
      <path d="M10.8 8.7h1.1a1.2 1.2 0 0 1 0 2.4h-1.1" />
      <path d="M6.2 5.6c0-.9.8-1.2.8-2.2M8.8 5.6c0-.9.8-1.2.8-2.2" />
      <path d="M3.6 13.6h7.8" />
    </>
  ),
  "c++": () => (
    <>
      <path d="M6.4 5.2a3.3 3.3 0 1 0 0 5.6" />
      <path d="M8.5 8h2.6M9.8 6.7v2.6" />
      <path d="M12.2 8h2.6M13.5 6.7v2.6" />
    </>
  ),
  php: () => (
    <>
      <ellipse cx="8" cy="8" rx="6.2" ry="3.8" />
      <path d="M5.4 6.5 3.9 8l1.5 1.5M10.6 6.5 12.1 8l-1.5 1.5M8.6 6.1 7.4 9.9" />
    </>
  ),
};

const FRONTEND_GLYPHS: Record<string, GlyphFactory> = {
  react: () => (
    <>
      <circle cx="8" cy="8" r="1.1" fill="currentColor" stroke="none" />
      <ellipse cx="8" cy="8" rx="6.1" ry="2.3" />
      <ellipse cx="8" cy="8" rx="6.1" ry="2.3" transform="rotate(60 8 8)" />
      <ellipse cx="8" cy="8" rx="6.1" ry="2.3" transform="rotate(120 8 8)" />
    </>
  ),
  "next.js": () => (
    <>
      <circle cx="8" cy="8" r="5.9" />
      <path d="M5.6 10.8V5.2l6.1 7.4M10.4 5.2v3.7" />
    </>
  ),
  "tailwind css": () => (
    <>
      <path d="M2.6 6.8c.8-1.7 2.2-2.1 3.6-1.1 1 .7 1.6 1.6 2.9 1.7 1.2.1 2.2-.5 2.8-1.7" />
      <path d="M4.1 10.7c.8-1.7 2.2-2.1 3.6-1.1 1 .7 1.6 1.6 2.9 1.7 1.2.1 2.2-.5 2.8-1.7" />
    </>
  ),
  "framer motion": () => (
    <path d="M3.4 3.2h9.2L8 7.8h4.6L8 12.8l-4.6-4.6H8L3.4 3.2Z" />
  ),
  "vue.js": () => (
    <>
      <path d="M2.2 3.4 8 13.3l5.8-9.9" />
      <path d="M5 3.4 8 8.6l3-5.2" />
    </>
  ),
  "html5 & css3": () => (
    <>
      <path d="M3 2.5h10l-1 9.4L8 13.5 4 11.9 3 2.5Z" />
      <path d="M6.2 6.2 4.8 7.6 6.2 9M9.8 6.2 11.2 7.6 9.8 9" />
    </>
  ),
};

const BACKEND_GLYPHS: Record<string, GlyphFactory> = {
  "node.js": () => (
    <>
      <polygon points="8,2 13.2,5 13.2,11 8,14 2.8,11 2.8,5" />
      <path d="M6.1 9.7V6.3l3.8 3.4V6.3" />
    </>
  ),
  express: () => (
    <>
      <path d="M2.4 8h4.8M3.2 5.4h3.6M3.2 10.6h3.6" />
      <path d="M9.4 5.4l4.2 5.2M13.6 5.4l-4.2 5.2" />
    </>
  ),
  laravel: () => (
    <>
      <path d="M8 2.4 13.1 5.2v5.6L8 13.6 2.9 10.8V5.2L8 2.4Z" />
      <path d="M2.9 5.2 8 8l5.1-2.8M8 8v5.6" />
    </>
  ),
  fastapi: () => (
    <>
      <circle cx="8" cy="8" r="5.9" />
      <path d="M8.8 3.9 5.4 8.5h2.7l-.9 3.6 3.5-4.7H8l.8-3.5Z" />
    </>
  ),
  postgresql: () => (
    <>
      <ellipse cx="8" cy="4.2" rx="4.7" ry="1.8" />
      <path d="M3.3 4.2v7.6c0 1 2.1 1.8 4.7 1.8s4.7-.8 4.7-1.8V4.2" />
      <path d="M3.3 8c0 1 2.1 1.8 4.7 1.8s4.7-.8 4.7-1.8" />
    </>
  ),
  mysql: () => (
    <>
      <ellipse cx="8" cy="4.4" rx="4.7" ry="1.7" />
      <path d="M3.3 4.4v7.2c0 1 2.1 1.7 4.7 1.7s4.7-.7 4.7-1.7V4.4" />
      <path d="M5.4 9.1c.8-1.4 2-1.4 2.7 0 .6 1 1.7 1 2.5 0" />
    </>
  ),
  mongodb: () => (
    <>
      <path d="M8 2.2c2.5 2.4 3.4 4.8 3.4 7 0 2.1-1.3 3.6-3.4 4.2-2.1-.6-3.4-2.1-3.4-4.2 0-2.2.9-4.6 3.4-7Z" />
      <path d="M8 6.4v7.4" />
    </>
  ),
};

const TOOLING_GLYPHS: Record<string, GlyphFactory> = {
  "git & github": () => (
    <>
      <circle cx="5" cy="4" r="1.4" />
      <circle cx="5" cy="12" r="1.4" />
      <circle cx="11.2" cy="6.2" r="1.4" />
      <path d="M5 5.4v5.2M5 9.6c0-1.6 1.5-2 4.8-2.4" />
    </>
  ),
  docker: () => (
    <>
      <rect x="4" y="5.5" width="2.1" height="2" />
      <rect x="6.9" y="5.5" width="2.1" height="2" />
      <rect x="6.9" y="2.9" width="2.1" height="2" />
      <rect x="9.8" y="5.5" width="2.1" height="2" />
      <path d="M2.2 8.6h11.6c-.4 2.9-2.4 4.4-5.8 4.4s-5.4-1.5-5.8-4.4Z" />
    </>
  ),
  vercel: () => <polygon points="8,3 13.8,12.8 2.2,12.8" />,
  linux: () => (
    <>
      <rect x="2" y="2.8" width="12" height="10.4" rx="1.8" />
      <path d="M4.6 6.2 6.8 8l-2.2 1.8M8 10h3.3" />
    </>
  ),
  "vs code": () => (
    <>
      <path d="M10.6 2.5 13.6 4v8l-3 1.5L3 8l7.6-5.5Z" />
      <path d="M10.6 2.5v11M3 5.2l4.8 2.8L3 10.8" />
    </>
  ),
  figma: () => (
    <>
      <path d="M6.1 2.4H8v3.6H6.1a1.8 1.8 0 0 1 0-3.6Z" />
      <path d="M8 2.4h1.9a1.8 1.8 0 0 1 0 3.6H8V2.4Z" />
      <path d="M6.1 6H8v3.6H6.1a1.8 1.8 0 0 1 0-3.6Z" />
      <circle cx="9.8" cy="7.8" r="1.8" />
      <path d="M6.1 9.6H8v1.9a1.8 1.8 0 1 1-1.9-1.9Z" />
    </>
  ),
};

const AI_IOT_GLYPHS: Record<string, GlyphFactory> = {
  tensorflow: () => (
    <>
      <path d="M8 2.2v11.6" />
      <path d="M8 2.2 3 5v2.9l3-1.7M8 2.2 13 5v2.9l-3-1.7M8 8.6l2.8-1.5v2.3L8 10.8" />
    </>
  ),
  pytorch: () => (
    <>
      <path d="M10.6 4.8a4.7 4.7 0 1 1-5.4 0L8 2.2" />
      <circle cx="10.3" cy="3.8" r="0.85" fill="currentColor" stroke="none" />
    </>
  ),
  opencv: () => (
    <>
      <circle cx="8" cy="4.7" r="1.9" />
      <circle cx="4.8" cy="10.6" r="1.9" />
      <circle cx="11.2" cy="10.6" r="1.9" />
    </>
  ),
  yolo: () => (
    <>
      <path d="M2.6 5.2V2.8H5M11 2.8h2.4v2.4M13.4 10.8v2.4H11M5 13.2H2.6v-2.4" />
      <circle cx="8" cy="8" r="2.1" />
    </>
  ),
  "esp32 / arduino": () => (
    <>
      <rect x="4.5" y="4.5" width="7" height="7" rx="1" />
      <path d="M6.5 2.2v2.3M9.5 2.2v2.3M6.5 11.5v2.3M9.5 11.5v2.3M2.2 6.5h2.3M2.2 9.5h2.3M11.5 6.5h2.3M11.5 9.5h2.3" />
      <circle cx="8" cy="8" r="0.9" fill="currentColor" stroke="none" />
    </>
  ),
  firebase: () => (
    <>
      <path d="M4.2 11.5 5.6 3l2.6 4.6L10.6 5l1.2 6.5L8 13.7l-3.8-2.2Z" />
      <path d="M4.2 11.5 8 7.6l3.8 3.9" />
    </>
  ),
};

const SKILL_GLYPHS: Record<string, GlyphFactory> = {
  ...LANGUAGE_GLYPHS,
  ...FRONTEND_GLYPHS,
  ...BACKEND_GLYPHS,
  ...TOOLING_GLYPHS,
  ...AI_IOT_GLYPHS,
};

function FallbackDiamondGlyph() {
  return <polygon points="8,2.2 13.8,8 8,13.8 2.2,8" />;
}

export function SkillIcon({ name, className }: SkillIconProps) {
  const renderGlyph = SKILL_GLYPHS[name.trim().toLowerCase()];

  return (
    <svg
      viewBox="0 0 16 16"
      width={14}
      height={14}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.35}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn("shrink-0", className)}
    >
      {renderGlyph ? renderGlyph() : <FallbackDiamondGlyph />}
    </svg>
  );
}
