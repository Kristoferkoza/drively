'use client';

import { Clock } from 'lucide-react';

import { cn } from '@/lib/cn';
import { formatMediaUploadAvailability } from '@/lib/media-upload-limits';
import type { MediaUploadLimit } from '@/lib/media-upload-limits';

type MediaUploadLimitNoticeProps = {
    limit?: MediaUploadLimit | null;
    className?: string;
};

export const MediaUploadLimitNotice = ({
    limit,
    className,
}: MediaUploadLimitNoticeProps) => {
    if (!limit || limit.available) return null;

    return (
        <div
            role="status"
            className={cn(
                'border-primary/30 bg-primary/10 text-foreground',
                'flex gap-3 rounded-2xl border p-4 text-sm',
                className,
            )}
        >
            <Clock className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
            <div className="space-y-1">
                <p className="font-bold">Limit zmiany został wykorzystany</p>
                <p>
                    Kolejna zmiana tego zdjęcia będzie możliwa{' '}
                    {formatMediaUploadAvailability(limit) ??
                        'po upływie limitu 12 godzin'}
                    .
                </p>
            </div>
        </div>
    );
};
