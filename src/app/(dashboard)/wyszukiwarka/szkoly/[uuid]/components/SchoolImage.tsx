import Image from 'next/image';
import Link from 'next/link';

import { ArrowLeft } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { resolveMediaUrl } from '@/lib/media-url';
import { searchRoutes } from '@/lib/routes';

const FALLBACK_IMAGE =
    'https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?w=800';

interface SchoolImageProps {
    schoolName: string;
    imageUrl?: string;
}

const getImageSrc = (imageUrl?: string) => {
    return resolveMediaUrl(imageUrl) || FALLBACK_IMAGE;
};

export const SchoolImage = ({ schoolName, imageUrl }: SchoolImageProps) => {
    const imageSrc = getImageSrc(imageUrl);

    return (
        <div className="relative h-48 overflow-hidden md:h-64">
            <Image
                src={imageSrc}
                alt={schoolName}
                fill
                priority
                sizes="(max-width: 768px) 100vw, 800px"
                className="object-cover"
            />

            <div
                className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/60 to-transparent"
                aria-hidden="true"
            />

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
