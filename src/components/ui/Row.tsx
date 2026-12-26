import type { HTMLAttributes } from "react";
import { cx } from "./cx";

export function Row({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx("ui-row", className)} {...props} />;
}
