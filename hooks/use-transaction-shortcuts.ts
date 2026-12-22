"use client";

import { useEffect, useRef, type KeyboardEvent as ReactKeyboardEvent } from "react";

export type TransactionShortcutHandlers = {
  onSearch?: () => void; // F2
  onFind?: () => void; // F3
  onCancel?: () => void; // F4
  onSave?: () => void; // F5
  onFocusItemSearch?: () => void; // F6
  onSerial?: () => void; // F7
  onRemarks?: () => void; // F8
  onPending?: () => void; // F9
  onEscape?: () => void; // Escape
  hasOpenModal?: boolean;
};

export function useTransactionShortcuts(handlers: TransactionShortcutHandlers) {
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }

      const current = handlersRef.current;

      if (event.key === "Escape") {
        if (current.hasOpenModal && current.onEscape) {
          event.preventDefault();
          current.onEscape();
        }
        return;
      }

      if (event.key === "F4") {
        event.preventDefault();
        if (current.hasOpenModal && current.onEscape) {
          current.onEscape();
          return;
        }
        current.onCancel?.();
        return;
      }

      if (current.hasOpenModal) {
        return;
      }

      switch (event.key) {
        case "F2":
          event.preventDefault();
          current.onSearch?.();
          break;
        case "F3":
          event.preventDefault();
          current.onFind?.();
          break;
        case "F5":
          event.preventDefault();
          current.onSave?.();
          break;
        case "F6":
          event.preventDefault();
          current.onFocusItemSearch?.();
          break;
        case "F7":
          event.preventDefault();
          current.onSerial?.();
          break;
        case "F8":
          event.preventDefault();
          current.onRemarks?.();
          break;
        case "F9":
          if (current.onPending) {
            event.preventDefault();
            current.onPending();
          }
          break;
        default:
          break;
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);
}

export function handleDropdownKeyNavigation<T>(
  event: ReactKeyboardEvent<HTMLInputElement>,
  options: {
    isOpen: boolean;
    items: T[];
    activeIndex: number;
    setActiveIndex: (index: number) => void;
    onSelect: (item: T) => void;
    onClose: () => void;
    onOpen?: () => void;
  }
) {
  const { isOpen, items, activeIndex, setActiveIndex, onSelect, onClose, onOpen } =
    options;

  if (event.key === "Escape") {
    if (isOpen) {
      event.preventDefault();
      onClose();
    }
    return;
  }

  if (items.length === 0) {
    return;
  }

  if (event.key === "ArrowDown") {
    event.preventDefault();
    if (!isOpen) {
      onOpen?.();
      setActiveIndex(0);
      return;
    }
    const nextIndex = activeIndex < items.length - 1 ? activeIndex + 1 : 0;
    setActiveIndex(nextIndex);
    return;
  }

  if (event.key === "ArrowUp") {
    event.preventDefault();
    if (!isOpen) {
      onOpen?.();
      setActiveIndex(items.length - 1);
      return;
    }
    const nextIndex = activeIndex > 0 ? activeIndex - 1 : items.length - 1;
    setActiveIndex(nextIndex);
    return;
  }

  if (event.key === "Enter" && isOpen) {
    event.preventDefault();
    const index = activeIndex >= 0 && activeIndex < items.length ? activeIndex : 0;
    onSelect(items[index]);
  }
}
