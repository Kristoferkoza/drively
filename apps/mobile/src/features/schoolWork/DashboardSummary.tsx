import { View } from 'react-native';

import {
    Car,
    Star,
    UserCog,
    Users,
    type LucideIcon,
} from 'lucide-react-native';

import { MetricTile } from '@/components/ui';
import {
    hasAnyCapability,
    hasCapability,
    type CapabilityName,
} from '@/lib/permissions/capabilities';
import { type Capabilities } from '@/lib/permissions/workPermissions';
import { plural } from '@/lib/plural';

import { type SchoolDashboard } from './dashboardApi';

type MetricCard = {
    key: string;
    label: string;
    value: string;
    helper: string;
    icon: LucideIcon;
};

// The sections whose summaries this component can render. Single source of truth
// so the home screen can skip the heavier dashboard fetch entirely when none is
// viewable (a pure instructor) without drifting from what the cards actually gate.
const DASHBOARD_SUMMARY_CAPABILITIES: CapabilityName[] = [
    'students:view',
    'staff:view',
    'vehicles:view',
    'reviews:view',
];

export function canSeeDashboardSummary(capabilities: Capabilities): boolean {
    return hasAnyCapability(capabilities, DASHBOARD_SUMMARY_CAPABILITIES);
}

// Manager KPI cards for the school-work home. Each card is gated by the same
// section-view permission the backend uses to populate (vs. zero) its summary,
// so we never show a misleading "0" to someone who simply can't view that area.
// A pure instructor sees no cards here, their lesson-focused dashboard is D03.
export function DashboardSummary({
    capabilities,
    data,
}: {
    capabilities: Capabilities;
    data: SchoolDashboard;
}) {
    const cards: MetricCard[] = [];

    if (hasCapability(capabilities, 'students:view')) {
        cards.push({
            key: 'students',
            label: 'Aktywni kursanci',
            value: String(data.students.activeStudents),
            helper: `+${data.students.newStudentsThisMonth} w tym miesiącu`,
            icon: Users,
        });
    }
    if (hasCapability(capabilities, 'staff:view')) {
        const { totalCount, presentCount, pendingCount } = data.staff;
        cards.push({
            key: 'staff',
            label: 'Kadra',
            value: String(totalCount),
            helper:
                pendingCount > 0
                    ? `Obecni: ${presentCount} · ${pendingCount} ${plural(pendingCount, 'oczekuje', 'oczekują', 'oczekuje')}`
                    : `Obecni: ${presentCount}`,
            icon: UserCog,
        });
    }
    if (hasCapability(capabilities, 'vehicles:view')) {
        cards.push({
            key: 'vehicles',
            label: 'Dostępne pojazdy',
            value: String(data.vehicles.availableCount),
            helper: `z ${data.vehicles.allCount} w flocie`,
            icon: Car,
        });
    }
    if (hasCapability(capabilities, 'reviews:view')) {
        cards.push({
            key: 'reviews',
            label: 'Średnia ocena',
            value: data.reviews.averageRating.toFixed(1),
            helper: `Zdawalność ${data.reviews.passRate}%`,
            icon: Star,
        });
    }

    if (cards.length === 0) return null;

    return (
        <View className="flex-row flex-wrap justify-between gap-y-3">
            {cards.map((card) => (
                <MetricTile
                    key={card.key}
                    className="w-[48%]"
                    label={card.label}
                    value={card.value}
                    helper={card.helper}
                    icon={card.icon}
                />
            ))}
        </View>
    );
}
