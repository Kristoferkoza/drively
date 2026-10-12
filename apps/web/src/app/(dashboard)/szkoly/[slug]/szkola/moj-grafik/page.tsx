import { notFound } from 'next/navigation';

import { Heading } from '@/components/Heading';
import { WeeklyAvailabilityHours } from '@/components/time/WeeklyAvailabilityHours';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { privatePageMetadata } from '@/lib/seo/metadata';
import { toSchoolPolicy } from '@/lib/work-permissions';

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
    ]);
    if (!availability || !instructorPreferences) notFound();

    return (
        <SchoolProfileAreaShell
            schoolSlug={slug}
            policy={toSchoolPolicy(access.schoolDetails)}
        >
            <div className="space-y-8">
                <section className="space-y-4">
                    <div className="space-y-1">
                        <Heading level={2}>Grafik i dostępność</Heading>
                        <p className="text-muted-foreground text-sm">
                            Ustaw stały tygodniowy grafik instruktora oraz
                            wyjątki: urlopy i jednorazowe dodatkowe terminy
                            pracy - wszystko w jednym miejscu.
                        </p>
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
