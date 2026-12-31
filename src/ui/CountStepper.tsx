import { maxMeals, maxSnacks } from "../mealSlots";
import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { Button, Input } from "./index";

export function CountStepper({ id, name, pt, snack, values, onChange }: {
  id: string;
  name?: string;
  pt: boolean;
  snack: boolean;
  values: number[];
  onChange: (values: number[]) => void;
}) {
  const [empty, setEmpty] = useState(false);
  const label = snack
    ? pt ? "Lanches por dia" : "Snacks per day"
    : pt ? "Refeições por dia" : "Meals per day";
  const max = snack ? maxSnacks : maxMeals;
  const min = snack ? 0 : 1;
  const low = Math.min(...values);
  const high = Math.max(...values);
  function adjust(delta: number) {
    setEmpty(false);
    onChange(values.map(n => Math.max(min, Math.min(max, n + delta))));
  }
  return (
    <div className="profile-field meal-count">
      <div className="field-title"><label htmlFor={id}>{label}</label></div>
      <div className="count-stepper" role="group" aria-label={label}>
        <Button type="button" variant="secondary" disabled={high === min}
          aria-label={(pt ? "Diminuir " : "Decrease ") + label.toLowerCase()}
          onClick={() => adjust(-1)}>
          <Minus aria-hidden size={16} />
        </Button>
        <Input id={id} name={name} type="text" inputMode="numeric"
          value={empty || low !== high ? "" : String(low)}
          placeholder={low === high ? undefined : low + "–" + high}
          onFocus={e => e.currentTarget.select()}
          onClick={e => e.currentTarget.select()}
          onBlur={() => setEmpty(false)}
          onKeyDown={e => {
            if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
            e.preventDefault();
            adjust(e.key === "ArrowUp" ? 1 : -1);
          }}
          onChange={e => {
            const value = e.currentTarget.value;
            setEmpty(!value);
            if (/^[0-9]$/.test(value) && Number(value) >= min && Number(value) <= max)
              onChange(values.map(() => Number(value)));
          }}
        />
        <Button type="button" variant="secondary" disabled={low === max}
          aria-label={(pt ? "Aumentar " : "Increase ") + label.toLowerCase()}
          onClick={() => adjust(1)}>
          <Plus aria-hidden size={16} />
        </Button>
        <span aria-live="polite" className="sr-only">{low === high ? low : low + "–" + high}</span>
      </div>
    </div>
  );
}
