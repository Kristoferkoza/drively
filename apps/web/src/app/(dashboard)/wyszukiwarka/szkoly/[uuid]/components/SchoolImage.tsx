import Image from 'next/image';
import Link from 'next/link';

import { ArrowLeft } from 'lucide-react';

import { SchoolCoverFallback } from '@/components/brand/SchoolCoverFallback';
import { Button } from '@/components/ui/button';

import { resolveMediaUrl } from '@/lib/media-url';
import { searchRoutes } from '@/lib/routes';

interface SchoolImageProps {
    schoolName: string;
    imageUrl?: string;
}

export const SchoolImage = ({ schoolName, imageUrl }: SchoolImageProps) => {
    const imageSrc = resolveMediaUrl(imageUrl);

    return (
        <div className="relative h-48 overflow-hidden md:h-64">
            {imageSrc ? (
                <Image
                    src={imageSrc}
                    alt={schoolName}
                    fill
                    priority
                    sizes="(max-width: 768px) 100vw, 800px"
                    className="object-cover"
                />
            ) : (
                <SchoolCoverFallback schoolName={schoolName} />
            )}

            {/* The scrim only earns its place over a real photo: on the brand
                fallback it would darken a flat surface for nothing. */}
            {imageSrc ? (
                <div
                    className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/60 to-transparent"
                    aria-hidden="true"
                />
            ) : null}

            <Button
                type="button"
                variant="ghost"
                size="circle"
                className="bg-background/80 hover:bg-background absolute top-4 left-4 backdrop-blur-sm"
                aria-label="Wróć"
                asChild
            >
                <Link href={searchRoutes.schools.format()}>
                    <ArrowLeft className="size-5 shrink-0" aria-hidden="true" />
                </Link>
            </Button>
        </div>
    );
};
