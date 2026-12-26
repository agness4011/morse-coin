import type { HTMLAttributes } from "react";
import { cx } from "./cx";

export function Panel({
  as: Tag = "article",
  className,
  ...props
}: HTMLAttributes<HTMLElement> & { as?: "article" | "main" | "div" | "section" }) {
  return <Tag className={cx("radio-panel", className)} {...props} />;
}
