import Image from 'next/image';

import { Camera, Film, ImageIcon, PlayCircle } from 'lucide-react';

import { Badge } from '@/components/ui/badge';

import { cn } from '@/lib/cn';

import type {
    TheoryQuestionMedia as TheoryQuestionMediaData,
    TheoryQuestionMediaType,
} from '../lib/media';

interface TheoryQuestionMediaProps {
    media?: TheoryQuestionMediaData | null;
    className?: string;
    priority?: boolean;
}

const EMPTY_CAPTIONS_SRC = 'data:text/vtt;charset=utf-8,WEBVTT%0A';

const getMediaType = (
    media?: TheoryQuestionMediaData | null,
): TheoryQuestionMediaType => (media?.type === 'video' ? 'video' : 'image');

const getMediaTypeLabel = (type: TheoryQuestionMediaType) => {
    if (type === 'video') {
        return 'Wideo';
    }

    return 'Zdjęcie';
};

const getMediaIcon = (type: TheoryQuestionMediaType) => {
    if (type === 'video') {
        return Film;
    }

    return ImageIcon;
};

export const TheoryQuestionMedia = ({
    media,
    className,
    priority = false,
}: TheoryQuestionMediaProps) => {
    const type = getMediaType(media);
    const Icon = getMediaIcon(type);
    const captionsSrc = media?.captionsSrc ?? EMPTY_CAPTIONS_SRC;
    const captionsLabel = media?.captionsLabel ?? 'Polskie napisy';
    const hasMediaSource = Boolean(media?.src);
    const badgeVariant = type === 'video' ? 'pending' : undefined;

    const frameClassName =
        type === 'video'
            ? 'aspect-video'
            : 'aspect-[4/3] sm:aspect-video lg:aspect-[4/3] xl:aspect-video';

    return (
        <figure
            className={cn(
                'border-border bg-muted/60 relative self-start overflow-hidden rounded-lg border shadow-sm',
                className,
            )}
            aria-label={media?.title ?? 'Materiał do pytania'}
        >
            <div className="bg-card absolute top-3 left-3 z-10 rounded-md shadow-sm">
                <Badge variant={badgeVariant} icon={Icon}>
                    {getMediaTypeLabel(type)}
                </Badge>
            </div>

            <div
                className={cn(
                    'bg-muted relative w-full overflow-hidden',
                    frameClassName,
                )}
            >
                {media?.type === 'image' && media.src ? (
                    <Image
                        src={media.src}
                        alt={media.alt}
                        fill
                        sizes="(min-width: 1280px) 520px, (min-width: 1024px) 44vw, 100vw"
                        className="object-contain"
                        priority={priority}
                    />
                ) : media?.type === 'video' && media.src ? (
                    <video
                        key={media.src}
                        className="size-full object-contain"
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
                                        className="size-7 shrink-0"
                                        aria-hidden="true"
                                    />
                                ) : (
                                    <Camera
                                        className="size-7 shrink-0"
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

            {hasMediaSource && (
                <figcaption className="sr-only">
                    {media?.title ?? 'Materiał do pytania'}
                    {media?.description ? `: ${media.description}` : null}
                </figcaption>
            )}
        </figure>
    );
};
