import type { ProgressHTMLAttributes } from "react";

export function Meter({
  label,
  ...props
}: ProgressHTMLAttributes<HTMLProgressElement> & { label?: string }) {
  return <progress aria-label={label} {...props} />;
}
