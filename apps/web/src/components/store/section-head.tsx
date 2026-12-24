import { ArrowRight } from "iconsax-reactjs";

import { TransitionLink } from "@/components/store/transition-link";
import { cn } from "@/lib/utils";

export function SectionHead({
  title,
  kana,
  href,
  action,
  className,
}: {
  title: string;
  kana: string;
  href?: string;
  action?: string;
  className?: string;
}) {
  return (
    <div className={cn("reveal mb-8 flex flex-wrap items-end justify-between gap-4", className)}>
      <div>
        <p aria-hidden className="sfx mb-2 text-sm text-sakura">
          {kana}
        </p>
        <h2 className="display text-5xl sm:text-7xl">{title}</h2>
      </div>
      {href && action && (
        <TransitionLink href={href} className="chip group">
          {action}
          <ArrowRight size={18} className="transition-transform duration-300 ease-pop group-hover:translate-x-1" />
        </TransitionLink>
      )}
    </div>
  );
}
