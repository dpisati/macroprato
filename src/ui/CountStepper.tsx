import { maxMeals, maxSnacks } from "../mealSlots";
import { useState } from "react";
import { NumberStepper } from "./index";

export function CountStepper({
  id,
  name,
  pt,
  snack,
  values,
  onChange,
}: {
  id: string;
  name?: string;
  pt: boolean;
  snack: boolean;
  values: number[];
  onChange: (values: number[]) => void;
}) {
  const [empty, setEmpty] = useState(false);
  const label = snack
    ? pt
      ? "Lanches por dia"
      : "Snacks per day"
    : pt
      ? "Refeições por dia"
      : "Meals per day";
  const max = snack ? maxSnacks : maxMeals;
  const min = snack ? 0 : 1;
  const low = Math.min(...values);
  const high = Math.max(...values);
  function adjust(delta: number) {
    setEmpty(false);
    onChange(values.map((n) => Math.max(min, Math.min(max, n + delta))));
  }
  return (
    <div className="profile-field meal-count">
      <div className="field-title">
        <label htmlFor={id}>{label}</label>
      </div>
      <NumberStepper
        label={label.toLowerCase()}
        pt={pt}
        atMin={high === min}
        atMax={low === max}
        onStep={adjust}
        id={id}
        name={name}
        type="text"
        inputMode="numeric"
        value={empty || low !== high ? "" : String(low)}
        placeholder={low === high ? undefined : low + "–" + high}
        onBlur={() => setEmpty(false)}
        onChange={(e) => {
          const value = e.currentTarget.value;
          setEmpty(!value);
          if (
            /^[0-9]$/.test(value) &&
            Number(value) >= min &&
            Number(value) <= max
          )
            onChange(values.map(() => Number(value)));
        }}
      />
    </div>
  );
}
