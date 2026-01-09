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
        <div className="shadow-card hover:shadow-card-hover rounded-2xl border border-gray-200 bg-white p-6 transition-shadow duration-300">
            <div className="flex items-start justify-between">
                <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                        <div className="rounded-xl bg-purple-700/10 p-2">
                            <Car
                                className="size-5 text-purple-700"
                                aria-hidden="true"
                            />
                        </div>
                        <span className="text-sm font-bold text-gray-950">
                            Praktyka
                        </span>
                    </div>

                    <h3 className="text-xl font-bold">Jazdy praktyczne</h3>

                    <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Clock className="size-4 shrink-0" aria-hidden="true" />
                        <span>
                            Przejechane godziny: <b>{hoursCompleted}</b> /{' '}
                            {totalHours}
                        </span>
                    </div>

                    {nextTopics.length > 0 && (
                        <div className="space-y-2">
                            <p className="text-xs font-bold text-gray-600">
                                Ostatnio ćwiczone:
                            </p>
                            <div className="flex flex-wrap gap-2">
                                {nextTopics.map((topic, index) => (
                                    <span
                                        key={index}
                                        className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-gray-100 px-2 py-1 text-xs font-bold"
                                    >
                                        <CheckCircle2
                                            className="size-4 text-green-600"
                                            aria-hidden="true"
                                        />
                                        {topic}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}

                    <Button className="group mt-2">
                        Umów jazdę
                        <ArrowRight
                            className="size-4 transition-transform group-hover:translate-x-1"
                            aria-hidden="true"
                        />
                    </Button>
                </div>
            </div>
        </div>
    );
};
