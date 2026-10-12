import Link from 'next/link';
import { notFound } from 'next/navigation';

import { Heading } from '@/components/Heading';
import { WeeklyAvailabilityHours } from '@/components/time/WeeklyAvailabilityHours';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { formatFullName } from '@/lib/formatters/name';
import { schoolRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';
import { toSchoolPolicy } from '@/lib/work-permissions';
import { getCurrentUser } from '@/server';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import {
    createMyAvailabilityDateExceptionsAction,
    deleteMyAvailabilityDateExceptionAction,
    previewMyAvailabilityDateExceptionsAction,
    updateMyAvailabilityAction,
} from '../../lib/actions';
import {
    getMyInstructorAvailability,
    getSchoolAvailability,
    getSchoolCalendarInstructorPreferences,
    getSchoolLessonSchedulingOptions,
    getSchoolLessons,
} from '../../lib/api/school';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
import { canAccessSchoolWorkingHours } from '../../shared/lib/school-area-navigation-access';
import { SchoolProfileAreaShell } from '../components/SchoolProfileAreaShell';
import { ExtraAvailabilityEditor } from '../dodatkowa-dostepnosc/components/ExtraAvailabilityEditor';
import { VacationLeaveEditor } from '../urlopy/components/VacationLeaveEditor';
import { AvailabilityWeeklyEditor } from './components/AvailabilityWeeklyEditor';
import { PreferredLessonDurationCard } from './components/PreferredLessonDurationCard';

export const metadata = privatePageMetadata(
    'Mój grafik instruktora',
    'Zarządzaj własną dostępnością i tygodniowym grafikiem pracy instruktora.',
);
const MySchedulePage = async ({
    params,
}: {
    params: Promise<{ slug: string }>;
}) => {
    const { slug } = await params;

    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['action:manage_own_availability'],
    });
    if (isSchoolAreaDenied(access)) {
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
    }
    const [
        availability,
        instructorPreferences,
        schedulingOptions,
        upcomingLessons,
        schoolAvailability,
        currentUser,
    ] = await Promise.all([
        getMyInstructorAvailability(slug),
        getSchoolCalendarInstructorPreferences(slug),
        getSchoolLessonSchedulingOptions(slug),
        getSchoolLessons(slug, {
            status: 'SCHEDULED',
            scope: 'upcoming',
            // The server caps a page at 100 and says nothing when it does, so
            // asking for more only looked like a bigger answer.
            limit: 100,
        }),
        // Advisory only: a missing read permission or a transient failure leaves
        // the notice off and never blocks the instructor's own schedule.
        getSchoolAvailability(slug).catch(() => null),
        getCurrentUser(),
    ]);
    if (!availability || !instructorPreferences) notFound();
    const policy = toSchoolPolicy(access.schoolDetails);
    const ownerName = currentUser
        ? formatFullName(currentUser, currentUser.email)
        : '';

    return (
        <SchoolProfileAreaShell schoolSlug={slug} policy={policy}>
            <div className="space-y-8">
                <section className="space-y-4">
                    <div className="space-y-1">
                        <Heading level={2}>
                            {ownerName
                                ? `Grafik i dostępność: ${ownerName}`
                                : 'Grafik i dostępność'}
                        </Heading>
                        <p className="text-muted-foreground text-sm">
                            To Twój grafik instruktora: stały tydzień oraz
                            wyjątki, czyli urlopy i jednorazowe dodatkowe
                            terminy pracy. Godziny pracy całej szkoły ustawia
                            się w „Godzinach pracy”.
                        </p>
                        {canAccessSchoolWorkingHours(policy) && (
                            <Button
                                asChild
                                variant="outline"
                                size="sm"
                                className="mt-2"
                            >
                                <Link
                                    href={schoolRoutes.schoolWorkingHours.format(
                                        { schoolSlug: slug },
                                    )}
                                >
                                    Otwórz godziny pracy szkoły
                                </Link>
                            </Button>
                        )}
                    </div>

                    <PreferredLessonDurationCard
                        schoolSlug={slug}
                        instructorUuid={instructorPreferences.instructorUuid}
                        preferredLessonDurationMinutes={
                            instructorPreferences.preferredLessonDurationMinutes
                        }
                    />

                    <AvailabilityWeeklyEditor
                        schoolSlug={slug}
                        title="Tygodniowy grafik instruktora"
                        description="Zaznacz stałe dni pracy i podaj ich godziny. Dzień może mieć przerwę w środku. Urlopy oraz jednorazowe wyjątki nadpisują ten grafik."
                        availability={availability.weeklyAvailability}
                        action={updateMyAvailabilityAction}
                    />

                    <Card>
                        <CardHeader>
                            <CardTitle as="h3">Aktualny podgląd</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <WeeklyAvailabilityHours
                                availability={availability.weeklyAvailability}
                                showClosedDays
                            />
                        </CardContent>
                    </Card>
                </section>

                <section
                    id="urlopy"
                    className="scroll-mt-24 space-y-4 border-t pt-8"
                >
                    <div className="space-y-1">
                        <h3 className="font-bold">Urlopy</h3>
                        <p className="text-muted-foreground text-sm">
                            Dodaj urlop jako zakres dni. Wpis nadpisuje
                            tygodniowy grafik na wybrane dni.
                        </p>
                    </div>

                    <VacationLeaveEditor
                        schoolSlug={slug}
                        exceptions={availability.dateExceptions}
                        weeklyAvailability={availability.weeklyAvailability}
                        upcomingLessons={upcomingLessons.items}
                        schedulingOptions={schedulingOptions}
                        createAction={createMyAvailabilityDateExceptionsAction}
                        deleteAction={deleteMyAvailabilityDateExceptionAction}
                        previewAction={
                            previewMyAvailabilityDateExceptionsAction
                        }
                        canManageLessons={access.canManageLessons}
                    />
                </section>

                <section
                    id="dodatkowe-terminy"
                    className="scroll-mt-24 space-y-4 border-t pt-8"
                >
                    <div className="space-y-1">
                        <h3 className="font-bold">Dodatkowe terminy</h3>
                        <p className="text-muted-foreground text-sm">
                            Dodaj pojedynczy termin pracy poza standardowym
                            grafikiem instruktora.
                        </p>
                    </div>

                    <ExtraAvailabilityEditor
                        schoolSlug={slug}
                        exceptions={availability.dateExceptions}
                        schoolHours={
                            schoolAvailability
                                ? {
                                      schoolAvailability:
                                          schoolAvailability.schoolAvailability,
                                      schoolDateExceptions:
                                          schoolAvailability.schoolDateExceptions,
                                  }
                                : null
                        }
                        createAction={createMyAvailabilityDateExceptionsAction}
                        deleteAction={deleteMyAvailabilityDateExceptionAction}
                        previewAction={
                            previewMyAvailabilityDateExceptionsAction
                        }
                        canManageLessons={access.canManageLessons}
                    />
                </section>
            </div>
        </SchoolProfileAreaShell>
    );
};

export default MySchedulePage;
