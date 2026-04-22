import { Calendar, Car, Clock, MapPin } from 'lucide-react';

import { BannerWrapper } from '@/components/BannerWrapper';
import { IconText } from '@/components/IconText';

interface NextLessonBannerProps {
    lesson: {
        topic: string;
        startTime: string;
        endTime: string;
    };
    instructor: {
        firstName: string;
        lastName: string;
    };
    capitalizedDate: string;
}

export const NextLessonBanner = ({
    lesson,
    instructor,
    capitalizedDate,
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

            <h3 className="text-lg leading-tight font-bold">{lesson.topic}</h3>

            <div className="space-y-2">
                <IconText
                    icon={Calendar}
                    iconClassName="text-primary-foreground/90 size-4"
                    className="text-primary-foreground/90 text-sm"
                >
                    <span>{capitalizedDate}</span>
                </IconText>

                <IconText
                    icon={Clock}
                    iconClassName="text-primary-foreground/90 size-4"
                    className="text-primary-foreground/90 text-sm"
                >
                    <span>
                        {lesson.startTime} - {lesson.endTime}
                    </span>
                </IconText>

                <IconText
                    icon={MapPin}
                    iconClassName="text-primary-foreground/90 size-4"
                    className="text-primary-foreground/90 text-sm"
                    align="start"
                >
                    <span>
                        Instruktor: {instructor.firstName} {instructor.lastName}
                    </span>
                </IconText>
            </div>
        </div>
    </BannerWrapper>
);
