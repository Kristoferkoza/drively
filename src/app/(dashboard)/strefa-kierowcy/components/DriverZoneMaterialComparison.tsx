import Link from 'next/link';

import {
    ArrowRight,
    BadgeCheck,
    Banknote,
    Clock3,
    ExternalLink,
    GraduationCap,
    Star,
    type LucideIcon,
} from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';

import type { DriverZonePost } from '../lib/schemas';
import {
    getDriverZoneMaterialPriceSummary,
    getDriverZonePostDetailsHref,
} from '../lib/utils';
import { DriverZoneMaterialCheckoutButton } from './DriverZoneMaterialCheckoutButton';

interface DriverZoneMaterialComparisonProps {
    materials: DriverZonePost[];
}

const formatLearningTime = (minutes: number | null): string => {
    if (minutes === null) return 'Brak danych';
    if (minutes < 60) return `${minutes} min`;

    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;

    if (remainingMinutes === 0) return `${hours} godz.`;

    return `${hours} godz. ${remainingMinutes} min`;
};

const formatRating = (material: DriverZonePost): string => {
    if (material.ratingCount === 0) return 'Brak ocen';

    return `${material.ratingAverage.toFixed(1)} (${material.ratingCount})`;
};

const getBestRatedMaterial = (materials: DriverZonePost[]) =>
    materials
        .filter((material) => material.ratingCount > 0)
        .sort((first, second) => {
            if (first.ratingAverage !== second.ratingAverage) {
                return second.ratingAverage - first.ratingAverage;
            }

            return second.ratingCount - first.ratingCount;
        })[0];

const getLowestPriceMaterial = (materials: DriverZonePost[]) =>
    materials
        .filter((material) => material.priceAmount !== null)
        .sort((first, second) => {
            const firstPrice = first.priceAmount ?? Number.POSITIVE_INFINITY;
            const secondPrice = second.priceAmount ?? Number.POSITIVE_INFINITY;

            return firstPrice - secondPrice;
        })[0];

const getShortestMaterial = (materials: DriverZonePost[]) =>
    materials
        .filter((material) => material.estimatedLearningMinutes !== null)
        .sort((first, second) => {
            const firstMinutes =
                first.estimatedLearningMinutes ?? Number.POSITIVE_INFINITY;
            const secondMinutes =
                second.estimatedLearningMinutes ?? Number.POSITIVE_INFINITY;

            return firstMinutes - secondMinutes;
        })[0];

const ComparisonSummaryCard = ({
    icon: Icon,
    label,
    value,
}: {
    icon: LucideIcon;
    label: string;
    value: string;
}) => (
    <Card>
        <CardHeader className="space-y-3">
            <BgIcon icon={Icon} color="purple" />
            <div className="space-y-1">
                <p className="text-muted-foreground text-sm">{label}</p>
                <p className="font-bold text-balance">{value}</p>
            </div>
        </CardHeader>
    </Card>
);

const MaterialMobileCard = ({ material }: { material: DriverZonePost }) => (
    <Card>
        <CardHeader className="space-y-4">
            <div className="flex items-start justify-between gap-3">
                <BgIcon icon={GraduationCap} color="purple" />
                <div className="flex flex-wrap justify-end gap-2">
                    {material.commercialLabelLabel && (
                        <Badge variant="pending">
                            {material.commercialLabelLabel}
                        </Badge>
                    )}
                    <Badge variant="secondary">
                        {material.priceTypeLabel || material.priceType}
                    </Badge>
                </div>
            </div>

            <div className="space-y-2">
                <h2 className="text-lg font-bold text-balance">
                    {material.title}
                </h2>
                <p className="text-muted-foreground text-sm">
                    {material.excerpt}
                </p>
            </div>
        </CardHeader>

        <CardContent className="space-y-4">
            <dl className="grid grid-cols-2 gap-3 text-sm">
                <div className="space-y-1">
                    <dt className="text-muted-foreground">Cena</dt>
                    <dd className="font-bold">
                        {getDriverZoneMaterialPriceSummary(material)}
                    </dd>
                </div>
                <div className="space-y-1">
                    <dt className="text-muted-foreground">Ocena</dt>
                    <dd className="font-bold">{formatRating(material)}</dd>
                </div>
                <div className="space-y-1">
                    <dt className="text-muted-foreground">Typ</dt>
                    <dd>{material.materialTypeLabel}</dd>
                </div>
                <div className="space-y-1">
                    <dt className="text-muted-foreground">Czas</dt>
                    <dd>
                        {formatLearningTime(material.estimatedLearningMinutes)}
                    </dd>
                </div>
            </dl>

            <div className="flex flex-col gap-2 sm:flex-row">
                <Button asChild size="sm" className="w-full sm:w-auto">
                    <Link href={getDriverZonePostDetailsHref(material)}>
                        Szczegóły
                        <ArrowRight
                            className="size-4 shrink-0"
                            aria-hidden="true"
                        />
                    </Link>
                </Button>

                {material.requiresPayment ? (
                    <DriverZoneMaterialCheckoutButton
                        postUuid={material.uuid}
                        hasAccess={material.hasAccess}
                        size="sm"
                        variant="outline"
                        className="w-full sm:w-auto"
                    />
                ) : (
                    material.purchaseUrl && (
                        <Button
                            asChild
                            size="sm"
                            variant="outline"
                            className="w-full sm:w-auto"
                        >
                            <a
                                href={material.purchaseUrl}
                                target="_blank"
                                rel="noreferrer"
                            >
                                Przejdź do oferty
                                <ExternalLink
                                    className="size-4 shrink-0"
                                    aria-hidden="true"
                                />
                            </a>
                        </Button>
                    )
                )}
            </div>
        </CardContent>
    </Card>
);

