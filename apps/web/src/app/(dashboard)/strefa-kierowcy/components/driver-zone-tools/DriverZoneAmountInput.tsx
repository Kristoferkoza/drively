import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import type { CostInput } from './data';
import { parseAmount } from './utils';

interface DriverZoneAmountInputProps {
    item: CostInput;
    inputId: string;
    onChange: (id: string, value: number) => void;
}

const DriverZoneAmountInput = ({
    item,
    inputId,
    onChange,
}: DriverZoneAmountInputProps) => (
    <div className="space-y-2">
        <Label htmlFor={inputId}>{item.label}</Label>
        <Input
            id={inputId}
            min={0}
            inputMode="numeric"
            type="number"
            value={item.value}
            onChange={(event) =>
                onChange(item.id, parseAmount(event.target.value))
            }
        />
    </div>
);

export { DriverZoneAmountInput };
