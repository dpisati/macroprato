import { Badge } from "./index";
import { inMacroOrder } from "../macroLegend";
import { translator } from "../i18n";

export function MacroBadges({ total, pt }: { total: number[]; pt: boolean }) {
  const t = translator(pt);
  const names = [t("Proteínas"), t("Carboidratos"), t("Gorduras")];
  return (
    <small className="mini">
      {inMacroOrder(["P", "C", t("G")], (letter, i) => {
        const grams = Math.round(total[i + 1]).toLocaleString(
          pt ? "pt-BR" : "en-US",
        );
        return (
          <Badge
            key={letter}
            aria-label={names[i] + " " + grams + " g"}
            data-nutrient={i + 1}
            className={"color" + i}
          >
            {grams}g {letter}
          </Badge>
        );
      })}
    </small>
  );
}
