import Image from 'next/image';
import Link from 'next/link';

import {
    CalendarClock,
    CheckCircle,
    ExternalLink,
    MapPin,
    MessageCircle,
    Star,
} from 'lucide-react';

import { IconText } from '@/components/IconText';
import { SchoolLogo } from '@/components/SchoolLogo';
import { SchoolCoverFallback } from '@/components/brand/SchoolCoverFallback';
import type { SchoolSearchCapabilities } from '@/components/school-search/capabilities';
import { describeAvailability } from '@/components/school-search/results/availability';
import {
    getCourseLowestPrice,
    getDefaultCourseVariant,
    pickCourse,
} from '@/components/school-search/results/course-pick';
import { buildSchoolHref } from '@/components/school-search/routes';
import type { DrivingSchool } from '@/components/school-search/schemas';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';

import type { LicenseCategoryCode } from '@/lib/category';
import { getCourseVariantTypeLabel } from '@/lib/course-variants';
import { formatMoney } from '@/lib/formatters/money';
import {
    EMPTY_RATING_LABEL,
    formatPassRate,
    formatRating,
} from '@/lib/formatters/number';
import { resolveMediaUrl } from '@/lib/media-url';

import { SchoolCategories } from './SchoolCategories';

interface SchoolCardProps {
    school: DrivingSchool;
    capabilities: SchoolSearchCapabilities;
    selectedCategory: LicenseCategoryCode | null;
    selectedCourseMode: string | null;
    isCompared?: boolean;
    /** False once the comparison is full, so the limit is visible, not silent. */
    canCompare?: boolean;
    /** Absent where a surface only lists schools; the card then omits the compare control. */
    onCompareChange?: () => void;
    /**
     * Preloads this card's cover instead of waiting for hydration.
     *
     * True for the first card of a list and nowhere else: on the school index
     * that cover is the largest element on the page, and left to the ordinary
     * lazy path it painted at 2.8 s against a 2.5 s budget. A second preloaded
     * image would take bandwidth from the one that decides the measurement.
     */
    coverPriority?: boolean;
}

