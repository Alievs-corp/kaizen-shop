import type { Ref } from "react";

import type { Accent } from "@/lib/api/types";
import { cn } from "@/lib/utils";

const palettes: Record<Accent, { body: string; band: string; lid: string; bow: string; marks: [string, string] }> = {
  sun: {
    body: "fill-sakura",
    band: "fill-sakura-deep",
    lid: "fill-cobalt",
    bow: "fill-sun",
    marks: ["fill-paper", "fill-ink"],
  },
  cobalt: {
    body: "fill-sun",
    band: "fill-sun-deep",
    lid: "fill-sakura",
    bow: "fill-mint",
    marks: ["fill-ink", "fill-cobalt"],
  },
  sakura: {
    body: "fill-cobalt",
    band: "fill-cobalt-deep",
    lid: "fill-sun",
    bow: "fill-mint",
    marks: ["fill-paper", "fill-sun"],
  },
  mint: {
    body: "fill-cobalt",
    band: "fill-cobalt-deep",
    lid: "fill-sakura",
    bow: "fill-sun",
    marks: ["fill-paper", "fill-sun"],
  },
};

export function BoxArt({
  field,
  open = false,
  className,
  ref,
}: {
  field: Accent;
  open?: boolean;
  className?: string;
  ref?: Ref<SVGSVGElement>;
}) {
  const palette = palettes[field];
  return (
    <svg ref={ref} viewBox="0 0 260 250" className={cn("on-field origin-bottom overflow-visible", className)} aria-hidden>
      <g className="stroke-ink" strokeWidth="5" strokeLinejoin="round">
        <path d="M35 108h190v122H35z" className={palette.body} />
        <path d="M35 108h190v30H35z" className={palette.band} />
        <path d="M112 108h36v122h-36z" className="fill-paper" />
        <g
          className="transition-transform duration-500 ease-pop"
          style={{ transform: open ? "translate(-10px, -46px) rotate(-9deg)" : "none", transformOrigin: "130px 90px" }}
        >
          <path d="M22 68h216v40H22z" className={palette.lid} />
          <path d="M112 68h36v40h-36z" className="fill-paper" />
          <path
            d="M130 68c-18-44-72-42-60-12 8 18 40 16 60 12zm0 0c18-44 72-42 60-12-8 18-40 16-60 12z"
            className={palette.bow}
          />
        </g>
      </g>
      <text x="80" y="200" className={cn("display", palette.marks[0])} fontSize="72" textAnchor="middle">
        ?
      </text>
      <text x="186" y="182" className={cn("display", palette.marks[1])} fontSize="50" textAnchor="middle">
        ?
      </text>
    </svg>
  );
}
