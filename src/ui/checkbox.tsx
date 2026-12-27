import type { ComponentProps } from "react";
type Props =
  | { indicatorOnly: true; checked: boolean }
  | (Omit<ComponentProps<"input">, "type" | "ref"> & {
      indicatorOnly?: false;
      indeterminate?: boolean;
    });
export function Checkbox(props: Props) {
  if (props.indicatorOnly)
    return (
      <span
        data-ui="checkbox"
        aria-hidden="true"
        data-checked={props.checked}
      />
    );
  const { indicatorOnly, indeterminate, ...rest } = props;
  return (
    <input
      {...rest}
      type="checkbox"
      data-ui="checkbox"
      ref={(node) => {
        if (node) node.indeterminate = !!indeterminate;
      }}
    />
  );
}
