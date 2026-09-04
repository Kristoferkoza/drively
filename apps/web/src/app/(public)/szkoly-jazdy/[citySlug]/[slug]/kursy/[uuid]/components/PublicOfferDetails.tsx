import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { getCourseVariantTypeLabel } from '@/lib/course-variants';
import { formatMoney } from '@/lib/formatters/money';

import type { SchoolCourse } from '../../../../../lib/schemas';

interface PublicOfferDetailsProps {
    offer: SchoolCourse;
}

export const PublicOfferDetails = ({ offer }: PublicOfferDetailsProps) => (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
            <CardHeader>
                <CardTitle>Warianty kursu</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
                <div className="flex flex-wrap gap-2">
                    <Badge showIcon={false}>kat. {offer.category}</Badge>
                    <Badge showIcon={false}>
                        {offer.theoryHours} godz. teorii
                        {offer.firstAidHours > 0 &&
                            ` (w tym ${offer.firstAidHours} godz. pierwszej pomocy)`}
                    </Badge>
                    <Badge showIcon={false}>
                        {offer.practiceHours} godz. praktyki
                    </Badge>
                </div>
                {offer.variants.map((variant) => (
                    <div
                        key={variant.uuid}
                        className="border-border flex items-center justify-between gap-3 rounded-lg border p-3"
                    >
                        <div className="space-y-0.5">
                            <p className="font-bold">{variant.name}</p>
                            <p className="text-muted-foreground text-sm">
                                {getCourseVariantTypeLabel(variant.variantType)}
                                {' · '}
                                {variant.practiceHours} godz. praktyki
                            </p>
                        </div>
                        <span className="text-primary-text font-bold whitespace-nowrap">
                            {formatMoney(variant.price)}
                        </span>
                    </div>
                ))}
                {offer.variants.length === 0 && (
                    <p className="text-muted-foreground text-sm">
                        Cena podstawowa: {formatMoney(offer.price)}
                    </p>
                )}
            </CardContent>
        </Card>

        <div className="space-y-6">
            {offer.theoryOptions.length > 0 && (
                <Card>
                    <CardHeader>
                        <CardTitle>Teoria do wyboru</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                        {offer.theoryOptions.map((option) => (
                            <div
                                key={option.uuid ?? option.name}
                                className="flex items-center justify-between gap-3 text-sm"
                            >
                                <span>{option.name}</span>
                                <span className="text-muted-foreground whitespace-nowrap">
                                    {option.priceDelta > 0
                                        ? `+${formatMoney(option.priceDelta)}`
                                        : 'w cenie'}
                                </span>
                            </div>
                        ))}
                    </CardContent>
                </Card>
            )}

            {offer.serviceAddons.length > 0 && (
                <Card>
                    <CardHeader>
                        <CardTitle>Usługi dodatkowe</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                        {offer.serviceAddons.map((addon) => (
                            <div
                                key={addon.uuid}
                                className="flex items-center justify-between gap-3 text-sm"
                            >
                                <span>{addon.name}</span>
                                <span className="text-muted-foreground whitespace-nowrap">
                                    {formatMoney(addon.price)} /{' '}
                                    {addon.unitLabel}
                                </span>
                            </div>
                        ))}
                    </CardContent>
                </Card>
            )}
        </div>
    </div>
);
