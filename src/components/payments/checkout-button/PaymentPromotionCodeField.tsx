import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface PaymentPromotionCodeFieldProps {
    inputId: string;
    value: string;
    disabled: boolean;
    isPreviewPending: boolean;
    isPreviewDisabled: boolean;
    onChange: (value: string) => void;
    onPreview: () => void;
}

export const PaymentPromotionCodeField = ({
    inputId,
    value,
    disabled,
    isPreviewPending,
    isPreviewDisabled,
    onChange,
    onPreview,
}: PaymentPromotionCodeFieldProps) => (
    <div className="space-y-1">
        <Label htmlFor={inputId} className="text-xs font-normal">
            Kod promocyjny lub bonusowy
        </Label>
        <div className="flex flex-col gap-2 sm:flex-row">
            <Input
                id={inputId}
                value={value}
                onChange={(event) => onChange(event.target.value.toUpperCase())}
                maxLength={40}
                placeholder="np. THEORY20"
                disabled={disabled}
            />
            <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full sm:w-auto"
                disabled={isPreviewDisabled}
                onClick={onPreview}
            >
                {isPreviewPending ? 'Sprawdzam...' : 'Sprawdź'}
            </Button>
        </div>
    </div>
);
