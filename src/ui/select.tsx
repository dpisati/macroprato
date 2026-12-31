import * as Menu from "@radix-ui/react-dropdown-menu";
import { Check, ChevronDown } from "lucide-react";
import {
  Children,
  isValidElement,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { Checkbox } from "./checkbox";
import type { Sizing } from "./index";

type Single = Sizing &
  Pick<
    ComponentProps<"button">,
    | "disabled"
    | "id"
    | "aria-label"
    | "aria-invalid"
    | "aria-describedby"
    | "name"
  > & {
    multiple?: false;
    columns?: {
      label: string;
      detail: string;
      describe: (value: string) => string;
    };
    compact?: boolean;
    value: string | number;
    children: ReactNode;
    onValueChange: (value: string) => void;
  };
type Multiple = {
  multiple: true;
  label: string;
  all: string;
  compact?: boolean;
  selectAll?: boolean;
  extraFilter?: { label: string; checked: boolean; onChange: (checked: boolean) => void };
  options: string[];
  value: number[];
  onChange: (value: number[]) => void;
  pt: boolean;
};

function multipleLabel({
  options,
  value,
  compact,
  selectAll = true,
  all,
  pt,
}: Multiple) {
  const every = options.length > 0 && value.length === options.length;
  const text =
    compact && value.length && (!every || !selectAll)
      ? all + " · " + value.length
      : value.length === 0 || every
        ? all
        : value.length === 1
          ? options[value[0]]
          : value.length + (pt ? " tipos" : " types");
  return text;
}

function MultipleItems({
  options,
  value,
  selectAll = true,
  all,
  pt,
  onChange,
  extraFilter,
}: Multiple) {
  const every = options.length > 0 && value.length === options.length;
  return (
    <>
      {extraFilter && (
        <>
          <Menu.CheckboxItem
            checked={extraFilter.checked}
            onSelect={(e) => e.preventDefault()}
            onCheckedChange={extraFilter.onChange}
          >
            <Checkbox indicatorOnly checked={extraFilter.checked} />
            {extraFilter.label}
          </Menu.CheckboxItem>
          <Menu.Separator />
        </>
      )}
      {(selectAll ? [all, ...options] : options).map((title, n) => {
        const i = selectAll ? n - 1 : n,
          active = i === -1 ? every : value.includes(i);
        return (
          <Menu.CheckboxItem
            key={i}
            checked={active}
            onSelect={(e) => e.preventDefault()}
            onCheckedChange={() =>
              onChange(
                i < 0
                  ? every
                    ? []
                    : options.map((_, k) => k)
                  : active
                    ? value.filter((k) => k !== i)
                    : [...value, i],
              )
            }
          >
            <Checkbox indicatorOnly checked={active} />
            {i === -1 ? (pt ? "Selecionar tudo" : "Select all") : title}
          </Menu.CheckboxItem>
        );
      })}
      <Menu.Separator />
      <Menu.Item>{pt ? "Concluir" : "Done"}</Menu.Item>
    </>
  );
}

export function Select(props: Single | Multiple) {
  const [open, setOpen] = useState(false);
  const single = props.multiple ? undefined : props;
  const options = Children.toArray(single?.children).filter(
    (child): child is import("react").ReactElement<ComponentProps<"option">> =>
      isValidElement<ComponentProps<"option">>(child) &&
      child.type === "option",
  );
  const text = props.multiple
    ? props.extraFilter?.checked && (!props.value.length || props.value.length === props.options.length)
      ? props.extraFilter.label
      : multipleLabel(props)
    : options.find(
        (option) => String(option.props.value) === String(props.value),
      )?.props.children;
  const label = props.multiple
    ? props.label === props.all
      ? String(text)
      : props.label + " · " + text
    : props["aria-label"];

  return (
    <Menu.Root modal={false} open={open} onOpenChange={setOpen}>
      <Menu.Trigger
        type="button"
        data-ui="select"
        data-ui-size={single?.uiSize}
        data-compact={!!single?.compact}
        className={props.multiple ? "multi-select" : undefined}
        name={single?.name}
        value={single?.value}
        id={single?.id}
        disabled={single?.disabled}
        aria-invalid={single?.["aria-invalid"]}
        aria-describedby={single?.["aria-describedby"]}
        aria-label={label}
      >
        <span>{text}</span>
        {!single?.compact && <ChevronDown aria-hidden size={16} />}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          data-columns={single?.columns ? true : undefined}
          data-multiple={props.multiple || undefined}
          className="multi-options"
          onEscapeKeyDown={() => setOpen(false)}
          align="start"
          sideOffset={5}
          collisionPadding={9}
          loop
        >
          {props.multiple ? (
            <MultipleItems {...props} />
          ) : (
            <Menu.RadioGroup
              value={String(props.value)}
              onValueChange={props.onValueChange}
            >
              {props.columns && (
                <div className="select-head" aria-hidden="true">
                  <span>{props.columns.label}</span>
                  <span>{props.columns.detail}</span>
                </div>
              )}
              {options.map(({ props: option }) => (
                <Menu.RadioItem
                  key={String(option.value)}
                  value={String(option.value)}
                  data-value={option.value}
                  disabled={option.disabled}
                >
                  <span className="select-indicator">
                    <Menu.ItemIndicator>
                      <Check size={16} />
                    </Menu.ItemIndicator>
                  </span>
                  {props.columns ? (
                    <>
                      <span>{option.children}</span>
                      <span className="select-detail">
                        <span className="sr-only">{props.columns.detail} </span>
                        {props.columns.describe(String(option.value))}
                      </span>
                    </>
                  ) : option.children}
                </Menu.RadioItem>
              ))}
            </Menu.RadioGroup>
          )}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