export const DriverZoneMaterialComparison = ({
    materials,
}: DriverZoneMaterialComparisonProps) => {
    const lowestPriceMaterial = getLowestPriceMaterial(materials);
    const bestRatedMaterial = getBestRatedMaterial(materials);
    const shortestMaterial = getShortestMaterial(materials);

    if (materials.length === 0) {
        return (
            <Card>
                <CardHeader className="space-y-2">
                    <h2 className="text-xl font-bold">
                        Brak materiałów do porównania
                    </h2>
                    <p className="text-muted-foreground text-sm">
                        Porównywarka pokaże płatne i freemium materiały po
                        publikacji pierwszych ofert edukacyjnych z ceną.
                    </p>
                </CardHeader>
            </Card>
        );
    }

    return (
        <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-3">
                <ComparisonSummaryCard
                    icon={Banknote}
                    label="Najniższa cena"
                    value={
                        lowestPriceMaterial
                            ? getDriverZoneMaterialPriceSummary(
                                  lowestPriceMaterial,
                              )
                            : 'Brak cen'
                    }
                />
                <ComparisonSummaryCard
                    icon={Star}
                    label="Najwyższa ocena"
                    value={
                        bestRatedMaterial
                            ? formatRating(bestRatedMaterial)
                            : 'Brak ocen'
                    }
                />
                <ComparisonSummaryCard
                    icon={Clock3}
                    label="Najkrótszy materiał"
                    value={
                        shortestMaterial
                            ? formatLearningTime(
                                  shortestMaterial.estimatedLearningMinutes,
                              )
                            : 'Brak danych'
                    }
                />
            </div>

            <div className="grid gap-4 lg:hidden">
                {materials.map((material) => (
                    <MaterialMobileCard
                        key={material.uuid}
                        material={material}
                    />
                ))}
            </div>

            <Card className="hidden lg:block">
                <CardHeader className="space-y-2">
                    <h2 className="text-xl font-bold">Porównanie materiałów</h2>
                    <p className="text-muted-foreground text-sm">
                        Zestawienie pokazuje cenę, typ, autora, ocenę, poziom,
                        czas pracy i etykiety komercyjne bez otwierania każdego
                        materiału osobno.
                    </p>
                </CardHeader>

                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Materiał</TableHead>
                                <TableHead>Cena</TableHead>
                                <TableHead>Typ</TableHead>
                                <TableHead>Autor</TableHead>
                                <TableHead>Ocena</TableHead>
                                <TableHead>Czas</TableHead>
                                <TableHead>Akcje</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {materials.map((material) => (
                                <TableRow key={material.uuid}>
                                    <TableCell className="max-w-72 align-top">
                                        <div className="space-y-2">
                                            <Link
                                                href={getDriverZonePostDetailsHref(
                                                    material,
                                                )}
                                                className="font-bold hover:underline"
                                            >
                                                {material.title}
                                            </Link>
                                            <div className="flex flex-wrap gap-2">
                                                {material.commercialLabelLabel && (
                                                    <Badge variant="pending">
                                                        {
                                                            material.commercialLabelLabel
                                                        }
                                                    </Badge>
                                                )}
                                                {material.authorVerificationStatusLabel && (
                                                    <Badge variant="secondary">
                                                        <BadgeCheck
                                                            className="size-3 shrink-0"
                                                            aria-hidden="true"
                                                        />
                                                        {
                                                            material.authorVerificationStatusLabel
                                                        }
                                                    </Badge>
                                                )}
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell className="align-top font-bold">
                                        {getDriverZoneMaterialPriceSummary(
                                            material,
                                        )}
                                    </TableCell>
                                    <TableCell className="align-top">
                                        <div className="space-y-1">
                                            <div>
                                                {material.materialTypeLabel}
                                            </div>
                                            <div className="text-muted-foreground text-sm">
                                                {
                                                    material.materialDifficultyLevelLabel
                                                }
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell className="align-top">
                                        <div className="space-y-1">
                                            <div>
                                                {material.organizationName ||
                                                    material.authorName}
                                            </div>
                                            {material.authorRole && (
                                                <div className="text-muted-foreground text-sm">
                                                    {material.authorRole}
                                                </div>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell className="align-top">
                                        {formatRating(material)}
                                    </TableCell>
                                    <TableCell className="align-top">
                                        {formatLearningTime(
                                            material.estimatedLearningMinutes,
                                        )}
                                    </TableCell>
                                    <TableCell className="align-top">
                                        <div className="flex flex-col gap-2">
                                            <Button asChild size="sm">
                                                <Link
                                                    href={getDriverZonePostDetailsHref(
                                                        material,
                                                    )}
                                                >
                                                    Szczegóły
                                                </Link>
                                            </Button>
                                            {material.requiresPayment ? (
                                                <DriverZoneMaterialCheckoutButton
                                                    postUuid={material.uuid}
                                                    hasAccess={
                                                        material.hasAccess
                                                    }
                                                    size="sm"
                                                    variant="outline"
                                                />
                                            ) : (
                                                material.purchaseUrl && (
                                                    <Button
                                                        asChild
                                                        size="sm"
                                                        variant="outline"
                                                    >
                                                        <a
                                                            href={
                                                                material.purchaseUrl
                                                            }
                                                            target="_blank"
                                                            rel="noreferrer"
                                                        >
                                                            Oferta
                                                        </a>
                                                    </Button>
                                                )
                                            )}
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
};
