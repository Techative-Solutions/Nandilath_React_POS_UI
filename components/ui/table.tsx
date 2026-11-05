import type { HTMLAttributes, ThHTMLAttributes, TdHTMLAttributes } from "react";

type TableProps = HTMLAttributes<HTMLTableElement> & { minWidth?: number };

export function Table({ minWidth, style, ...props }: TableProps) {
  return (
    <table
      style={minWidth ? { ...style, minWidth } : style}
      {...props}
    />
  );
}

export function TableHead(props: HTMLAttributes<HTMLTableSectionElement>) {
  return <thead {...props} />;
}

export function TableBody(props: HTMLAttributes<HTMLTableSectionElement>) {
  return <tbody {...props} />;
}

export function TableRow(props: HTMLAttributes<HTMLTableRowElement>) {
  return <tr {...props} />;
}

export function TableHeader(props: ThHTMLAttributes<HTMLTableCellElement>) {
  return <th {...props} />;
}

export function TableCell(props: TdHTMLAttributes<HTMLTableCellElement>) {
  return <td {...props} />;
}
