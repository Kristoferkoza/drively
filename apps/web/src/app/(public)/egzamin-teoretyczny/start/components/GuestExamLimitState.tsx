import Link from 'next/link';

import { CalendarClock } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { Heading } from '@/components/Heading';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

import { createNextPathHref } from '@/lib/auth/next-path';
import { authRoutes, getTheoryUnlockPath, publicRoutes } from '@/lib/routes';
import {
    MOCK_EXAM_FORMS,
    formatFreeExamAttempts,
} from '@/lib/theory-exam-facts';

const theoryUnlockPath = getTheoryUnlockPath();

export const GuestExamLimitState = () => (
    <Card role="status">
        <CardContent className="grid gap-5 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
            <div className="flex items-start gap-4">
                <BgIcon icon={CalendarClock} color="blue" size="xl" />
                <div className="space-y-2">
                    <Heading level={2}>
                        Dzisiejsze darmowe podejście jest już wykorzystane
                    </Heading>
                    <p className="text-muted-foreground text-sm text-pretty sm:text-base">
                        Bez logowania możesz wykonać{' '}
                        {formatFreeExamAttempts(MOCK_EXAM_FORMS)} dziennie.
                        Załóż konto, aby wrócić do nauki, odblokować pełną
                        teorię i przejść do planu z kolejnymi funkcjami.
                    </p>
                    {/* The backend counts a guest's attempts per calendar day in Warsaw. */}
                    <p className="text-sm font-bold sm:text-base">
                        Kolejne darmowe podejście możesz zacząć jutro od 00:00.
                    </p>
                </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row lg:flex-col">
                <Button asChild>
                    <Link
                        href={createNextPathHref(
                            authRoutes.register.format(),
                            theoryUnlockPath,
                        )}
                    >
                        Kontynuuj naukę
                    </Link>
                </Button>
                <Button variant="outline" asChild>
                    <Link href={publicRoutes.theoryExam.format()}>
                        Wróć do opisu egzaminu
                    </Link>
                </Button>
            </div>
        </CardContent>
    </Card>
);
