import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

interface CheckboxFilterOptionProps {
    checked: boolean;
    id: string;
    label: string;
    onCheckedChange: (checked: boolean) => void;
}

export const CheckboxFilterOption = ({
    checked,
    id,
    label,
    onCheckedChange,
}: CheckboxFilterOptionProps) => (
    <div className="flex items-start gap-3">
        {/* items-start, plus 2px, so the box sits on the optical centre of the
            FIRST line: (20px line - 16px box) / 2. items-center would centre it
            against the whole label, which drifts off on the two-line options. */}
        <Checkbox
            className="mt-0.5"
            id={id}
            checked={checked}
            onCheckedChange={(nextChecked) =>
                onCheckedChange(nextChecked === true)
            }
        />
        <Label
            htmlFor={id}
            className="items-start text-sm leading-5 font-normal max-sm:min-h-11"
        >
            {label}
        </Label>
    </div>
);
