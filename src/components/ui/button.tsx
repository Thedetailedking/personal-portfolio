import Link from "next/link";
import type { ReactNode } from "react";

type ButtonVariant = "primary" | "secondary" | "ghost";

interface BaseProps {
  variant?: ButtonVariant;
  className?: string;
  children: ReactNode;
}

type ButtonProps =
  | (BaseProps & {
      href: string;
      external?: boolean;
      download?: boolean | string;
      type?: never;
      disabled?: never;
      onClick?: () => void;
    })
  | (BaseProps & {
      href?: never;
      external?: never;
      download?: never;
      type?: "button" | "submit" | "reset";
      disabled?: boolean;
      onClick?: () => void;
    });

const BASE_CLASSES =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-[var(--radius-control)] px-4 py-2.5 text-sm font-medium select-none touch-manipulation transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-out-expo)] active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-[var(--accent)] text-[var(--accent-foreground)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--accent-hover)]",
  secondary:
    "border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--accent)] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[var(--accent-text)]",
  ghost:
    "text-[var(--text-secondary)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--bg-subtle)] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[var(--text-primary)]",
};

export function Button(props: ButtonProps) {
  const variant = props.variant ?? "primary";
  const classes = `${BASE_CLASSES} ${VARIANT_CLASSES[variant]} ${props.className ?? ""}`.trim();

  if (props.href) {
    if (props.download) {
      return (
        <a
          href={props.href}
          download={props.download}
          onClick={props.onClick}
          className={classes}
        >
          {props.children}
        </a>
      );
    }
    if (props.external) {
      return (
        <a
          href={props.href}
          target="_blank"
          rel="noopener noreferrer"
          onClick={props.onClick}
          className={classes}
        >
          {props.children}
        </a>
      );
    }
    return (
      <Link href={props.href} onClick={props.onClick} className={classes}>
        {props.children}
      </Link>
    );
  }

  return (
    <button
      type={props.type ?? "button"}
      disabled={props.disabled}
      onClick={props.onClick}
      className={classes}
    >
      {props.children}
    </button>
  );
}
