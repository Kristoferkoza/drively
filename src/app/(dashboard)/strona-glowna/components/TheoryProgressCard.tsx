import { ArrowRight, BookOpen } from 'lucide-react';

import { Button } from '@/components/ui/button';

interface TheoryProgressCardProps {
    questionsCompleted: number;
    totalQuestions: number;
}

export const TheoryProgressCard = ({
    questionsCompleted,
    totalQuestions,
}: TheoryProgressCardProps) => {
    return (
        <div className="shadow-card hover:shadow-card-hover rounded-2xl border border-gray-200 bg-white p-6 transition-shadow duration-300">
            <div className="flex items-start justify-between">
                <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                        <div className="rounded-xl bg-blue-600/10 p-2">
                            <BookOpen
                                className="size-5 shrink-0 text-blue-600"
                                aria-hidden="true"
                            />
                        </div>
                        <span className="text-sm font-bold text-gray-600">
                            Przygotowanie do egzaminu
                        </span>
                    </div>

                    <h3 className="text-xl font-bold text-gray-900">Teoria</h3>

                    <p className="text-sm text-gray-600">
                        {questionsCompleted} z {totalQuestions} pytań
                        zaliczonych
                    </p>

                    <Button className="group mt-2">
                        Ucz się teorii
                        <ArrowRight
                            className="size-4 shrink-0 transition-transform group-hover:translate-x-1"
                            aria-hidden="true"
                        />
                    </Button>
                </div>
            </div>
        </div>
    );
};
