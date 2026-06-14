import { Award, Flame } from 'lucide-react';

import { IconText } from '@/components/IconText';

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
                <IconText
                    icon={Flame}
                    showBackground
                    bgColor="white"
                    bgSize="xl"
                    className="gap-4 text-white"
                    align="start"
                >
                    <div>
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
                </IconText>

                <IconText
                    icon={Award}
                    iconClassName="text-white"
                    className="hidden rounded-xl bg-white/20 px-4 py-2 text-white sm:flex"
                    size="md"
                >
                    <div className="text-sm">
                        <p className="font-bold">Następny cel</p>
                        <p className="text-xs opacity-80">{nextMilestone}</p>
                    </div>
                </IconText>
            </div>
        </div>
    );
};
