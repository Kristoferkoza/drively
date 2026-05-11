import Image from 'next/image';

import { Camera, Film, ImageIcon, PlayCircle } from 'lucide-react';

import { Badge } from '@/components/ui/badge';

import { cn } from '@/lib/cn';

import type {
    MockExamMedia,
    MockExamMediaType,
} from '@/app/(dashboard)/teoria/lib/mock-exam.types';

interface ExamQuestionMediaProps {
    media?: MockExamMedia;
    className?: string;
}

const EMPTY_CAPTIONS_SRC = 'data:text/vtt;charset=utf-8,WEBVTT%0A';

const getMediaType = (media?: MockExamMedia): MockExamMediaType =>
    media?.type === 'video' ? 'video' : 'image';

const getMediaTypeLabel = (type: MockExamMediaType) => {
    if (type === 'video') {
        return 'Wideo';
    }

    return 'Zdjęcie';
};

const getMediaIcon = (type: MockExamMediaType) => {
    if (type === 'video') {
        return Film;
    }

    return ImageIcon;
};

export const ExamQuestionMedia = ({
    media,
    className,
}: ExamQuestionMediaProps) => {
    const type = getMediaType(media);
    const Icon = getMediaIcon(type);
    const captionsSrc = media?.captionsSrc ?? EMPTY_CAPTIONS_SRC;
    const captionsLabel = media?.captionsLabel ?? 'Polskie napisy';

    return (
        <figure
            className={cn(
                'border-border bg-muted/60 relative overflow-hidden rounded-lg border shadow-sm',
                className,
            )}
            aria-label={media?.title ?? 'Materiał do pytania'}
        >
            <div className="bg-card absolute top-3 left-3 z-10 rounded-md shadow-sm">
                <Badge
                    variant={type === 'video' ? 'pending' : 'default'}
                    icon={Icon}
                >
                    {getMediaTypeLabel(type)}
                </Badge>
            </div>

            <div className="relative aspect-video w-full">
                {media?.type === 'image' && media.src ? (
                    <Image
                        src={media.src}
                        alt={media.alt}
                        fill
                        sizes="(min-width: 1280px) 52vw, 100vw"
                        className="object-cover"
                    />
                ) : media?.type === 'video' && media.src ? (
                    <video
                        className="size-full object-cover"
                        controls
                        playsInline
                        preload="metadata"
                        aria-label={media.alt}
                    >
                        <source src={media.src} type={media.mimeType} />
                        <track
                            kind="captions"
                            src={captionsSrc}
                            srcLang="pl"
                            label={captionsLabel}
                            default
                        />
                    </video>
                ) : (
                    <div className="from-primary/10 via-card to-secondary/10 flex size-full items-center justify-center bg-linear-to-br p-6">
                        <div className="border-border/80 bg-card/80 flex max-w-sm flex-col items-center gap-3 rounded-xl border border-dashed p-6 text-center shadow-sm backdrop-blur-sm">
                            <div className="bg-primary/10 text-primary flex size-14 items-center justify-center rounded-full">
                                {type === 'video' ? (
                                    <PlayCircle
                                        className="size-7"
                                        aria-hidden="true"
                                    />
                                ) : (
                                    <Camera
                                        className="size-7"
                                        aria-hidden="true"
                                    />
                                )}
                            </div>

                            <figcaption className="space-y-1">
                                <p className="font-bold">
                                    {media?.title ?? 'Materiał do pytania'}
                                </p>

                                <p className="text-muted-foreground text-sm">
                                    {media?.description ??
                                        'Placeholder pod zdjęcie lub nagranie z sytuacją drogową.'}
                                </p>
                            </figcaption>
                        </div>
                    </div>
                )}
            </div>
        </figure>
    );
};
