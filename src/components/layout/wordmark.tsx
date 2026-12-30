import Link from "next/link";
import { cn } from "@/lib/cn";
import { siteConfig } from "@/lib/site";

type WordmarkProps = {
  className?: string;
  onClick?: () => void;
};

/** Name wordmark with the accent full stop. */
export function Wordmark({ className, onClick }: WordmarkProps) {
  return (
    <Link
      href="/"
      onClick={onClick}
      aria-label={`${siteConfig.name} — home`}
      className={cn(
        "inline-flex items-baseline font-display text-xl font-semibold tracking-[-0.03em] text-ink",
        className,
      )}
    >
      {siteConfig.name}
      <span aria-hidden="true" className="ml-0.5 text-accent">
        .
      </span>
    </Link>
  );
}
