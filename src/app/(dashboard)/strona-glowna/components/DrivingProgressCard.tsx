import { ArrowRight, Car, CheckCircle2, Clock } from 'lucide-react';

import { Button } from '@/components/ui/button';

interface DrivingProgressCardProps {
    hoursCompleted: number;
    totalHours: number;
    nextTopics: string[];
}

export const DrivingProgressCard = ({
    hoursCompleted,
    totalHours,
    nextTopics,
}: DrivingProgressCardProps) => {
    return (
        <div className="animate-fade-up animation-delay-200 shadow-card hover:shadow-card-hover rounded-2xl border border-gray-200 bg-white p-6 transition-shadow duration-300">
            <div className="flex items-start justify-between">
                <div className="flex-1">
                    <div className="mb-2 flex items-center gap-2">
                        <div className="rounded-xl bg-green-300/20 p-2">
                            <Car className="size-5 text-green-600" />
                        </div>
                        <span className="text-sm font-medium text-gray-600">
                            Praktyka
                        </span>
                    </div>

                    <h3 className="mb-1 text-xl font-bold text-gray-900">
                        Jazdy praktyczne
                    </h3>

                    <div className="mb-2 flex items-center gap-2 text-sm text-gray-600">
                        <Clock className="size-4" />
                        <span>
                            Przejechane godziny:{' '}
                            <strong className="text-gray-900">
                                {hoursCompleted}
                            </strong>{' '}
                            / {totalHours}
                        </span>
                    </div>

                    {nextTopics.length > 0 && (
                        <div className="mb-4">
                            <p className="mb-1.5 text-xs font-medium text-gray-600">
                                Ostatnio ćwiczone:
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                                {nextTopics.map((topic, index) => (
                                    <span
                                        key={index}
                                        className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-900"
                                    >
                                        <CheckCircle2 className="size-3 text-green-600" />
                                        {topic}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}

                    <Button variant="default" className="group">
                        Umów jazdę
                        <ArrowRight className="ml-2 size-4 transition-transform group-hover:translate-x-1" />
                    </Button>
                </div>
            </div>
        </div>
    );
}
