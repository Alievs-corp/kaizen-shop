import { Star1 } from "iconsax-reactjs";

export function Rating({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-1 font-bold whitespace-nowrap tabular-nums">
      <Star1 variant="Bold" className="size-4 text-sun-deep" aria-hidden="true" />
      {value} / 5
    </span>
  );
}
