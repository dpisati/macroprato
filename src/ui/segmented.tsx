import type { ComponentProps, ReactNode } from "react";
import type { Sizing } from "./index";
export function Segmented({
  uiSize,
  role = "group",
  fullWidth = false,
  ...props
}: ComponentProps<"div"> & Sizing & { fullWidth?: boolean }) {
  return (
    <div
      data-ui-size={uiSize}
      data-ui="segmented"
      data-full={fullWidth}
      role={role}
      {...props}
    />
  );
}
export function SegmentedChoice<T extends boolean | string>({
  label,
  options,
  value,
  onChange,
  className = "",
}: {
  label: string;
  options: readonly (readonly [T, ReactNode])[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <Segmented
      fullWidth
      aria-label={label}
      className={"segmented-choice " + className}
      style={{
        gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))`,
      }}
    >
      {options.map(([option, text]) => (
        <ToggleButton
          key={String(option)}
          aria-pressed={value === option}
          onClick={() => {
            if (option !== value) onChange(option);
          }}
        >
          {text}
        </ToggleButton>
      ))}
    </Segmented>
  );
}
export function ToggleButton(props: ComponentProps<"button">) {
  return <button type="button" data-ui="toggle" {...props} />;
}
