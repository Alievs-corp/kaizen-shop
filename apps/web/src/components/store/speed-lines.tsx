export function SpeedLines({ className }: { className?: string }) {
  const rays = Array.from({ length: 56 }, (_, index) => {
    const angle = (index / 56) * Math.PI * 2;
    const inner = 190 + ((index * 37) % 90);
    const spread = 0.006 + ((index * 13) % 7) / 1000;
    const point = (radius: number, offset: number) =>
      `${(500 + Math.cos(angle + offset) * radius).toFixed(1)},${(500 + Math.sin(angle + offset) * radius).toFixed(1)}`;
    return `${point(inner, 0)} ${point(720, -spread)} ${point(720, spread)}`;
  });

  return (
    <svg viewBox="0 0 1000 1000" className={className} aria-hidden focusable="false" preserveAspectRatio="xMidYMid slice">
      {rays.map((points) => (
        <polygon key={points} points={points} className="fill-current" />
      ))}
    </svg>
  );
}
