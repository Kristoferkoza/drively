'use client';

import { useMemo, useState } from 'react';

import type { LucideIcon } from 'lucide-react';
import {
    AlertTriangle,
    CheckCircle2,
    CircleHelp,
    ListChecks,
    XCircle,
} from 'lucide-react';

import { BgIcon, type BgIconColor } from '@/components/BgIcon';
import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

import type { MockExamSessionPayload } from '@/app/(dashboard)/teoria/lib/mock-exam.types';
import { cn } from '@/lib/cn';

import { ExamQuestionMedia } from './ExamQuestionMedia';
import { ExamReviewAnswerOption } from './ExamReviewAnswerOption';
import {
    buildQuestionReviewItems,
    getReadableAnswer,
    type QuestionReviewItem,
    type QuestionReviewStatus,
} from '../lib/result-review';

interface ExamQuestionReviewProps {
    session: MockExamSessionPayload;
}

interface ReviewStatusMeta {
    label: string;
    icon: LucideIcon;
    iconColor: BgIconColor;
    badgeVariant: BadgeVariant;
    buttonClassName: string;
}

const getReviewStatusMeta = (
    status: QuestionReviewStatus,
): ReviewStatusMeta => {
    switch (status) {
        case 'correct':
            return {
                label: 'Poprawnie',
                icon: CheckCircle2,
                iconColor: 'green',
                badgeVariant: 'success',
                buttonClassName: 'border-green-200 bg-green-50 text-green-800',
            };
        case 'timed-out':
            return {
                label: 'Czas minął',
                icon: AlertTriangle,
                iconColor: 'yellow',
                badgeVariant: 'warning',
                buttonClassName:
                    'border-yellow-300 bg-yellow-50 text-yellow-800',
            };
        case 'unanswered':
            return {
                label: 'Brak odpowiedzi',
                icon: CircleHelp,
                iconColor: 'gray',
                badgeVariant: 'default',
                buttonClassName: 'border-border bg-muted/30 text-foreground',
            };
        case 'incorrect':
        default:
            return {
                label: 'Błąd',
                icon: XCircle,
                iconColor: 'red',
                badgeVariant: 'destructive',
                buttonClassName: 'border-red-200 bg-red-50 text-red-800',
            };
    }
};

const QuestionReviewEmptyState = () => (
    <Card className="rounded-lg border-dashed shadow-none">
        <CardContent className="flex items-start gap-3 p-4 text-sm">
            <BgIcon icon={CircleHelp} color="gray" />
            <div className="space-y-1">
                <p className="font-bold">Brak pytań do podglądu</p>
                <p className="text-muted-foreground">
                    Podgląd pytań pojawi się po zakończeniu egzaminu.
                </p>
            </div>
        </CardContent>
    </Card>
);

const QuestionReviewButton = ({
    item,
    isSelected,
    onSelect,
}: {
    item: QuestionReviewItem;
    isSelected: boolean;
    onSelect: () => void;
}) => {
    const statusMeta = getReviewStatusMeta(item.status);
    const StatusIcon = statusMeta.icon;

    return (
        <button
            type="button"
            onClick={onSelect}
            className={cn(
                'focus-ring flex min-w-36 items-center gap-3 rounded-lg border p-3 text-left text-sm transition-colors hover:border-primary lg:min-w-0',
                statusMeta.buttonClassName,
                isSelected && 'ring-primary/20 ring-2',
            )}
            aria-pressed={isSelected}
        >
            <StatusIcon className="size-4 shrink-0" aria-hidden="true" />
            <span className="min-w-0">
                <span className="block font-bold">
                    Pytanie {item.questionNumber}
                </span>
                <span className="block truncate text-xs opacity-80">
                    {statusMeta.label} · {item.awardedPoints} /{' '}
                    {item.question.points} pkt
                </span>
            </span>
        </button>
    );
};

const SelectedQuestionReview = ({ item }: { item: QuestionReviewItem }) => {
    const statusMeta = getReviewStatusMeta(item.status);

    return (
        <div className="space-y-4 rounded-xl border bg-muted/20 p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 space-y-2">
                    <Badge
                        variant={statusMeta.badgeVariant}
                        icon={statusMeta.icon}
                    >
                        {statusMeta.label}
                    </Badge>

                    <div className="space-y-1">
                        <h3 className="text-lg leading-tight font-bold">
                            Pytanie {item.questionNumber}
                        </h3>
                        <p className="text-muted-foreground text-sm">
                            Zdobyte punkty:{' '}
                            <strong className="text-foreground tabular-nums">
                                {item.awardedPoints} / {item.question.points}
                            </strong>
                        </p>
                    </div>
                </div>

                <div className="rounded-lg border bg-background px-3 py-2 text-sm sm:text-right">
                    <p className="text-muted-foreground">Twoja odpowiedź</p>
                    <p className="font-bold">
                        {getReadableAnswer(item.selectedAnswer)}
                    </p>
                </div>
            </div>

            {item.question.media && (
                <ExamQuestionMedia media={item.question.media} />
            )}

            <div className="space-y-3">
                <p className="text-base leading-relaxed font-bold">
                    {item.question.text}
                </p>

                <ul className="grid gap-2" aria-label="Odpowiedzi do pytania">
                    {item.question.options.map((option) => (
                        <ExamReviewAnswerOption
                            key={option.key}
                            option={option}
                            selectedAnswer={item.selectedAnswer}
                            correctAnswer={item.question.correctAnswer}
                        />
                    ))}
                </ul>
            </div>
        </div>
    );
};

export const ExamQuestionReview = ({ session }: ExamQuestionReviewProps) => {
    const reviewItems = useMemo(
        () => buildQuestionReviewItems(session),
        [session],
    );
    const [selectedQuestionId, setSelectedQuestionId] = useState<string | null>(
        null,
    );

    const selectedItem =
        reviewItems.find((item) => item.question.id === selectedQuestionId) ??
        reviewItems[0] ??
        null;

    if (!reviewItems.length) {
        return <QuestionReviewEmptyState />;
    }

    return (
        <Card className="rounded-lg shadow-sm">
            <CardContent className="space-y-4 p-4 sm:p-5">
                <div className="flex items-start gap-3">
                    <BgIcon icon={ListChecks} color="blue" />
                    <div className="space-y-1">
                        <h3 className="font-bold">Podgląd pytań</h3>
                        <p className="text-muted-foreground text-sm">
                            Przejdź po pytaniach i sprawdź, gdzie pojawiły się
                            błędy.
                        </p>
                    </div>
                </div>

                <div className="grid gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
                    <nav
                        className="flex gap-2 overflow-x-auto pb-1 lg:grid lg:max-h-160 lg:overflow-y-auto lg:pr-1"
                        aria-label="Lista pytań z egzaminu próbnego"
                    >
                        {reviewItems.map((item) => (
                            <QuestionReviewButton
                                key={item.question.id}
                                item={item}
                                isSelected={
                                    selectedItem?.question.id ===
                                    item.question.id
                                }
                                onSelect={() =>
                                    setSelectedQuestionId(item.question.id)
                                }
                            />
                        ))}
                    </nav>

                    {selectedItem && (
                        <SelectedQuestionReview item={selectedItem} />
                    )}
                </div>
            </CardContent>
        </Card>
    );
};
