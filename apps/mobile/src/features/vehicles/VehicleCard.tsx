import { Pressable, View } from 'react-native';

import { Badge, Card, Text } from '@/components/ui';
import { formatDate, toISODate } from '@/lib/date';

import { type Vehicle } from './api';

// Parity with web lib/status/vehicles.ts (L26-DS-07).
const STATUS: Record<
    Vehicle['status'],
    { label: string; variant: 'success' | 'warning' | 'destructive' }
> = {
    ACTIVE: { label: 'Aktywny', variant: 'success' },
    SERVICE: { label: 'Serwis', variant: 'warning' },
    RETIRED: { label: 'Wycofany', variant: 'destructive' },
};

const TRANSMISSION: Record<Vehicle['transmission'], string> = {
    MANUAL: 'Manualna',
    AUTOMATIC: 'Automatyczna',
};

// True when a validity date (inspection/insurance) is strictly before today.
// String compare of 'YYYY-MM-DD' is timezone-safe (no Date parsing drift).
export function isValidityExpired(iso: string | null, today: Date): boolean {
    if (!iso) return false;
    return iso.slice(0, 10) < toISODate(today);
}

export function VehicleCard({
    vehicle,
    onPress,
}: {
    vehicle: Vehicle;
    onPress?: () => void;
}) {
    const status = STATUS[vehicle.status];
    const today = new Date();

    const card = (
        <Card className="gap-2">
            <View className="flex-row items-start gap-2">
                <View className="flex-1">
                    <Text weight="bold">
                        {`${vehicle.brand} ${vehicle.model}`}
                        {vehicle.year ? ` · ${vehicle.year}` : ''}
                    </Text>
                    {vehicle.registrationNumber && (
                        <Text className="text-dense text-muted-foreground">
                            {vehicle.registrationNumber}
                        </Text>
                    )}
                </View>
                <Badge variant={status.variant}>{status.label}</Badge>
            </View>

            <Text className="text-caption text-muted-foreground">
                {`kat. ${vehicle.licenseCategory} · ${TRANSMISSION[vehicle.transmission]}`}
            </Text>

            <View className="gap-0.5">
                <ValidityLine
                    label="Przegląd"
                    iso={vehicle.inspectionValidUntil}
                    today={today}
                />
                <ValidityLine
                    label="OC"
                    iso={vehicle.insuranceValidUntil}
                    today={today}
                />
                {vehicle.autocascoValidUntil && (
                    <ValidityLine
                        label="AC"
                        iso={vehicle.autocascoValidUntil}
                        today={today}
                    />
                )}
            </View>
        </Card>
    );

    if (!onPress) return card;

    return (
        <Pressable
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={`${vehicle.brand} ${vehicle.model}, ${status.label}`}
            className="active:opacity-70"
        >
            {card}
        </Pressable>
    );
}

function ValidityLine({
    label,
    iso,
    today,
}: {
    label: string;
    iso: string | null;
    today: Date;
}) {
    const expired = isValidityExpired(iso, today);
    return (
        <Text
            className={`text-caption ${expired ? 'text-destructive' : 'text-muted-foreground'}`}
        >
            {`${label}: ${iso ? formatDate(iso) : '—'}`}
            {expired ? ' (wygasł)' : ''}
        </Text>
    );
}
