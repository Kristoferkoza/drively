import Link from 'next/link';
import { notFound } from 'next/navigation';

import { Heading } from '@/components/Heading';
import { WeeklyAvailabilityHours } from '@/components/time/WeeklyAvailabilityHours';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { schoolRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';
import { hasCapability, toSchoolPolicy } from '@/lib/work-permissions';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import {
    updateSchoolAvailabilityAction,
    updateSchoolAvailabilityDateExceptionsAction,
} from '../../lib/actions';
import { getSchoolAvailability } from '../../lib/api/school';
import { AreaDenialState } from '../../shared/components/AreaDenialState';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
import { canAccessMyAvailability } from '../../shared/lib/school-area-navigation-access';
import { SchoolProfileAreaShell } from '../components/SchoolProfileAreaShell';
import { AvailabilityDateExceptionsEditor } from '../moj-grafik/components/AvailabilityDateExceptionsEditor';
import { AvailabilityWeeklyEditor } from '../moj-grafik/components/AvailabilityWeeklyEditor';

export const metadata = privatePageMetadata(
    'Godziny pracy szkoły',
    'Ustawiaj tygodniowe godziny pracy, zamknięcia i nietypowe terminy szkoły jazdy.',
);
const SchoolWorkingHoursPage = async ({
    params,
}: {
    params: Promise<{ slug: string }>;
}) => {
    const { slug } = await params;

    const access = await getSchoolAccessOrForbidden(slug);
    if (isSchoolAreaDenied(access)) {
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
    }
    const policy = toSchoolPolicy(access.schoolDetails);

    // Refused inside the tabs: the reader keeps the other tabs of the section.
    if (
        !hasCapability(access.capabilities, 'action:manage_school_availability')
    ) {
        return (
            <SchoolProfileAreaShell schoolSlug={slug} policy={policy}>
                <AreaDenialState
                    denied="action:manage_school_availability"
                    titleAs="h2"
                    action={
                        canAccessMyAvailability(policy) ? (
                            <Button asChild variant="outline">
                                <Link
                                    href={schoolRoutes.mySchedule.format({
                                        schoolSlug: slug,
                                    })}
                                >
                                    Przejdź do swojego grafiku
                                </Link>
                            </Button>
                        ) : undefined
                    }
                />
            </SchoolProfileAreaShell>
        );
    }
    const availability = await getSchoolAvailability(slug);
    if (!availability) notFound();

    return (
        <SchoolProfileAreaShell schoolSlug={slug} policy={policy}>
            <div className="space-y-4">
                <div className="space-y-1">
                    <Heading level={2}>Godziny pracy</Heading>
                    <p className="text-muted-foreground text-sm">
                        Ustaw, w jakich godzinach szkoła przyjmuje jazdy w
                        każdym dniu tygodnia, oraz dni, w których jest zamknięta
                        albo wyjątkowo otwarta.
                    </p>
                </div>

                <AvailabilityWeeklyEditor
                    schoolSlug={slug}
                    title="Tygodniowe godziny pracy szkoły"
                    description="Zaznacz dni, w których szkoła przyjmuje jazdy, i podaj ich godziny. Dzień może mieć przerwę w środku. Wyjątki dat poniżej nadpisują ten grafik."
                    availability={availability.schoolAvailability}
                    action={updateSchoolAvailabilityAction}
                />

                <AvailabilityDateExceptionsEditor
                    schoolSlug={slug}
                    title="Zamknięcia i dodatkowe terminy"
                    description="Dodaj zamknięcie szkoły w konkretnym dniu albo jednorazowy dodatkowy zakres dostępności. Zapis zostanie zablokowany, jeśli zmiana koliduje z zaplanowaną lekcją."
                    emptyMessage="Brak wyjątków dostępności szkoły. Dodaj zamknięcie, święto albo dodatkowy termin, gdy tygodniowe godziny nie wystarczają."
                    exceptions={availability.schoolDateExceptions}
                    action={updateSchoolAvailabilityDateExceptionsAction}
                />

                <Card>
                    <CardHeader>
                        <CardTitle as="h3">Podgląd godzin szkoły</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <WeeklyAvailabilityHours
                            availability={availability.schoolAvailability}
                            showClosedDays
                        />
                    </CardContent>
                </Card>
            </div>
        </SchoolProfileAreaShell>
    );
};

export default SchoolWorkingHoursPage;
