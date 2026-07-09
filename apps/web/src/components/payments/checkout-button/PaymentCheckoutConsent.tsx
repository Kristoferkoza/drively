import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

interface PaymentCheckoutConsentProps {
    id: string;
    checked: boolean;
    description: string;
    onCheckedChange: (checked: boolean) => void;
}

export const PaymentCheckoutConsent = ({
    id,
    checked,
    description,
    onCheckedChange,
}: PaymentCheckoutConsentProps) => (
    <div className="flex items-start gap-2 rounded-lg border p-3">
        <Checkbox
            id={id}
            checked={checked}
            onCheckedChange={(nextChecked) => {
                onCheckedChange(nextChecked === true);
            }}
        />
        <Label
            htmlFor={id}
            className="text-muted-foreground text-xs leading-relaxed font-normal"
        >
            {description}
        </Label>
    </div>
);
