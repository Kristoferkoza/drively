import Link from 'next/link';

import { BadgeCheck } from 'lucide-react';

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

import type { DriverZonePost } from '../../lib/schemas';
import {
    getDriverZoneMaterialPriceSummary,
    getDriverZonePostDetailsHref,
} from '../../lib/utils';
import { MaterialCheckoutDialog } from './MaterialCheckoutDialog';
import {
    formatLearningTime,
    formatMaterialRating,
} from './materialComparisonUtils';

interface MaterialComparisonTableProps {
    materials: DriverZonePost[];
}

export const MaterialComparisonTable = ({
    materials,
}: MaterialComparisonTableProps) => (
    <Card className="hidden lg:block">
        <CardHeader className="space-y-2">
            <h2 className="text-xl font-bold">Porównanie materiałów</h2>
            <p className="text-muted-foreground text-sm">
                Zestawienie pokazuje cenę, typ, autora, ocenę, poziom, czas
                pracy i etykiety komercyjne bez otwierania każdego materiału
                osobno.
            </p>
        </CardHeader>

        <CardContent>
            <div className="overflow-x-auto">
                <Table className="min-w-240">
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
                                        <div>{material.materialTypeLabel}</div>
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
                                    {formatMaterialRating(material)}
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
                                            <MaterialCheckoutDialog
                                                postUuid={material.uuid}
                                                title={material.title}
                                                priceSummary={getDriverZoneMaterialPriceSummary(
                                                    material,
                                                )}
                                                hasAccess={material.hasAccess}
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
            </div>
        </CardContent>
    </Card>
);
