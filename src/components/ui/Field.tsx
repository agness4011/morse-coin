import type { ReactNode } from "react";
import { cx } from "./cx";

export function Field({
  label,
  htmlFor,
  hint,
  className,
  children,
}: {
  label: ReactNode;
  htmlFor?: string;
  hint?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  const Tag = htmlFor ? "div" : "label";
  return (
    <Tag className={cx("ui-field", className)}>
      {htmlFor ? <label htmlFor={htmlFor}>{label}</label> : label}
      {children}
      {hint}
    </Tag>
  );
}
