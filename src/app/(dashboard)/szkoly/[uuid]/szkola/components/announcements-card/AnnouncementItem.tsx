import { Pin } from 'lucide-react';

import { formatDayMonth } from '@/lib/formatters/date';

import type { AnnouncementPreviewItem } from '../../ogloszenia/lib/preview-schemas';

export const AnnouncementItem = ({
    item,
}: {
    item: AnnouncementPreviewItem;
}) => (
    <div className="bg-muted/50 hover:bg-muted/80 rounded-md p-4 transition-colors">
        <div className="flex items-start gap-2">
            {item.pinned && (
                <Pin
                    className="text-destructive mt-1 size-4 shrink-0"
                    aria-hidden="true"
                />
            )}

            <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                    <p className="truncate font-bold">{item.title}</p>
                    <span className="text-muted-foreground shrink-0 text-sm">
                        {formatDayMonth(item.date)}
                    </span>
                </div>

                <p className="text-muted-foreground mt-1 line-clamp-2 text-xs">
                    {item.preview}
                </p>
            </div>
        </div>
    </div>
);
