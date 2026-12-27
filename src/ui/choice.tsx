import type { ComponentProps, ReactNode } from "react";
export function ChoiceButton({
  icon,
  label,
  children,
  ...props
}: ComponentProps<"button"> & { icon: ReactNode; label: string }) {
  return (
    <button type="button" data-ui="choice" {...props}>
      {icon}
      <span>
        <strong>{label}</strong>
        {children}
      </span>
    </button>
  );
}
