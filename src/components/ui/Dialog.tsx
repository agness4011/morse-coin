import { forwardRef, type DialogHTMLAttributes, type ReactNode } from "react";
import { cx } from "./cx";

type DialogProps = DialogHTMLAttributes<HTMLDialogElement> & {
  title: ReactNode;
  titleId?: string;
  closeLabel?: string;
  closeDisabled?: boolean;
  onCloseClick?: () => void;
  barClassName?: string;
};

export const Dialog = forwardRef<HTMLDialogElement, DialogProps>(function Dialog(
  {
    title,
    titleId,
    closeLabel = "닫기",
    closeDisabled,
    onCloseClick,
    barClassName,
    className,
    children,
    ...props
  },
  ref,
) {
  return (
    <dialog ref={ref} className={className} {...props}>
      <div className={cx("dialog-bar", barClassName)}>
        <h2 id={titleId}>{title}</h2>
        <button type="button" disabled={closeDisabled} aria-label={closeLabel} onClick={onCloseClick}>
          ×
        </button>
      </div>
      {children}
    </dialog>
  );
});
