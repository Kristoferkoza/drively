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

    return Math.ceil(
        (startOfDay(new Date(dateValue)).getTime() -
            startOfDay(today).getTime()) /
            (1000 * 60 * 60 * 24),
    );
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

    if (daysUntil < 0) {
        return { label: 'Po terminie', variant: 'destructive' };
    }

    if (daysUntil <= 30) {
        return { label: `Za ${formatDaysPl(daysUntil)}`, variant: 'warning' };
    }

    return { label: 'Aktualne', variant: 'success' };
};

const getServicePriority = (vehicle: SchoolVehicle, today: Date) => {
    const byStatus = safeGet(STATUS_PRIORITY, vehicle.status);
    if (byStatus !== null) return byStatus;

    const inspectionDays = getDaysUntil(vehicle.inspectionValidUntil, today);
    const insuranceDays = getDaysUntil(vehicle.insuranceValidUntil, today);
    // Autocasco is optional, so a missing AC never flags the vehicle, but an
    // AC that IS set and lapsing should surface it like any other deadline.
    const autocascoDays = getDaysUntil(vehicle.autocascoValidUntil, today);
    const relevantDays = [inspectionDays, insuranceDays, autocascoDays].filter(
        (days): days is number => days !== null,
    );

    if (inspectionDays === null || insuranceDays === null) return 1;
    if (relevantDays.some((days) => days < 0)) return 0;
    if (relevantDays.some((days) => days <= 30)) return 1;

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
