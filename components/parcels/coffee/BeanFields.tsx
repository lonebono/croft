import { ChoiceGroup } from "@/components/ui/ChoiceGroup";
import { TextField } from "@/components/ui/TextField";
import {
  ORIGIN_TYPES,
  ROAST_PROFILES,
  type NewBean,
} from "@/lib/parcels/coffee/types";

// Everything but the name: the brew form takes that from its bean picker
type BeanDetails = Omit<NewBean, "name">;

type BeanFieldsProps = {
  value: BeanDetails;
  onChange: (change: Partial<BeanDetails>) => void;
};

export const BeanFields = ({ value, onChange }: BeanFieldsProps) => (
  <>
    <TextField
      label="roaster"
      value={value.roaster}
      onChange={(roaster) => onChange({ roaster })}
    />
    <ChoiceGroup
      options={ORIGIN_TYPES}
      value={value.originType}
      onChange={(originType) => onChange({ originType })}
    />
    <ChoiceGroup
      options={ROAST_PROFILES}
      value={value.roastProfile}
      onChange={(roastProfile) => onChange({ roastProfile })}
    />
  </>
);
