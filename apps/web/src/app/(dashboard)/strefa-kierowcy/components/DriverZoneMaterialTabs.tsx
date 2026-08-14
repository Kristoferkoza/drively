import Link from 'next/link';

import { Badge } from '@/components/ui/badge';

import { cn } from '@/lib/cn';
import { driverZoneRoutes } from '@/lib/routes';

export type DriverZoneMaterialList = 'all' | 'saved' | 'completed';

/** The query value each tab carries, so the choice survives a shared link. */
export const MATERIAL_LIST_PARAM = 'lista';

const TABS: { key: DriverZoneMaterialList; label: string; value?: string }[] = [
    { key: 'all', label: 'Wszystkie' },
    { key: 'saved', label: 'Zapisane', value: 'zapisane' },
    { key: 'completed', label: 'Przerobione', value: 'przerobione' },
];

export const parseDriverZoneMaterialList = (
    value: unknown,
): DriverZoneMaterialList => {
    if (value === 'zapisane') return 'saved';
    if (value === 'przerobione') return 'completed';

    return 'all';
};

interface DriverZoneMaterialTabsProps {
    active: DriverZoneMaterialList;
    savedCount?: number;
    completedCount?: number;
}

/**
 * One catalogue, three views of it.
 *
 * These used to be two separate routes whose only job was to list what the
 * learner had already marked, which meant the personal lists lived away from
 * the catalogue where the marking happens. The tabs keep the filters, the
 * search and the pagination in one place.
 */
export const DriverZoneMaterialTabs = ({
    active,
    savedCount,
    completedCount,
}: DriverZoneMaterialTabsProps) => (
    <nav
        aria-label="Widok materiałów"
        className="border-border flex flex-wrap gap-1 border-b"
    >
        {TABS.map((tab) => {
            const href = tab.value
                ? `${driverZoneRoutes.educationalMaterials.format()}?${MATERIAL_LIST_PARAM}=${tab.value}`
                : driverZoneRoutes.educationalMaterials.format();
            const isActive = tab.key === active;
            const count =
                tab.key === 'saved'
                    ? savedCount
                    : tab.key === 'completed'
                      ? completedCount
                      : undefined;

            return (
                <Link
                    key={tab.key}
                    href={href}
                    aria-current={isActive ? 'page' : undefined}
                    className={cn(
                        'focus-visible:focus-ring -mb-px flex min-h-11 items-center gap-2 border-b-2 px-4 text-sm',
                        isActive
                            ? 'border-primary text-foreground font-bold'
                            : 'text-muted-foreground border-transparent',
                    )}
                >
                    {tab.label}
                    {count !== undefined && count > 0 && (
                        <Badge variant="secondary" showIcon={false}>
                            {count}
                        </Badge>
                    )}
                </Link>
            );
        })}
    </nav>
);
