import { Megaphone, Pin } from 'lucide-react';

import { Badge } from '@/components/ui/badge';

import { DashboardCardWrapper } from '../../components/DashboardCardWrapper';
import type { AnnouncementsPreview } from '../lib/schemas';

const formatDayMonth = (d: Date) =>
    new Intl.DateTimeFormat('pl-PL', {
        day: '2-digit',
        month: '2-digit',
    }).format(d);

const sortAnnouncements = (
    a: { pinned: boolean; date: Date },
    b: { pinned: boolean; date: Date },
) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.date.getTime() - a.date.getTime();
};

export const AnnouncementsCard = ({
    schoolUuid,
    data,
}: {
    schoolUuid: string;
    data: AnnouncementsPreview;
}) => {
    const itemsSorted = [...data.items].sort(sortAnnouncements);

    const visibleCount = 3;
    const visible = itemsSorted.slice(0, visibleCount);
    const moreCount = Math.max(0, itemsSorted.length - visible.length);

    return (
        <DashboardCardWrapper
            title="Ogłoszenia"
            schoolUuid={schoolUuid}
            href="ogloszenia"
            icon={Megaphone}
            iconColor="red"
            contentClassName="px-4 sm:px-3 pt-2"
            headerRight={
                <div className="flex items-center gap-2">
                    <Badge variant="secondary">
                        {data.totalCount} ogłoszeń
                    </Badge>
                    {data.pinnedCount > 0 && (
                        <Badge>{data.pinnedCount} przypięte</Badge>
                    )}
                </div>
            }
        >
            {visible.length === 0 ? (
                <p className="text-muted-foreground py-4 text-center text-sm">
                    Brak ogłoszeń
                </p>
            ) : (
                <div className="space-y-3">
                    {visible.map((a) => (
                        <div
                            key={a.uuid}
                            className="bg-muted/50 hover:bg-muted/80 rounded-md p-4 transition-colors"
                        >
                            <div className="flex items-start gap-2">
                                {a.pinned && (
                                    <Pin
                                        className="text-destructive mt-1 size-4 shrink-0"
                                        aria-hidden="true"
                                    />
                                )}

                                <div>
                                    <div className="flex items-start justify-between gap-2">
                                        <p className="text-foreground font-bold">
                                            {a.title}
                                        </p>
                                        <span className="shrink-0 text-sm">
                                            {formatDayMonth(a.date)}
                                        </span>
                                    </div>

                                    <p className="text-muted-foreground mt-1 line-clamp-2 text-xs">
                                        {a.preview}
                                    </p>
                                </div>
                            </div>
                        </div>
                    ))}

                    {moreCount > 0 && (
                        <p className="text-primary mt-1 text-center text-xs font-bold">
                            +{moreCount} więcej
                        </p>
                    )}
                </div>
            )}
        </DashboardCardWrapper>
    );
};
