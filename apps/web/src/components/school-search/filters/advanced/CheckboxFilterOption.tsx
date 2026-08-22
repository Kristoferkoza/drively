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
        <Checkbox
            id={id}
            checked={checked}
            onCheckedChange={(nextChecked) =>
                onCheckedChange(nextChecked === true)
            }
        />
        <Label htmlFor={id} className="text-sm leading-5 font-normal">
            {label}
        </Label>
    </div>
);
