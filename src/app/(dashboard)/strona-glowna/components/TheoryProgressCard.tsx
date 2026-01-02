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
        <div className="animate-fade-up animation-delay-100 shadow-card hover:shadow-card-hover rounded-2xl border border-gray-200 bg-white p-6 transition-shadow duration-300">
            <div className="flex items-start justify-between">
                <div className="flex-1">
                    <div className="mb-2 flex items-center gap-2">
                        <div className="rounded-xl bg-blue-600/10 p-2">
                            <BookOpen className="size-5 text-blue-600" />
                        </div>
                        <span className="text-sm font-medium text-gray-600">
                            Przygotowanie do egzaminu
                        </span>
                    </div>

                    <h3 className="mb-1 text-xl font-bold text-gray-900">
                        Teoria
                    </h3>

                    <p className="mb-4 text-sm text-gray-600">
                        {questionsCompleted} z {totalQuestions} pytań
                        zaliczonych
                    </p>

                    <Button className="group">
                        Ucz się teorii
                        <ArrowRight className="ml-2 size-4 transition-transform group-hover:translate-x-1" />
                    </Button>
                </div>
            </div>
        </div>
    );
}
