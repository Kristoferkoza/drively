import { Calendar, Car, Clock, User } from 'lucide-react';

import { BannerWrapper } from '@/components/BannerWrapper';
import { IconText } from '@/components/IconText';

import { formatDate, formatTime } from '@/lib/formatters/date';

interface NextLessonBannerProps {
    topic: string;
    startDatetime: Date;
    endDatetime: Date;
    instructorFullName: string;
}

export const NextLessonBanner = ({
    topic,
    startDatetime,
    endDatetime,
    instructorFullName,
}: NextLessonBannerProps) => (
    <BannerWrapper>
        <div className="space-y-4">
            <IconText
                icon={Car}
                showBackground
                bgColor="white"
                iconClassName="size-4"
            >
                <span className="text-primary-foreground/80 text-sm font-bold">
                    Następna jazda
                </span>
            </IconText>

            <h3 className="font-archivo text-lg font-bold tracking-tight">
                {topic}
            </h3>

            <div className="flex flex-col gap-2 sm:flex-row">
                <IconText
                    icon={Calendar}
                    iconClassName="text-primary-foreground/90 size-4"
                    className="text-primary-foreground/90 text-sm"
                >
                    <span>{formatDate(startDatetime)}</span>
                </IconText>

                <IconText
                    icon={Clock}
                    iconClassName="text-primary-foreground/90 size-4"
                    className="text-primary-foreground/90 text-sm"
                >
                    <span>
                        {formatTime(startDatetime)} - {formatTime(endDatetime)}
                    </span>
                </IconText>

                <IconText
                    icon={User}
                    iconClassName="text-primary-foreground/90 size-4"
                    className="text-primary-foreground/90 text-sm"
                >
                    <span>Instruktor: {instructorFullName}</span>
                </IconText>
            </div>
        </div>
    </BannerWrapper>
);
