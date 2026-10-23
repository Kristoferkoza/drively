import type { BadgeVariant } from '@/components/ui/badge';

import { formatDaysPl } from '@/utils/pluralize-pl';
import { safeGet } from '@/utils/safe-get';

import type { SchoolVehicle } from './schemas';
import { getVehicleName } from './vehicle-name';

type VehicleStatus = SchoolVehicle['status'];

interface DateStatus {
    label: string;
    variant: BadgeVariant;
}

// A retired car is off the road, so its papers lapsing is nothing to act on.
const WATCHES_DEADLINES: Record<VehicleStatus, boolean> = {
    ACTIVE: true,
    SERVICE: true,
    RETIRED: false,
};

// Null lets the dates decide.
const STATUS_PRIORITY: Record<VehicleStatus, number | null> = {
    SERVICE: 0,
    ACTIVE: null,
    RETIRED: 3,
};

const startOfDay = (value: Date) => {
    const day = new Date(value);
    day.setHours(0, 0, 0, 0);
    return day;
};

const getDaysUntil = (dateValue: string | null, today: Date) => {
    if (!dateValue) return null;

    // Both ends are local midnights, so a clock change leaves an hour to round away.
    return Math.round(
        (startOfDay(new Date(dateValue)).getTime() -
            startOfDay(today).getTime()) /
            (1000 * 60 * 60 * 24),
    );
};

const classifyDaysUntil = (days: number): 'expired' | 'soon' | 'valid' => {
    if (days < 0) return 'expired';
    return days <= 30 ? 'soon' : 'valid';
};

export const getDateStatus = (
    dateValue: string | null,
    status: VehicleStatus,
    today = new Date(),
): DateStatus | null => {
    if (!safeGet(WATCHES_DEADLINES, status)) return null;

    const daysUntil = getDaysUntil(dateValue, today);

    if (daysUntil === null) {
        return { label: 'Brak terminu', variant: 'warning' };
    }

    const state = classifyDaysUntil(daysUntil);
    switch (state) {
        case 'expired':
            return { label: 'Po terminie', variant: 'destructive' };
        case 'soon':
            return {
                label: `Za ${formatDaysPl(daysUntil)}`,
                variant: 'warning',
            };
        case 'valid':
            return { label: 'Aktualne', variant: 'success' };
        default: {
            const unhandled: never = state;
            return unhandled;
        }
    }
};

// Inspection and OC are required, so a missing one is a badge of its own; AC is optional.
const DEADLINES = [
    { key: 'inspectionValidUntil', name: 'Przegląd', missingName: 'przeglądu' },
    { key: 'insuranceValidUntil', name: 'OC', missingName: 'OC' },
    { key: 'autocascoValidUntil', name: 'AC', missingName: null },
] as const;

// The one badge a fleet row has room for: a lapsed paper, then a missing
// required date, then the nearest of the rest.
export const getNearestDeadlineStatus = (
    vehicle: SchoolVehicle,
    today = new Date(),
): DateStatus | null => {
    if (!safeGet(WATCHES_DEADLINES, vehicle.status)) return null;

    const nearest = DEADLINES.flatMap(({ key, name }) => {
        const value = safeGet(vehicle, key);
        const days = getDaysUntil(value, today);
        return days === null ? [] : [{ name, value, days }];
    }).sort((first, second) => first.days - second.days)[0];
    const status = nearest
        ? getDateStatus(nearest.value, vehicle.status, today)
        : null;

    const missing = DEADLINES.flatMap(({ key, missingName }) =>
        missingName && safeGet(vehicle, key) === null ? [missingName] : [],
    );
    if (missing.length > 0 && status?.variant !== 'destructive') {
        return {
            label: `Brak daty ${missing.join(' i ')}`,
            variant: 'warning',
        };
    }
    if (!nearest || !status || status.variant === 'success') return status;

    return {
        label: `${nearest.name} ${status.label.toLowerCase()}`,
        variant: status.variant,
    };
};

const getServicePriority = (vehicle: SchoolVehicle, today: Date) => {
    const byStatus = safeGet(STATUS_PRIORITY, vehicle.status);
    if (byStatus !== null) return byStatus;

    const inspectionDays = getDaysUntil(vehicle.inspectionValidUntil, today);
    const insuranceDays = getDaysUntil(vehicle.insuranceValidUntil, today);
    // Autocasco is optional, so a missing AC never flags the vehicle, but an
    // AC that IS set and lapsing should surface it like any other deadline.
    const autocascoDays = getDaysUntil(vehicle.autocascoValidUntil, today);
    const states = [inspectionDays, insuranceDays, autocascoDays]
        .filter((days): days is number => days !== null)
        .map(classifyDaysUntil);

    if (inspectionDays === null || insuranceDays === null) return 1;
    if (states.includes('expired')) return 0;
    if (states.includes('soon')) return 1;

    return 2;
};

export const sortByServicePriority = (
    vehicles: SchoolVehicle[],
    today = new Date(),
) =>
    [...vehicles].sort((first, second) => {
        const priorityDiff =
            getServicePriority(first, today) -
            getServicePriority(second, today);
        if (priorityDiff !== 0) return priorityDiff;

        return getVehicleName(first).localeCompare(
            getVehicleName(second),
            'pl',
        );
    });
