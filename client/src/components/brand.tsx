import { assets } from "@/assets/assets";
import { cn } from "@/lib/utils";

/**
 * Compact brand lockup: the cloche mark + "Make a Brand" wordmark.
 * The mark is a black PNG, so it is inverted in dark mode (or when `inverted`).
 */
export function BrandLogo({
  className,
  markClassName,
  showWordmark = true,
  inverted = false,
}: {
  className?: string;
  markClassName?: string;
  showWordmark?: boolean;
  inverted?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <img
        src={assets.logoMark}
        alt={showWordmark ? "" : "Make a Brand"}
        aria-hidden={showWordmark ? true : undefined}
        className={cn(
          "h-8 w-8 shrink-0",
          inverted ? "invert" : "dark:invert",
          markClassName
        )}
      />
      {showWordmark && (
        <span className="font-heading text-[15px] font-semibold tracking-tight leading-none">
          Make a Brand
        </span>
      )}
    </span>
  );
}