export const SchoolCard = ({
    school,
    capabilities,
    selectedCategory,
    selectedCourseMode,
    isCompared = false,
    canCompare = false,
    onCompareChange,
    coverPriority = false,
}: SchoolCardProps) => {
    const course = pickCourse(school.courses, selectedCategory);
    const defaultVariant = course ? getDefaultCourseVariant(course) : null;
    const previewVariants = course?.variants.slice(0, 3) ?? [];
    const availability = describeAvailability(school.nearestAvailability);
    const hasDistance = school.distanceKm !== null;

    const imageSrc = resolveMediaUrl(school.imageUrl);

    const href = buildSchoolHref(school, capabilities, {
        kategoria: selectedCategory,
        trybKursu: selectedCourseMode,
    });

    return (
        <Card className="border-border group focus-within:ring-primary hover:border-primary/60 relative overflow-hidden transition-colors focus-within:ring-2">
            <div className="relative h-36 overflow-hidden">
                {imageSrc ? (
                    <Image
                        src={imageSrc}
                        alt={`Zdjęcie szkoły: ${school.name}`}
                        fill
                        // Measured, not guessed: the list is one column, so
                        // the cover is the content width and caps with the
                        // container at 1150 px (356 at 390 px, 686 at 768,
                        // 894 at 1024, 1150 from 1280 up). The old hint said
                        // 600 px and the browser upscaled a 640 px variant
                        // across 1150 px of screen.
                        sizes="(max-width: 767px) 100vw, (max-width: 1279px) 90vw, 1150px"
                        className="object-cover"
                        priority={coverPriority}
                    />
                ) : (
                    <SchoolCoverFallback schoolName={school.name} />
                )}
                <div className="absolute top-3 right-3 flex gap-2">
                    <Badge className="bg-background/90 text-foreground border-0 backdrop-blur-sm">
                        <Star
                            className="size-3 shrink-0 fill-yellow-500 text-yellow-500"
                            aria-hidden="true"
                        />
                        {formatRating(school.rating, {
                            fallback: EMPTY_RATING_LABEL,
                        })}
                    </Badge>
                </div>
            </div>

            <CardContent className="space-y-4 p-4">
                <div className="space-y-1">
                    <div className="flex items-start gap-3">
                        <SchoolLogo
                            logoUrl={school.logoUrl}
                            schoolName={school.name}
                            className="mt-0.5 size-12"
                        />
                        <h3 className="text-foreground min-w-0 text-lg font-bold">
                            <Link
                                href={href}
                                className="after:absolute after:inset-0 focus:outline-none"
                            >
                                {school.name}
                            </Link>
                        </h3>
                    </div>

                    <IconText
                        icon={MapPin}
                        size="sm"
                        className="text-muted-foreground"
                        textClassName="truncate"
                        childrenAsText
                    >
                        {school.address}, {school.city}
                    </IconText>

                    <div className="flex flex-wrap items-center gap-2 text-sm">
                        {hasDistance && (
                            <span className="text-muted-foreground">
                                {school.distanceKm} km od Ciebie
                            </span>
                        )}

                        {school.location && (
                            <a
                                href={school.location.googleMapsUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-primary-text relative z-10 inline-flex items-center gap-1 text-sm font-bold"
                            >
                                Google Maps
                                <ExternalLink
                                    className="size-3"
                                    aria-hidden="true"
                                />
                            </a>
                        )}
                    </div>
                </div>

                <div className="space-y-2">
                    <SchoolCategories
                        categories={school.categories}
                        selectedCategory={selectedCategory}
                    />
                    <div className="flex flex-wrap gap-2">
                        {school.isRegistryVerified && (
                            <Badge variant="success">Zweryfikowany OSK</Badge>
                        )}
                        {course?.installmentsAvailable && (
                            <Badge showIcon={false}>Raty dostępne</Badge>
                        )}
                        {defaultVariant && (
                            <Badge showIcon={false}>
                                {getCourseVariantTypeLabel(
                                    defaultVariant.variantType,
                                )}
                            </Badge>
                        )}
                        {typeof course?.practiceHours === 'number' && (
                            <Badge showIcon={false}>
                                {course.practiceHours} godz. praktyki
                            </Badge>
                        )}
                    </div>
                </div>

                {previewVariants.length > 0 && (
                    <div className="text-muted-foreground flex flex-wrap gap-1 text-xs">
                        {previewVariants.map((variant) => (
                            <span
                                key={variant.uuid}
                                className="rounded-full border px-2 py-1"
                            >
                                {getCourseVariantTypeLabel(variant.variantType)}
                                {' · '}
                                {formatMoney(variant.price)}
                            </span>
                        ))}
                    </div>
                )}

                <div className="border-border border-t pt-3">
                    <IconText
                        icon={
                            availability.kind === 'slot'
                                ? CalendarClock
                                : MessageCircle
                        }
                        size="sm"
                        iconTone={
                            availability.kind === 'slot' ? 'success' : 'muted'
                        }
                        className="text-muted-foreground"
                        childrenAsText
                    >
                        {availability.text}
                    </IconText>
                    {availability.kind === 'slot' && availability.freshness && (
                        <p className="text-muted-foreground mt-1 pl-6 text-xs">
                            {availability.freshness}
                        </p>
                    )}
                </div>

                {/* relative z-10, because the school name above stretches its
                    link over the whole card; without it the checkbox would open
                    the profile instead of ticking. */}
                {onCompareChange && (
                    <label className="text-muted-foreground relative z-10 flex w-fit items-center gap-2 text-sm max-sm:min-h-11">
                        <Checkbox
                            checked={isCompared}
                            disabled={!canCompare}
                            onCheckedChange={onCompareChange}
                            aria-label={`Porównaj szkołę ${school.name}`}
                        />
                        {canCompare || isCompared
                            ? 'Porównaj'
                            : 'Porównanie jest pełne'}
                    </label>
                )}

                <div className="border-border flex items-center justify-between border-t pt-3">
                    <IconText
                        icon={CheckCircle}
                        size="sm"
                        iconTone="success"
                        className="text-muted-foreground"
                        childrenAsText
                    >
                        Zdawalność {formatPassRate(school.passRate)}
                    </IconText>
                    {course && (
                        <div className="text-right">
                            <span className="text-muted-foreground text-xs">
                                od{' '}
                            </span>
                            <span className="text-primary-text font-bold">
                                {formatMoney(getCourseLowestPrice(course))}
                            </span>
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
};
