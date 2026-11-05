import type { ButtonHTMLAttributes } from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "plain";
};

export function Button({
  variant = "primary",
  className = "",
  type = "button",
  ...props
}: ButtonProps) {
  const variantClass = {
    primary: "primary-button",
    secondary: "secondary-button",
    plain: "global-plain-button",
  }[variant];

  return (
    <button
      className={`${variantClass} ${className}`.trim()}
      type={type}
      {...props}
    />
  );
}
