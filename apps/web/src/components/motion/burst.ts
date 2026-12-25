const shapes = ["bg-sakura", "bg-cobalt", "bg-mint", "bg-paper", "bg-ink"];

export function burst(area: HTMLElement) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (let index = 0; index < 18; index++) {
    const bit = document.createElement("span");
    const shape = shapes[index % shapes.length] ?? "bg-ink";
    bit.className = `pointer-events-none absolute top-1/3 left-1/2 size-4 border-2 border-ink ${shape} ${index % 3 === 0 ? "rounded-full" : ""}`;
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
