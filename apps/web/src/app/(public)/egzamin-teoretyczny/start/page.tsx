import type { Metadata } from 'next';
import Link from 'next/link';

import { ArrowLeft, ClipboardList } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { Heading } from '@/components/Heading';
import { QuestionSourceNote } from '@/components/theory/QuestionSourceNote';
import { Badge } from '@/components/ui/badge';

import { publicRoutes } from '@/lib/routes';
import { formatFreeExamAttempts } from '@/lib/theory-exam-facts';

import { GuestTheoryExamClient } from './components/GuestTheoryExamClient';

export const metadata: Metadata = {
    title: 'Darmowy egzamin próbny na prawo jazdy',
    description: `Rozwiąż ${formatFreeExamAttempts({ one: 'darmowy egzamin teoretyczny', few: 'darmowe egzaminy teoretyczne', many: 'darmowych egzaminów teoretycznych' })} na prawo jazdy bez logowania.`,
    robots: {
        index: false,
        follow: false,
    },
};

const GuestTheoryExamStartPage = () => {
    return (
        <div className="space-y-6 pb-10">
            <div className="space-y-3">
                <Link
                    href={publicRoutes.theoryExam.format()}
                    className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 rounded-md text-sm transition-colors max-sm:min-h-11"
                >
                    <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
                    Wróć do opisu egzaminu
                </Link>

                <header className="grid gap-4 sm:grid-cols-[auto_1fr] sm:items-center">
                    <BgIcon
                        icon={ClipboardList}
                        color="blue"
                        size="xl"
                        className="rounded-md"
                    />
                    <div className="space-y-2">
                        <Badge variant="secondary" showIcon={false}>
                            Jedno darmowe podejście dziennie
                        </Badge>
                        <div className="space-y-1">
                            <Heading
                                level={1}
                                className="text-balance sm:text-4xl"
                            >
                                Darmowy egzamin teoretyczny
                            </Heading>
                            <p className="text-muted-foreground max-w-3xl text-pretty">
                                Rozwiąż pełny test próbny w warunkach zbliżonych
                                do egzaminu państwowego: 32 pytania, 25 minut i
                                punktacja zgodna z trybem nauki teorii.
                            </p>
                        </div>
                    </div>
                </header>
            </div>

            <GuestTheoryExamClient licenseCategoryCode="B" />

            <QuestionSourceNote />
        </div>
    );
};

export default GuestTheoryExamStartPage;
