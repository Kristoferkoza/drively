import { Badge, NavRow, Text } from '@/components/ui';
import { cn } from '@/lib/cn';

import { type Vehicle } from './api';
import { VEHICLE_STATUS, VEHICLE_TRANSMISSION } from './status';
import { describeValidity } from './validity';

// The dates collapse to the one that decides whether the car can be driven: the
// paper that expired, or the next one due. Most cars in a working fleet are fine,
// so printing all three spent five lines saying nothing was wrong.
export function VehicleRow({
    vehicle,
    onPress,
    first = false,
    last = false,
}: {
    vehicle: Vehicle;
    onPress: () => void;
    /** The row paints its own surface and rules: no Group wraps a list. */
    first?: boolean;
    last?: boolean;
}) {
    const status = VEHICLE_STATUS[vehicle.status];
    const validity = describeValidity(
        [
            {
                label: 'Przegląd',
                genitive: 'przeglądu',
                iso: vehicle.inspectionValidUntil,
                required: true,
            },
            {
                label: 'OC',
                genitive: 'ubezpieczenia OC',
                iso: vehicle.insuranceValidUntil,
                required: true,
            },
            {
                label: 'AC',
                genitive: 'autocasco',
                iso: vehicle.autocascoValidUntil,
                required: false,
            },
        ],
        new Date(),
    );

    return (
        <NavRow
            label={`${vehicle.brand} ${vehicle.model}${vehicle.year ? ` · ${vehicle.year}` : ''}`}
            badge={
                vehicle.status !== 'ACTIVE' && (
                    <Badge variant={status.variant}>{status.label}</Badge>
                )
            }
            description={[
                vehicle.registrationNumber,
                `kat. ${vehicle.licenseCategory}`,
                VEHICLE_TRANSMISSION[vehicle.transmission],
            ]
                .filter(Boolean)
                .join(' · ')}
            accessibilityLabel={`${vehicle.brand} ${vehicle.model}, ${status.label}`}
            onPress={onPress}
            first={first}
            last={last}
            className="bg-card"
        >
            {validity && (
                <Text
                    className={cn(
                        'text-caption',
                        validity.alarming
                            ? 'text-destructive'
                            : 'text-muted-foreground',
                    )}
                    style={{ fontVariant: ['tabular-nums'] }}
                >
                    {validity.text}
                </Text>
            )}
        </NavRow>
    );
}
