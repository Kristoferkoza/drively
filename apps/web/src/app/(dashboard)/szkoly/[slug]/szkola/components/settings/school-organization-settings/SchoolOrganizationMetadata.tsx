import Link from 'next/link';

import { MetricTile } from '@/components/metrics';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';

import { formatDateTime } from '@/lib/formatters/date';
import { schoolRoutes } from '@/lib/routes';
import { DATA_SCOPE_COUNT_NOTES } from '@/lib/work-permissions';

import type { SchoolSettingsOrganization } from '../../../lib/settings/schemas';

interface StatTileProps {
    label: string;
    value: number | string;
    href: string;
    helper?: string;
}

// The drill-down affordance rides the edge, not a fill change: hovering a
// count must not repaint the tile (DESIGN.md, "meaning on the edge").
const StatTile = ({ label, value, href, helper }: StatTileProps) => (
    <Link href={href} className="focus-visible:focus-ring block rounded-lg">
        <MetricTile
            variant="summary"
            label={label}
            value={value}
            helper={helper}
            className="hover:border-primary/60 h-full"
        />
    </Link>
);

interface SchoolRegistryStatusProps {
    organization: SchoolSettingsOrganization;
}

export const SchoolRegistryStatus = ({
    organization,
}: SchoolRegistryStatusProps) => (
    <div className="space-y-2">
        <Label>Status rejestru</Label>
        <div className="bg-muted/40 flex min-h-12 items-center gap-2 rounded-md border px-3 py-2">
            <Badge
                variant={
                    organization.isRegistryVerified ? 'success' : 'default'
                }
            >
                {organization.isRegistryVerified
                    ? 'Zweryfikowana'
                    : 'Niezweryfikowana'}
            </Badge>
            <span className="text-muted-foreground text-sm">
                {formatDateTime(organization.registryVerifiedAt, {
                    fallback: 'Brak daty weryfikacji',
                })}
            </span>
        </div>
    </div>
);

interface SchoolOrganizationStatsProps {
    schoolSlug: string;
    organization: SchoolSettingsOrganization;
}

export const SchoolOrganizationStats = ({
    schoolSlug,
    organization,
}: SchoolOrganizationStatsProps) => (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
            label="Aktywni pracownicy"
            value={organization.activeStaffCount}
            href={schoolRoutes.staff.format({ schoolSlug })}
        />
        <StatTile
            label="Aktywne pojazdy"
            value={organization.activeVehiclesCount}
            href={schoolRoutes.vehicles.format({ schoolSlug })}
        />
        <StatTile
            label="Aktywne oferty kursów"
            value={organization.activeCourseOffersCount}
            href={schoolRoutes.pricing.format({ schoolSlug })}
        />
        <StatTile
            label="Aktywni kursanci"
            value={organization.activeStudentsCount}
            href={schoolRoutes.students.format({ schoolSlug })}
            // Counted over the whole school whoever looks; the list it opens keeps the viewer's reach.
            helper={DATA_SCOPE_COUNT_NOTES.school}
        />
    </div>
);
