import Link from 'next/link';

import { Briefcase } from 'lucide-react';

import { SignTile } from '@/components/brand';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { DashboardNavState } from '@/app/(dashboard)/lib/schemas';
import { schoolRoutes } from '@/lib/routes';

/**
 * Where this person works, and the way in.
 *
 * Composed from the schools they are active staff at, which is a fact about
 * what they hold rather than a role they were given: an instructor, an office
 * worker and an owner all reach it the same way, and none of them had to be
 * classified for it to render.
 *
 * What they have on today arrives with `L26-HOME-02`; until then this block is
 * a signpost, which is still more than the learner dashboard they used to be
 * shown by mistake.
 */
export const WorkBlock = ({
    schools,
    marker = false,
}: {
    schools: DashboardNavState['schools'];
    marker?: boolean;
}) => (
    <Card marker={marker}>
        <CardHeader>
            <CardTitle>Twoja praca</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
            {schools.map((school) => (
                <div
                    key={school.uuid}
                    className="border-border flex flex-col gap-3 border-b pb-3 last:border-b-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                    <div className="flex min-w-0 items-center gap-3">
                        <SignTile icon={Briefcase} variant="soft" size="sm" />
                        <h3 className="min-w-0 font-bold wrap-break-word">
                            {school.name}
                        </h3>
                    </div>

                    <Link
                        href={schoolRoutes.dashboard.format({
                            schoolSlug: school.slug,
                        })}
                        className="focus-visible:focus-ring text-primary-text shrink-0 rounded-md text-sm font-bold underline"
                    >
                        Przejdź do panelu szkoły
                    </Link>
                </div>
            ))}
        </CardContent>
    </Card>
);
