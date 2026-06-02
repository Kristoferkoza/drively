import type { CSSProperties } from 'react';

import { ImageIcon } from 'lucide-react';

import { IconText } from '@/components/IconText';

import type { SchoolDetails } from '../../../lib/schemas';

const getPublicImageStyle = (imageUrl: string): CSSProperties => ({
    backgroundImage: `url("${imageUrl.replaceAll('"', '\\"')}")`,
});

export const SchoolProfileImagePreview = ({
    schoolDetails,
}: {
    schoolDetails: SchoolDetails;
}) => {
    const imageUrl = schoolDetails.imageUrl.trim();

    if (!imageUrl) {
        return (
            <div className="flex min-h-32 items-center justify-center rounded-xl border border-dashed border-gray-200 bg-gray-50 p-4 text-center">
                <IconText
                    icon={ImageIcon}
                    align="start"
                    iconClassName="mt-0.5 size-4"
                >
                    <span className="text-muted-foreground text-sm">
                        Brak zdjęcia profilu publicznego. Dodaj je w
                        ustawieniach, żeby wyróżnić szkołę w wyszukiwarce.
                    </span>
                </IconText>
            </div>
        );
    }

    return (
        <div
            className="relative min-h-40 overflow-hidden rounded-xl bg-gray-100 bg-cover bg-center"
            style={getPublicImageStyle(imageUrl)}
            role="img"
            aria-label={`Zdjęcie profilu publicznego szkoły ${schoolDetails.schoolName}`}
        >
            <div
                className="absolute inset-0 bg-linear-to-t from-black/60 to-transparent"
                aria-hidden="true"
            />
            <div className="absolute right-3 bottom-3 left-3">
                <p className="text-xs font-bold text-white">
                    Zdjęcie profilu publicznego
                </p>
            </div>
        </div>
    );
};
