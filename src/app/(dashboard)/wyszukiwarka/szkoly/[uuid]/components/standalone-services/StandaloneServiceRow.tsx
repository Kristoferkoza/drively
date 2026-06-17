import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { formatMoney } from '@/lib/formatters/money';
import {
    getSchoolServiceFulfillmentLabel,
    getSchoolServiceTypeLabel,
} from '@/lib/school-services';

import type { PublicSchoolService } from '../../lib/schemas';
import type { SelectedStandaloneServiceSummary } from './types';

interface StandaloneServiceRowProps {
    service: PublicSchoolService;
    selected: boolean;
    quantity: number;
    summary: SelectedStandaloneServiceSummary;
    onSelectionChange: (serviceUuid: string, selected: boolean) => void;
    onQuantityChange: (service: PublicSchoolService, value: number) => void;
}

export const StandaloneServiceRow = ({
    service,
    selected,
    quantity,
    summary,
    onSelectionChange,
    onQuantityChange,
}: StandaloneServiceRowProps) => {
    const quantityInputId = `service-${service.uuid}-quantity`;
    const selectionInputId = `service-${service.uuid}-selected`;

    return (
        <div className="space-y-3 border-b p-4 last:border-b-0">
            <div className="flex gap-3">
                <Checkbox
                    id={selectionInputId}
                    checked={selected}
                    onCheckedChange={(checked) =>
                        onSelectionChange(service.uuid, checked === true)
                    }
                />
                <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                        <Label
                            htmlFor={selectionInputId}
                            className="text-foreground cursor-pointer font-bold"
                        >
                            {service.name}
                        </Label>
                        <Badge showIcon={false}>
                            {getSchoolServiceTypeLabel(service.serviceType)}
                        </Badge>
                        <Badge variant="pending">
                            {getSchoolServiceFulfillmentLabel(
                                service.fulfillmentType,
                            )}
                        </Badge>
                        {summary.hasStudentPrice && (
                            <Badge variant="success" showIcon={false}>
                                cena kursanta
                            </Badge>
                        )}
                    </div>

                    {service.description && (
                        <p className="text-muted-foreground text-sm">
                            {service.description}
                        </p>
                    )}

                    {service.categories.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                            {service.categories.map((category) => (
                                <Badge key={category} showIcon={false}>
                                    Kat. {category}
                                </Badge>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            <div className="grid gap-3 pl-7 sm:grid-cols-[minmax(0,13rem)_1fr] sm:items-end">
                <div className="space-y-2">
                    <Label htmlFor={quantityInputId}>Ilość</Label>
                    <Input
                        id={quantityInputId}
                        type="number"
                        inputMode="numeric"
                        min={service.minQuantity}
                        max={service.maxQuantity}
                        value={quantity}
                        disabled={!selected}
                        onChange={(event) =>
                            onQuantityChange(
                                service,
                                event.currentTarget.valueAsNumber,
                            )
                        }
                    />
                    <p className="text-muted-foreground text-xs">
                        Od {service.minQuantity} do {service.maxQuantity}{' '}
                        {service.unitLabel}.
                    </p>
                </div>

                <div className="space-y-1 sm:text-right">
                    <p className="text-foreground font-bold">
                        {formatMoney(summary.unitPrice)} / {service.unitLabel}
                    </p>
                    {summary.hasStudentPrice && (
                        <p className="text-green-600 text-xs font-bold">
                            Dla kursantów tej szkoły. Standardowo{' '}
                            {formatMoney(summary.regularUnitPrice)} /{' '}
                            {service.unitLabel}.
                        </p>
                    )}
                    {summary.hasQuantityDiscount && (
                        <p className="text-muted-foreground text-xs">
                            Uwzględniono próg ilościowy dla {quantity}{' '}
                            {service.unitLabel}.
                        </p>
                    )}
                    <p className="text-primary text-lg font-bold">
                        {selected
                            ? `Razem ${formatMoney(summary.totalPrice)}`
                            : 'Zaznacz, aby dodać'}
                    </p>
                </div>
            </div>
        </div>
    );
};
