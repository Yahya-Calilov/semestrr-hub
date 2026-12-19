"use client";

import { useEffect, type ReactNode } from "react";
import { Icon } from "@/lib/icons";

export function Modal({
  title,
  onClose,
  children,
  footer,
  center = false,
  maxWidth,
}: {
  title: ReactNode;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  center?: boolean;
  maxWidth?: number;
}) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <div
      className={"scrim" + (center ? " scrim--center" : "")}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        style={maxWidth ? { maxWidth } : undefined}
      >
        <div className="modal__head">
          <h2 style={{ flex: "1 1 auto", minWidth: 0 }}>{title}</h2>
          <button className="x-btn" onClick={onClose} aria-label="Bağla">
            <Icon name="x" size={15} />
          </button>
        </div>
        <div className="modal__body">{children}</div>
        {footer ? <div className="modal__foot">{footer}</div> : null}
      </div>
    </div>
  );
}
