import { Megaphone, Pin } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { mockAnnouncementsPreview } from '../(announcement)/lib/mock';
import { formatDayMonth } from '../(announcement)/lib/utils';

export default function AnnouncementsPage() {
    const announcements = mockAnnouncementsPreview.items;

    return (
        <div className="space-y-6">
            <DashboardHeader icon={Megaphone} title="Ogłoszenia" iconColor="red" />

            <ul className="space-y-3">
                {announcements.map((announcement) => (
                    <li
                        key={announcement.uuid}
                        className="bg-muted/50 hover:bg-muted/80 rounded-md p-4 transition-colors"
                    >
                        <div className="flex items-start gap-2">
                            {announcement.pinned && (
                                <Pin
                                    className="text-destructive mt-1 size-4 shrink-0"
                                    aria-hidden="true"
                                />
                            )}

                            <div className="space-y-2">
                                <div className="flex items-start justify-between gap-2">
                                    <strong className='text-gray-950'>{announcement.title}</strong>
                                    <span className="text-muted-foreground text-sm">
                                        {formatDayMonth(announcement.date)}
                                    </span>
                                </div>

                                <p className="text-sm">
                                    {announcement.preview}
                                </p>
                            </div>
                        </div>
                    </li>
                ))}
            </ul>
        </div>
    );
}
