import { Pressable, View } from 'react-native';

import { ChevronRight } from 'lucide-react-native';

import { Badge, Text } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useThemeColors } from '@/theme/useThemeColors';

import { type Vehicle } from './api';
import { VEHICLE_STATUS, VEHICLE_TRANSMISSION } from './status';
import { describeValidity } from './validity';

/**
 * One car in the fleet.
 *
 * It used to be a card printing all three validity dates and an "Aktywny"
 * badge. Most cars in a working fleet are active and most papers are valid, so
 * the row spent five lines saying nothing was wrong. The badge marks a car that
 * is not simply available, and the dates collapse to the one that decides
 * whether the car can be driven: the paper that has expired, or the next one
 * due. The detail screen still lists them all.
 */
export function VehicleRow({
    vehicle,
    onPress,
    first = false,
    last = false,
}: {
    vehicle: Vehicle;
    onPress?: () => void;
    /** The row paints its own surface and rules: no Group wraps a list. */
    first?: boolean;
    last?: boolean;
}) {
    const colors = useThemeColors();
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

    const body = (
        <>
            <View className="flex-1 gap-0.5">
                <View className="flex-row items-center gap-2">
                    <Text weight="bold" className="shrink">
                        {`${vehicle.brand} ${vehicle.model}`}
                        {vehicle.year ? ` · ${vehicle.year}` : ''}
                    </Text>
                    {vehicle.status !== 'ACTIVE' && (
                        <Badge variant={status.variant}>{status.label}</Badge>
                    )}
                </View>

                <Text className="text-dense text-muted-foreground">
                    {[
                        vehicle.registrationNumber,
                        `kat. ${vehicle.licenseCategory}`,
                        VEHICLE_TRANSMISSION[vehicle.transmission],
                    ]
                        .filter(Boolean)
                        .join(' · ')}
                </Text>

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
            </View>

            {onPress && (
                <ChevronRight size={20} color={colors['muted-foreground']} />
            )}
        </>
    );

    const className = cn(
        'flex-row items-center gap-3 border-b border-border bg-card px-5 py-3',
        first && 'border-t',
        last && 'border-b-0',
    );

    if (!onPress) {
        return (
            <View className={className} accessible>
                {body}
            </View>
        );
    }

    return (
        <Pressable
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={`${vehicle.brand} ${vehicle.model}, ${status.label}`}
            className={cn(className, 'active:bg-muted')}
        >
            {body}
        </Pressable>
    );
}
