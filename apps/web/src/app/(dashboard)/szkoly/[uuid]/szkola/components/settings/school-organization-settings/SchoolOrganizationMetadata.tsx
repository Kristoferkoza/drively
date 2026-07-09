import Link from 'next/link';

import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { formatDateTime } from '@/lib/formatters/date';
import { schoolRoutes } from '@/lib/routes';

import type { SchoolSettingsOrganization } from '../../../lib/settings/schemas';

interface StatTileProps {
    label: string;
    value: number | string;
    href?: string;
}

const StatTile = ({ label, value, href }: StatTileProps) => {
    const content = (
        <div className="bg-muted/40 hover:bg-muted/70 rounded-xl border p-4 transition-colors">
            <p className="text-muted-foreground text-sm">{label}</p>
            <p className="mt-1 text-2xl font-bold">{value}</p>
        </div>
    );

    if (!href) return content;

    return (
        <Link href={href} className="block">
            {content}
        </Link>
    );
};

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
                    organization.isRegistryVerified ? 'default' : 'secondary'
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

interface SchoolJoinCodeFieldProps {
    joinCode: string;
}

export const SchoolJoinCodeField = ({ joinCode }: SchoolJoinCodeFieldProps) => (
    <div className="space-y-2">
        <Label htmlFor="joinCode">Kod dołączenia</Label>
        <Input
            id="joinCode"
            value={joinCode}
            readOnly
            aria-describedby="joinCode-help"
        />
        <p id="joinCode-help" className="text-muted-foreground text-xs">
            Kod służy do wysyłania próśb o dołączenie do kadry szkoły.
        </p>
    </div>
);

interface SchoolOrganizationStatsProps {
    schoolUuid: string;
    organization: SchoolSettingsOrganization;
}

export const SchoolOrganizationStats = ({
    schoolUuid,
    organization,
}: SchoolOrganizationStatsProps) => (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
            label="Aktywni pracownicy"
            value={organization.activeStaffCount}
            href={schoolRoutes.staff.format({ schoolUuid })}
        />
        <StatTile
            label="Aktywne pojazdy"
            value={organization.activeVehiclesCount}
            href={schoolRoutes.vehicles.format({ schoolUuid })}
        />
        <StatTile
            label="Aktywne oferty kursów"
            value={organization.activeCourseOffersCount}
            href={schoolRoutes.pricing.format({ schoolUuid })}
        />
        <StatTile
            label="Aktywni kursanci"
            value={organization.activeStudentsCount}
            href={schoolRoutes.students.format({ schoolUuid })}
        />
    </div>
);
