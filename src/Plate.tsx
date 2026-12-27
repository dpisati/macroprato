import { Utensils } from "lucide-react";
import { allRecipes } from "./food";
export function Plate({ id }: { id: number }) {
  if (allRecipes[id]?.personal)
    return (
      <span className="plate-photo personal-plate" aria-hidden>
        <Utensils size={24} />
      </span>
    );
  return (
    <img
      className="plate-photo"
      loading="lazy"
      decoding="async"
      src={"/meals/" + id + ".webp"}
      alt=""
      width="440"
      height="440"
    />
  );
}
