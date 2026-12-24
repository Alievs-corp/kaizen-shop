export function flyToCart(source: HTMLElement | null, imageUrl: string | null) {
  if (!source || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const target = Array.from(document.querySelectorAll<HTMLElement>("[data-cart-target]")).find(
    (node) => node.getClientRects().length > 0,
  );
  if (!target) return;
  const from = source.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  const size = 88;
  const chip = document.createElement("div");
  chip.className = "fixed z-90 rounded-full border-2 border-ink bg-sun bg-contain bg-center bg-no-repeat";
  chip.style.width = `${size}px`;
  chip.style.height = `${size}px`;
  chip.style.left = `${from.left + from.width / 2 - size / 2}px`;
  chip.style.top = `${from.top + from.height / 2 - size / 2}px`;
  if (imageUrl) chip.style.backgroundImage = `url("${encodeURI(imageUrl)}")`;
  document.body.append(chip);

  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  const flight = chip.animate(
    [
      { transform: "translate(0, 0) scale(1) rotate(0deg)" },
      { transform: `translate(${dx * 0.55}px, ${dy * 0.55 - 120}px) scale(0.85) rotate(180deg)`, offset: 0.55 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.2) rotate(360deg)` },
    ],
    { duration: 720, easing: "cubic-bezier(0.5, 0, 0.3, 1)" },
  );
  flight.onfinish = () => {
    chip.remove();
    target.animate([{ transform: "scale(1)" }, { transform: "scale(1.3)" }, { transform: "scale(1)" }], {
      duration: 320,
      easing: "cubic-bezier(0.2, 1.25, 0.35, 1)",
    });
  };
}
