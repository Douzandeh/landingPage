import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cn } from "@/lib/cn";

type ButtonVariant = "primary" | "secondary" | "ghost";
type ButtonSize = "sm" | "md" | "lg";

type ButtonOwnProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children?: ReactNode;
};

type ButtonAsButtonProps = ButtonOwnProps &
  Omit<ComponentPropsWithoutRef<"button">, keyof ButtonOwnProps> & { href?: undefined };

type ButtonAsAnchorProps = ButtonOwnProps &
  Omit<ComponentPropsWithoutRef<"a">, keyof ButtonOwnProps> & { href: string };

export type ButtonProps = ButtonAsButtonProps | ButtonAsAnchorProps;

const base =
  "group inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap rounded-full font-sans font-semibold transition duration-[var(--duration-micro)] ease-signature motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-0 motion-safe:active:scale-[0.97] active:duration-[var(--duration-instant)] disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-accent text-on-accent hover:bg-accent-strong",
  secondary:
    "border border-line bg-surface/60 text-ink backdrop-blur-sm hover:border-ink/30 hover:bg-surface-raised",
  ghost: "text-ink hover:bg-surface/60 hover:text-accent",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-9 px-4 text-sm",
  md: "h-11 px-5 text-sm",
  lg: "h-14 px-7 text-base",
};

/**
 * Token-based button. Renders an <a> when `href` is provided, otherwise a <button>.
 * Add `group-hover:*` classes on children (e.g. an arrow) for hover motion.
 */
export function Button({ variant = "primary", size = "md", className, ...props }: ButtonProps) {
  const classes = cn(base, variants[variant], sizes[size], className);

  if (props.href !== undefined) {
    return <a className={classes} {...props} />;
  }

  return <button type={props.type ?? "button"} className={classes} {...props} />;
}
