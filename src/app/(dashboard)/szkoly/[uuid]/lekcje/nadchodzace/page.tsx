import { Car } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { SectionHeader } from '@/components/SectionHeader';
import { TimeRange } from '@/components/time/TimeRange';
import { Badge } from '@/components/ui/badge';

import { formatDate, formatDay } from '@/utils/date';

import { LessonStatusBadge } from '../../(upcoming-lessons)/components/LessonStatusBadge';

export default function UpcomingLessonsPage() {
    return (
        <div className="space-y-4">
            <div className="space-y-2">
                <SectionHeader
                    label={`${formatDay(new Date())} ${formatDate(new Date())}`}
                />
                <div className="bg-muted rounded-md px-4 py-2 transition-colors">
                    <div className="flex items-center gap-3">
                        <TimeRange startTime={'14:10'} endTime={'15:40'} />

                        <div className="bg-border h-8 w-px" />

                        <div className="min-w-0 flex-1 space-y-1">
                            <p className="truncate text-sm font-bold">
                                {'Dawid Kowalski'}
                            </p>

                            <IconText
                                icon={Car}
                                iconClassName="size-3"
                                className="truncate text-xs"
                            >
                                {'Honda Civic'}
                            </IconText>
                        </div>

                        <div className="flex items-center gap-2">
                            <LessonStatusBadge status={'completed'} />
                            <Badge variant="primary">Kat. {'B'}</Badge>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
