import { Segmented, ToggleButton } from "./ui";
export function MatchMode({
  pt,
  any,
  change,
}: {
  pt: boolean;
  any: boolean;
  change: (v: boolean) => void;
}) {
  const label = pt ? "Combinar filtros" : "Match filters";
  return (
    <div className="match-mode">
      <span>{label}</span>
      <Segmented uiSize="sm" aria-label={label}>
        <ToggleButton aria-pressed={!any} onClick={() => change(false)}>
          {pt ? "E" : "AND"}
        </ToggleButton>
        <ToggleButton aria-pressed={any} onClick={() => change(true)}>
          {pt ? "OU" : "OR"}
        </ToggleButton>
      </Segmented>
    </div>
  );
}
