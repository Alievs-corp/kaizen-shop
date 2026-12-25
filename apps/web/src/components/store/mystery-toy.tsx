"use client";

import { useRef, useState } from "react";

import { burst } from "@/components/motion/burst";
import { BoxArt } from "@/components/store/box-art";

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
    burst(area);
  }

  return (
    <div ref={stage} className="relative flex flex-col items-center gap-6">
      <button type="button" onClick={shake} onPointerEnter={shake} className="cursor-pointer" aria-label={label}>
        <BoxArt ref={box} field="sun" open={open} className="w-56 sm:w-72" />
      </button>
      <button type="button" onClick={shake} className="btn btn-paper">
        {label}
      </button>
    </div>
  );
}
