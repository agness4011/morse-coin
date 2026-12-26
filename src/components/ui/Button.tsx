import type { ButtonHTMLAttributes } from "react";
import { cx } from "./cx";

export type ButtonVariant = "default" | "primary" | "metal";
export type ButtonSize = "default" | "wide" | "match";

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

export function Button({
  variant = "default",
  size = "default",
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cx(
        variant === "primary" && "primary",
        variant === "metal" && "metal",
        size === "wide" && "wide",
        size === "match" && "match-action",
        className,
      )}
      {...props}
    />
  );
}
