"use client";

import { useRef, useState } from "react";

const burstShapes = ["bg-sakura", "bg-cobalt", "bg-mint", "bg-paper", "bg-ink"];

export function MysteryToy({ label }: { label: string }) {
  const box = useRef<SVGSVGElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  function shake() {
    const node = box.current;
    const area = stage.current;
    if (!node || !area) return;
    node.classList.remove("shake");
    node.getBoundingClientRect();
    node.classList.add("shake");
    setOpen(true);
    window.setTimeout(() => setOpen(false), 1600);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    for (let index = 0; index < 18; index++) {
      const bit = document.createElement("span");
      const shape = burstShapes[index % burstShapes.length] ?? "bg-ink";
      bit.className = `absolute top-1/3 left-1/2 size-4 border-2 border-ink ${shape} ${index % 3 === 0 ? "rounded-full" : ""}`;
      area.append(bit);
      const angle = -Math.PI * (0.08 + (index / 18) * 0.84);
      const reach = 140 + ((index * 47) % 110);
      bit.animate(
        [
          { transform: "translate(-50%, -50%) scale(0.2) rotate(0deg)", opacity: 1 },
          {
            transform: `translate(${Math.cos(angle) * reach}px, ${Math.sin(angle) * reach}px) scale(1.2) rotate(${index * 40}deg)`,
            opacity: 1,
            offset: 0.6,
          },
          {
            transform: `translate(${Math.cos(angle) * reach * 1.2}px, ${Math.sin(angle) * reach + 110}px) scale(0.6) rotate(${index * 70}deg)`,
            opacity: 0,
          },
        ],
        { duration: 1100, easing: "cubic-bezier(0.2, 0.8, 0.3, 1)" },
      ).onfinish = () => bit.remove();
    }
  }

  return (
    <div ref={stage} className="relative flex flex-col items-center gap-6">
      <button type="button" onClick={shake} onPointerEnter={shake} className="cursor-pointer" aria-label={label}>
        <svg ref={box} viewBox="0 0 260 250" className="w-56 origin-bottom sm:w-72" aria-hidden>
          <g className="stroke-ink" strokeWidth="5" strokeLinejoin="round">
            <path d="M35 108h190v122H35z" className="fill-sakura" />
            <path d="M35 108h190v30H35z" className="fill-sakura-deep" />
            <path d="M112 108h36v122h-36z" className="fill-paper" />
            <g
              className="transition-transform duration-500 ease-pop"
              style={{ transform: open ? "translate(-10px, -46px) rotate(-9deg)" : "none", transformOrigin: "130px 90px" }}
            >
              <path d="M22 68h216v40H22z" className="fill-cobalt" />
              <path d="M112 68h36v40h-36z" className="fill-paper" />
              <path d="M130 68c-18-44-72-42-60-12 8 18 40 16 60 12zm0 0c18-44 72-42 60-12-8 18-40 16-60 12z" className="fill-sun" />
            </g>
          </g>
          <text x="80" y="200" className="display fill-paper" fontSize="72" textAnchor="middle">
            ?
          </text>
          <text x="186" y="182" className="display fill-ink" fontSize="50" textAnchor="middle">
            ?
          </text>
        </svg>
      </button>
      <button type="button" onClick={shake} className="btn btn-paper">
        {label}
      </button>
    </div>
  );
}
