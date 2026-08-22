import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface PriceRangeFiltersProps {
    cenaOd: string;
    cenaDo: string;
    onPriceFromChange: (value: string | null) => void;
    onPriceToChange: (value: string | null) => void;
}

export const PriceRangeFilters = ({
    cenaOd,
    cenaDo,
    onPriceFromChange,
    onPriceToChange,
}: PriceRangeFiltersProps) => (
    <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
            <Label htmlFor="price-from">Cena od</Label>
            <Input
                id="price-from"
                type="number"
                min="0"
                inputMode="numeric"
                placeholder="np. 3000"
                value={cenaOd}
                onChange={(event) => onPriceFromChange(event.target.value)}
            />
        </div>

        <div className="space-y-2">
            <Label htmlFor="price-to">Cena do</Label>
            <Input
                id="price-to"
                type="number"
                min="0"
                inputMode="numeric"
                placeholder="np. 4500"
                value={cenaDo}
                onChange={(event) => onPriceToChange(event.target.value)}
            />
        </div>
    </div>
);
