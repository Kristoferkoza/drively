import Link from 'next/link';

import { ArrowRight, ExternalLink, GraduationCap } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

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

interface MaterialComparisonMobileCardProps {
    material: DriverZonePost;
}

export const MaterialComparisonMobileCard = ({
    material,
}: MaterialComparisonMobileCardProps) => (
    <Card>
        <CardHeader className="space-y-4">
            <div className="flex items-start justify-between gap-3">
                <BgIcon icon={GraduationCap} color="navy" />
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
                    <dd className="font-bold">
                        {formatMaterialRating(material)}
                    </dd>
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
                    <MaterialCheckoutDialog
                        postUuid={material.uuid}
                        title={material.title}
                        priceSummary={getDriverZoneMaterialPriceSummary(
                            material,
                        )}
                        hasAccess={material.hasAccess}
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
