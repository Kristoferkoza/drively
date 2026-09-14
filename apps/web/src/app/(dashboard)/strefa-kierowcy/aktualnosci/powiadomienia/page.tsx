import type { Metadata } from 'next';

import { BellRing, PauseCircle, PlayCircle, Trash2 } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { EmptyState } from '@/components/EmptyState';
import { Heading } from '@/components/Heading';
import type { SelectOption } from '@/components/select';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { BRAND_NAME } from '@/lib/brand';
import { getLicenseCategoryShortOptions } from '@/lib/category';
import { getLicenseCategories } from '@/lib/category/api';
import { driverZoneRoutes } from '@/lib/routes';

import { PendingActionButton } from '../../components/PendingActionButton';
import {
    deleteLegalUpdateSubscription,
    toggleLegalUpdateSubscription,
} from '../../lib/actions/legal-update-subscriptions';
import {
    getDriverZoneLegalUpdateSubscriptions,
    getDriverZonePostFilterOptions,
} from '../../lib/api';
import type {
    DriverZoneLegalUpdateSubscription,
    DriverZonePostFilterOptions,
} from '../../lib/schemas';
import { LegalUpdateSubscriptionCreateForm } from './components/LegalUpdateSubscriptionCreateForm';

export const metadata: Metadata = {
    title: 'Powiadomienia o zmianach prawnych - Strefa kierowcy',
};

const getOptionLabel = (options: SelectOption[], value: string): string => {
    if (!value) return '';
    return options.find((option) => option.value === value)?.label ?? value;
};

const getSubscriptionCriteria = (
    subscription: DriverZoneLegalUpdateSubscription,
    options: DriverZonePostFilterOptions,
): string[] =>
    [
        subscription.city,
        subscription.licenseCategory,
        getOptionLabel(options.legalScopes, subscription.legalScope),
        getOptionLabel(
            options.legalImpactLevels,
            subscription.legalImpactLevel,
        ),
        subscription.importantOnly ? 'Tylko ważne alerty' : '',
    ].filter(Boolean);

const LegalUpdateSubscriptionCard = ({
    subscription,
    options,
}: {
    subscription: DriverZoneLegalUpdateSubscription;
    options: DriverZonePostFilterOptions;
}) => {
    const toggleAction = toggleLegalUpdateSubscription.bind(
        null,
        subscription.uuid,
        !subscription.isActive,
    );
    const deleteAction = deleteLegalUpdateSubscription.bind(
        null,
        subscription.uuid,
    );
    const criteria = getSubscriptionCriteria(subscription, options);

    return (
        <Card>
            <CardHeader className="space-y-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-2">
                        <CardTitle>{subscription.name}</CardTitle>
                        <div className="flex flex-wrap gap-2">
                            {criteria.map((item) => (
                                <Badge key={item} variant="default">
                                    {item}
                                </Badge>
                            ))}
                        </div>
                    </div>
                    <Badge
                        variant={subscription.isActive ? 'success' : 'default'}
                    >
                        {subscription.isActive ? 'Aktywne' : 'Wstrzymane'}
                    </Badge>
                </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 sm:flex-row sm:justify-end">
                <form action={toggleAction}>
                    <PendingActionButton
                        variant="outline"
                        className="w-full sm:w-auto"
                    >
                        {subscription.isActive ? (
                            <PauseCircle
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                        ) : (
                            <PlayCircle
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                        )}
                        {subscription.isActive ? 'Wstrzymaj' : 'Wznów'}
                    </PendingActionButton>
                </form>
                <form action={deleteAction}>
                    <PendingActionButton
                        variant="ghost"
                        className="w-full sm:w-auto"
                    >
                        <Trash2
                            className="size-4 shrink-0"
                            aria-hidden="true"
                        />
                        Usuń
                    </PendingActionButton>
                </form>
            </CardContent>
        </Card>
    );
};

const DriverZoneLegalUpdateSubscriptionsPage = async () => {
    const [subscriptions, filterOptions, categories] = await Promise.all([
        getDriverZoneLegalUpdateSubscriptions(),
        getDriverZonePostFilterOptions('LEGAL_UPDATE'),
        getLicenseCategories(),
    ]);

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Powiadomienia o zmianach prawnych"
                description={
                    `Zapisz kryteria, a ${BRAND_NAME} przypomni Ci o nowych aktualnościach ` +
                    'prawnych dotyczących wybranej kategorii, miasta albo grupy kierowców.'
                }
                backLinkHref={driverZoneRoutes.legalUpdates.format()}
                backLinkText="Wróć do aktualności"
            />

            <LegalUpdateSubscriptionCreateForm
                licenseCategoryOptions={getLicenseCategoryShortOptions(
                    categories,
                )}
                legalScopeOptions={filterOptions.legalScopes}
                legalImpactLevelOptions={filterOptions.legalImpactLevels}
            />

            <section className="space-y-4">
                <div className="space-y-1">
                    <Heading level={2}>Moje powiadomienia</Heading>
                    <p className="text-muted-foreground text-sm">
                        Powiadomienia działają na nowych, opublikowanych
                        aktualnościach prawnych i można je w każdej chwili
                        wstrzymać bez usuwania kryteriów.
                    </p>
                </div>

                {subscriptions.length > 0 ? (
                    <div className="grid gap-4 lg:grid-cols-2">
                        {subscriptions.map((subscription) => (
                            <LegalUpdateSubscriptionCard
                                key={subscription.uuid}
                                subscription={subscription}
                                options={filterOptions}
                            />
                        ))}
                    </div>
                ) : (
                    <EmptyState
                        title="Nie masz jeszcze powiadomień o zmianach prawnych"
                        description="Dodaj pierwsze powiadomienie, żeby nie przegapić zmian ważnych dla Twojej kategorii lub miasta."
                        icon={BellRing}
                        variant="compact"
                    />
                )}
            </section>
        </div>
    );
};

export default DriverZoneLegalUpdateSubscriptionsPage;
