export { Picker, DateField, DateButton } from "./date";
import * as Menu from "@radix-ui/react-dropdown-menu";
import { Checkbox } from "./checkbox";
export { Checkbox };
import { ChevronDown } from "lucide-react";
import * as Dialog from "@radix-ui/react-dialog";
import { Info, X, Search } from "lucide-react";
import { useState, type ReactNode } from "react";
import type { ComponentProps } from "react";
export { Button } from "./button";

type ControlSize = "sm" | "md" | "lg";
export type Sizing = { uiSize?: ControlSize };
export function ControlGroup({
  uiSize = "md",
  ...props
}: ComponentProps<"div"> & Sizing) {
  return <div data-ui-size={uiSize} {...props} />;
}
export function ControlRow(props: ComponentProps<"div"> & Sizing) {
  return <ControlGroup data-ui="control-row" {...props} />;
}
export function Input({ uiSize, ...props }: ComponentProps<"input"> & Sizing) {
  return <input data-ui="input" data-ui-size={uiSize} {...props} />;
}
export function Select({
  uiSize,
  compact = false,
  ...props
}: ComponentProps<"select"> & Sizing & { compact?: boolean }) {
  return (
    <select
      data-ui-size={uiSize}
      data-ui="select"
      data-compact={compact}
      {...props}
    />
  );
}
export { Segmented, SegmentedChoice, ToggleButton } from "./segmented";
export { ChoiceButton } from "./choice";
export function Pill(props: ComponentProps<"button">) {
  return <button type="button" data-ui="pill" {...props} />;
}
export function Badge(props: ComponentProps<"span">) {
  return <span data-ui="badge" {...props} />;
}

export function HelpNote({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="help-note">
      <strong>{title}</strong>
      <div>{children}</div>
    </div>
  );
}
export function InfoButton({
  inline = false,
  label,
  pt,
  children,
}: {
  inline?: boolean;
  label: string;
  pt: boolean;
  children: ReactNode;
}) {
  const trigger = {
    className: "info-trigger",
    "aria-label": label,
    title: label,
  };
  const icon = <Info size={17} aria-hidden />;
  if (inline)
    return (
      <details>
        <summary {...trigger}>{icon}</summary>
        {children}
      </details>
    );
  return (
    <Dialog.Root>
      <Dialog.Trigger type="button" {...trigger}>
        {icon}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="help-backdrop" />
        <Dialog.Content className="help-panel" aria-describedby={undefined}>
          <div>
            <Dialog.Title>{label}</Dialog.Title>
            <Dialog.Close type="button" aria-label={pt ? "Fechar" : "Close"}>
              <X size={17} />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function ActionButton({
  tone = "neutral",
  ...props
}: ComponentProps<"button"> & { tone?: "neutral" | "primary" | "danger" }) {
  return <button type="button" data-ui="action" data-tone={tone} {...props} />;
}
export function CloseButton({ label }: { label: string }) {
  return (
    <Dialog.Close className="ui-close" aria-label={label}>
      <X size={16} />
    </Dialog.Close>
  );
}

export {
  AccordionRow,
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "./accordion";

export function EmptyState({
  icon,
  title,
  description,
  children,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="empty" data-ui="empty">
      <span>{icon}</span>
      <h2>{title}</h2>
      <p>{description}</p>
      {children}
    </section>
  );
}

export function MultiSelect({
  label,
  all,
  compact = false,
  selectAll = true,
  options,
  value,
  onChange,
  pt,
}: {
  label: string;
  all: string;
  compact?: boolean;
  selectAll?: boolean;
  options: string[];
  value: number[];
  onChange: (value: number[]) => void;
  pt: boolean;
}) {
  const [open, setOpen] = useState(false);
  const every = options.length > 0 && value.length === options.length;
  const text =
    compact && value.length && (!every || !selectAll)
      ? all + " · " + value.length
      : value.length === 0 || every
        ? all
        : value.length === 1
          ? options[value[0]]
          : value.length + (pt ? " tipos" : " types");
  return (
    <Menu.Root modal={false} open={open} onOpenChange={setOpen}>
      <Menu.Trigger
        className="multi-select"
        aria-label={label === all ? text : label + " · " + text}
      >
        <span>{text}</span>
        <ChevronDown size={15} />
      </Menu.Trigger>

      <Menu.Content
        className="multi-options"
        onEscapeKeyDown={() => setOpen(false)}
        align="start"
        sideOffset={5}
        collisionPadding={9}
      >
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
      </Menu.Content>
    </Menu.Root>
  );
}

export function DialogActions(props: ComponentProps<"div">) {
  return <div data-ui="dialog-actions" {...props} />;
}

export function RecipeSearch({
  pt,
  value,
  onChange,
}: {
  pt: boolean;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label data-ui="recipe-search">
      <Search size={17} aria-hidden />
      <Input
        type="search"
        aria-label={pt ? "Nome ou ingrediente" : "Name or ingredient"}
        placeholder={pt ? "Receita ou ingrediente" : "Recipe or ingredient"}
        value={value}
        autoComplete="off"
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

export function StableLabel({
  labels,
  value,
}: {
  labels: readonly string[];
  value: string;
}) {
  return (
    <span data-ui="stable-label">
      {labels.map((label) => (
        <span key={label} aria-hidden={label !== value}>
          {label}
        </span>
      ))}
    </span>
  );
}
