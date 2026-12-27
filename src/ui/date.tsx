import { Button } from "./button";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { dateKey, offsetDate } from "../calendar";
export function TodayBadge({ pt }: { pt: boolean }) {
  return <span className="today-badge">{pt ? "Hoje" : "Today"}</span>;
}
export function Picker({
  pt,
  weekly,
  min,
  selected,
  today,
  pick,
}: {
  pt: boolean;
  weekly: boolean;
  min?: string;
  selected: Date;
  today: string;
  pick: (d: Date) => void;
}) {
  const [month, setMonth] = useState(
    new Date(selected.getFullYear(), selected.getMonth(), 1, 12),
  );
  const language = pt ? "pt-BR" : "en-US";
  const now = new Date(today + "T12:00:00");
  const todayLabel = pt ? "Hoje" : "Today";
  const first = offsetDate(month, -((month.getDay() + 6) % 7));
  const title = month.toLocaleDateString(language, {
    month: "long",
    year: "numeric",
  });
  const day = (d: Date) =>
    d.toLocaleDateString(language, { dateStyle: "full" });
  const nav = (delta: number) =>
    setMonth(new Date(month.getFullYear(), month.getMonth() + delta, 1, 12));
  return (
    <div className="picker">
      <div className="spread">
        <button
          aria-label={pt ? "Mês anterior" : "Previous month"}
          disabled={!!min && dateKey(month) <= min}
          onClick={() => nav(-1)}
        >
          <ChevronLeft />
        </button>
        <b aria-live="polite">{title}</b>
        <button
          aria-label={pt ? "Próximo mês" : "Next month"}
          onClick={() => nav(1)}
        >
          <ChevronRight />
        </button>
      </div>
      <div className="pickrow">
        {Array.from({ length: 7 }, (_, i) => (
          <small key={i}>
            {offsetDate(first, i).toLocaleDateString(language, {
              weekday: "short",
            })}
          </small>
        ))}
      </div>
      {Array.from({ length: 6 }, (_, r) => {
        const start = offsetDate(first, 7 * r),
          end = offsetDate(start, 6);
        const days = Array.from({ length: 7 }, (_, i) => offsetDate(start, i));
        const content = (date: Date) => (
          <span
            title={dateKey(date) === today ? todayLabel : undefined}
            className={date.getMonth() !== month.getMonth() ? "muted" : ""}
            aria-current={dateKey(date) === today ? "date" : undefined}
          >
            {date.getDate()}
          </span>
        );
        return weekly ? (
          <button
            key={r}
            className="pickrow"
            aria-label={
              day(start) +
              (pt ? " a " : " to ") +
              day(end) +
              (days.some((a) => dateKey(a) === today)
                ? " · " + todayLabel + " " + day(now)
                : "")
            }
            aria-pressed={days.some((a) => dateKey(a) === dateKey(selected))}
            onClick={() => pick(offsetDate(start, (selected.getDay() + 6) % 7))}
          >
            {days.map((a) => (
              <div key={dateKey(a)}>{content(a)}</div>
            ))}
          </button>
        ) : (
          <div className="pickrow" key={r}>
            {days.map((a) => (
              <button
                key={dateKey(a)}
                data-date={dateKey(a)}
                disabled={!!min && dateKey(a) < min}
                aria-label={
                  (dateKey(a) === today ? todayLabel + " · " : "") + day(a)
                }
                aria-pressed={dateKey(a) === dateKey(selected)}
                onClick={() => pick(a)}
              >
                {content(a)}
              </button>
            ))}
          </div>
        );
      })}
      <Button
        variant="secondary"
        type="button"
        className="picker-today"
        disabled={!!min && today < min}
        onClick={() => pick(now)}
      >
        <CalendarDays size={16} aria-hidden />
        {todayLabel} –{" "}
        {now.toLocaleDateString(language, {
          day: "numeric",
          month: "short",
          year: "numeric",
        })}
      </Button>
    </div>
  );
}

import * as Dialog from "@radix-ui/react-dialog";
import { CalendarDays, X } from "lucide-react";
import type { ComponentProps } from "react";
export function DateButton(props: ComponentProps<"button">) {
  return (
    <button
      type="button"
      data-ui="date-field"
      aria-haspopup="dialog"
      {...props}
    />
  );
}
export function DateField({
  pt,
  value,
  display,
  min,
  label,
  onChange,
}: {
  pt: boolean;
  value: string;
  display?: string;
  min?: string;
  label: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const date = new Date(value + "T12:00:00");
  const formatted =
    display ??
    date.toLocaleDateString(pt ? "pt-BR" : "en-US", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <DateButton aria-label={label + " · " + formatted}>
          <CalendarDays size={16} />
          {formatted}
        </DateButton>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay date-overlay" />
        <Dialog.Content
          className="dialog date-dialog"
          aria-describedby={undefined}
        >
          <div className="spread">
            <Dialog.Title>{label}</Dialog.Title>
            <Dialog.Close
              className="ui-close"
              aria-label={pt ? "Fechar" : "Close"}
            >
              <X size={16} />
            </Dialog.Close>
          </div>
          <Picker
            pt={pt}
            min={min}
            selected={date}
            weekly={false}
            today={dateKey(new Date())}
            pick={(d) => {
              onChange(dateKey(d));
              setOpen(false);
            }}
          />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
