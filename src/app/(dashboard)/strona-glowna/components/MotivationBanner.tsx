import { Award, Flame } from 'lucide-react';

interface MotivationBannerProps {
    streak: number;
    nextMilestone: string;
}

export const MotivationBanner = ({
    streak,
    nextMilestone,
}: MotivationBannerProps) => {
    return (
        <div className="rounded-2xl bg-blue-600 p-5 shadow-md">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <div className="rounded-xl bg-white/20 p-3">
                        <Flame
                            className="size-6 shrink-0 text-white"
                            aria-hidden="true"
                        />
                    </div>

                    <div className="text-white">
                        <div className="flex items-center gap-2">
                            <span className="text-2xl font-bold">{streak}</span>
                            <span className="text-sm opacity-90">
                                dni serii
                            </span>
                        </div>
                        <p className="text-sm opacity-80">
                            Świetna robota! Tak trzymaj!
                        </p>
                    </div>
                </div>

                <div className="hidden items-center gap-2 rounded-xl bg-white/20 px-4 py-2 text-white sm:flex">
                    <Award className="size-5 shrink-0" aria-hidden="true" />
                    <div className="text-sm">
                        <p className="font-bold">Następny cel</p>
                        <p className="text-xs opacity-80">{nextMilestone}</p>
                    </div>
                </div>
            </div>
        </div>
    );
};
