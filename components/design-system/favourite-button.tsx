import { UiIcon } from "./ui-icon";
import type { CalculatorReference } from "@/lib/calculator-registry";

export function FavouriteButton({
  item,
  saved,
  onToggle,
}: {
  item: CalculatorReference;
  saved: boolean;
  onToggle: (slug: string) => void;
}) {
  const label = saved
    ? `Remove ${item.name} from favourites`
    : `Add ${item.name} to favourites`;
  return (
    <button
      aria-label={label}
      title={label}
      className="favourite-button"
      aria-pressed={saved}
      type="button"
      onClick={() => onToggle(item.slug)}
    >
      <UiIcon name="star" size={18} filled={saved} />
    </button>
  );
}
