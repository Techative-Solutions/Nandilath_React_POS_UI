// import type {
//   InputHTMLAttributes,
//   SelectHTMLAttributes,
// } from "react";
// import { Icon } from "@/components/ui/icon";

// export function Input({
//   className = "",
//   ...props
// }: InputHTMLAttributes<HTMLInputElement>) {
//   return (
//     <input
//       {...props}
//       className={`global-input ${className}`.trim()}
//     />
//   );
// }

// export function Select({
//   className = "",
//   children,
//   ...props
// }: SelectHTMLAttributes<HTMLSelectElement>) {
//   return (
//     <span className={`global-select ${className}`.trim()}>
//       <select {...props}>{children}</select>
//       <Icon name="chevron-down" size={14} />
//     </span>
//   );
// }

// export function Checkbox({
//   className = "",
//   ...props
// }: InputHTMLAttributes<HTMLInputElement>) {
//   return (
//     <input
//       className={`global-checkbox ${className}`.trim()}
//       type="checkbox"
//       {...props}
//     />
//   );
// }

// export function SearchInput({
//   className = "",
//   ...props
// }: InputHTMLAttributes<HTMLInputElement>) {
//   return (
//     <label className={`search-box ${className}`.trim()}>
//       <Icon name="search" size={17} />
//       <span className="sr-only">{props["aria-label"] ?? "Search"}</span>
//       <input {...props} type="search" />
//     </label>
//   );
// }


import type {
  InputHTMLAttributes,
  SelectHTMLAttributes,
} from "react";
import { Icon } from "@/components/ui/icon";

export function Input({
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`global-input ${className}`.trim()}
    />
  );
}

export function Select({
  className = "",
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className={`global-select ${className}`.trim()}>
      <select {...props}>{children}</select>
      <Icon name="chevron-down" size={14} />
    </span>
  );
}

export function Checkbox({
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      type="checkbox"
      className={`global-checkbox ${className}`.trim()}
    />
  );
}

export function SearchInput({
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={`search-box ${className}`.trim()}>
      <Icon name="search" size={17} />
      <span className="sr-only">
        {props["aria-label"] ?? "Search"}
      </span>
      <input {...props} type="search" />
    </label>
  );
}

