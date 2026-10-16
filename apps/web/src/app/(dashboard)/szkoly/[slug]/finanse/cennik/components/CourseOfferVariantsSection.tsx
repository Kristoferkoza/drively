'use client';

import { useState } from 'react';

import { Plus } from 'lucide-react';

import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { getCourseVariantTypeLabel } from '@/lib/course-variants';
import { formatMoney } from '@/lib/formatters/money';

import type { CourseOffer } from '../lib/schemas';
import { CourseOfferVariantForm } from './CourseOfferVariantForm';
import { getCourseOfferVariantFormValues } from './course-offer-defaults';

type CourseOfferVariant = CourseOffer['variants'][number];

const VariantSummary = ({ variant }: { variant: CourseOfferVariant }) => (
    <span className="flex min-w-0 flex-1 flex-col gap-1 text-left sm:flex-row sm:items-center sm:justify-between">
        <span className="min-w-0">
            <span className="block font-bold wrap-break-word">
                {variant.name}
            </span>
            <span className="text-muted-foreground block text-xs">
                {getCourseVariantTypeLabel(variant.variantType)} ·{' '}
                {formatMoney(variant.price)}
            </span>
        </span>
        <span className="flex flex-wrap gap-1">
            {variant.isDefault && <Badge variant="pending">Domyślny</Badge>}
            <Badge variant={variant.isActive ? 'success' : 'default'}>
                {variant.isActive ? 'Aktywny' : 'Nieaktywny'}
            </Badge>
            {!variant.acceptsEnrollments && <Badge>Bez zapisów</Badge>}
        </span>
    </span>
);

// Each variant is a collapsed row saved on its own, so editing one never resends the others.
export const CourseOfferVariantsSection = ({
    schoolSlug,
    offer,
    canEdit,
}: {
    schoolSlug: string;
    offer: CourseOffer;
    canEdit: boolean;
}) => {
    const [adding, setAdding] = useState(false);

    return (
        <Card>
            <CardHeader>
                <CardTitle>Warianty kursu</CardTitle>
                <CardDescription>
                    Tryby tego samego kursu: standardowy, przyspieszony,
                    indywidualny, automat albo tylko praktyka. Każdy ma własną
                    cenę i godziny i zapisuje się osobno.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {offer.variants.length === 0 ? (
                    <div className="text-muted-foreground rounded-lg border border-dashed p-4 text-sm">
                        Brak wariantów. Powstanie jeden domyślny, wyliczony z
                        ceny bazowej, ale warto dodać realne tryby kursu
                        widoczne w cenniku szkoły.
                    </div>
                ) : (
                    <Accordion type="multiple" className="space-y-2">
                        {offer.variants.map((variant) => (
                            <AccordionItem
                                key={variant.uuid}
                                value={variant.uuid}
                            >
                                <AccordionTrigger className="gap-3">
                                    <VariantSummary variant={variant} />
                                </AccordionTrigger>
                                <AccordionContent>
                                    <CourseOfferVariantForm
                                        defaultFormValues={getCourseOfferVariantFormValues(
                                            schoolSlug,
                                            offer,
                                            variant,
                                        )}
                                        canEdit={canEdit}
                                        updatedAt={variant.updatedAt}
                                    />
                                </AccordionContent>
                            </AccordionItem>
                        ))}
                    </Accordion>
                )}

                {canEdit &&
                    (adding ? (
                        <div className="space-y-3 rounded-lg border p-3">
                            <p className="font-bold">Nowy wariant</p>
                            <CourseOfferVariantForm
                                defaultFormValues={getCourseOfferVariantFormValues(
                                    schoolSlug,
                                    offer,
                                )}
                                canEdit
                                onSaved={() => setAdding(false)}
                                onCancel={() => setAdding(false)}
                            />
                        </div>
                    ) : (
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            icon={Plus}
                            onClick={() => setAdding(true)}
                        >
                            Dodaj wariant
                        </Button>
                    ))}
            </CardContent>
        </Card>
    );
};
