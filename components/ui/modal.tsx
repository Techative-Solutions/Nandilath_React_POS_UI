"use client";

import { useId, useState, useEffect, type MouseEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import { Icon, type IconName } from "@/components/ui/icon";

type ModalProps = {
  title: string;
  description?: string;
  icon?: IconName;
  className?: string;
  backdropClassName?: string;
  hidden?: boolean;
  portal?: boolean;
  onClose: () => void;
  children: ReactNode;
};

export function Modal({
  title,
  description,
  icon = "cart",
  className = "",
  backdropClassName = "",
  hidden = false,
  portal = false,
  onClose,
  children,
}: ModalProps) {
  const titleId = useId();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  function closeOnBackdrop(event: MouseEvent<HTMLDivElement>) {
    if (event.target === event.currentTarget) onClose();
  }

  if (hidden && portal) return null;

  const content = (
    <div
      hidden={hidden}
      className={`modal-backdrop ${backdropClassName}`.trim()}
      onMouseDown={closeOnBackdrop}
    >
      <section
        className={`order-modal ${className}`.trim()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="modal-heading">
          <div>
            <span className="modal-icon"><Icon name={icon} /></span>
            <div>
              <h2 id={titleId}>{title}</h2>
              {description && <p>{description}</p>}
            </div>
          </div>
          <Button type="button" variant="plain" aria-label="Close dialog" onClick={onClose}>
            <Icon name="close" />
          </Button>
        </div>
        {children}
      </section>
    </div>
  );

  if (portal && mounted && typeof document !== "undefined") {
    return createPortal(content, document.body);
  }

  return content;
}
