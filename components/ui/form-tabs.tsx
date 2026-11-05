"use client";

import { Children, Fragment, isValidElement, type ReactNode } from "react";

type FormTabsProps = {
  children: ReactNode;
};

function flattenChildren(children: ReactNode): ReactNode[] {
  return Children.toArray(children).flatMap((child) => {
    if (isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment) {
      return flattenChildren(child.props.children);
    }
    return [child];
  });
}

function isActionElement(node: ReactNode): boolean {
  if (!isValidElement<{ className?: string }>(node)) return false;
  return /(?:^|\s)(?:modal-actions|deposit-actions|inventory-count-actions|grpo-actions|incoming-payment-search|ar-credit-note-search)(?:\s|$)/.test(node.props.className ?? "");
}

export function FormTabs({ children }: FormTabsProps) {
  const nodes = flattenChildren(children);
  const sections = nodes.filter((node) => !isActionElement(node));
  const actions = nodes.filter(isActionElement);

  return (
    <div className="form-tabs">
      {sections.map((section, index) => (
        <div key={index} className="form-tabs-panel" data-form-tab-panel={index}>
          {section}
        </div>
      ))}
      {actions.length > 0 && <div className="form-tabs-actions">{actions}</div>}
    </div>
  );
}
