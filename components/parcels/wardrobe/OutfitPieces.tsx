import type { ClothingItem } from "@/lib/parcels/wardrobe/types";
import { ColourBox } from "./ColourBox";

type OutfitPiecesProps = {
  pieces: ClothingItem[];
  className: string;
};

// Head to toe, one line each. The colour comes first, so a long name is what
// gets cut. Most names already start with it ("cream polo"): not said twice.
export const OutfitPieces = ({ pieces, className }: OutfitPiecesProps) => (
  <ul className={className}>
    {pieces.map(({ id, name, colour }) => (
      <li key={id} className="truncate">
        <ColourBox colour={colour} />
        {!name.toLowerCase().includes(colour) && `${colour} `}
        <span className="text-[var(--text-primary)]">{name}</span>
      </li>
    ))}
  </ul>
);
