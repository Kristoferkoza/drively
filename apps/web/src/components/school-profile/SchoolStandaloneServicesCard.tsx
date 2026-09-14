'use client';

import { useMemo, useState } from 'react';

import type { PublicSchoolService } from '@/components/school-profile/schemas';
import { Badge } from '@/components/ui/badge';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { formatCountPl } from '@/utils/pluralize-pl';

import { StandaloneServiceRow } from './standalone-services/StandaloneServiceRow';
import { StandaloneServicesSummary } from './standalone-services/StandaloneServicesSummary';
import {
    getInitialStandaloneServiceQuantities,
    getNormalizedStandaloneServiceQuantity,
    getStandaloneServiceSummary,
} from './standalone-services/selection';
import type { StandaloneServiceQuantities } from './standalone-services/types';

interface SchoolStandaloneServicesCardProps {
    services: PublicSchoolService[];
}

export const SchoolStandaloneServicesCard = ({
    services,
}: SchoolStandaloneServicesCardProps) => {
    const [selectedServiceUuids, setSelectedServiceUuids] = useState<string[]>(
        [],
    );
    const [quantities, setQuantities] = useState<StandaloneServiceQuantities>(
        () => getInitialStandaloneServiceQuantities(services),
    );

    const selectedServices = useMemo(
        () =>
            services
                .filter((service) =>
                    selectedServiceUuids.includes(service.uuid),
                )
                .map((service) =>
                    getStandaloneServiceSummary(
                        service,
                        quantities[service.uuid] ?? service.minQuantity,
                    ),
                ),
        [quantities, selectedServiceUuids, services],
    );

    if (services.length === 0) return null;

    const updateSelectedService = (serviceUuid: string, selected: boolean) => {
        setSelectedServiceUuids((currentServiceUuids) => {
            if (selected) {
                if (currentServiceUuids.includes(serviceUuid))
                    return currentServiceUuids;

                return [...currentServiceUuids, serviceUuid];
            }

            return currentServiceUuids.filter(
                (currentServiceUuid) => currentServiceUuid !== serviceUuid,
            );
        });
    };

    const updateQuantity = (service: PublicSchoolService, value: number) => {
        setQuantities((currentQuantities) => ({
            ...currentQuantities,
            [service.uuid]: getNormalizedStandaloneServiceQuantity(
                value,
                service,
            ),
        }));
    };

    return (
        <Card>
            <CardHeader>
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                        <CardTitle>Usługi dodatkowe</CardTitle>
                        <CardDescription>
                            Dodaj do koszyka jazdy doszkalające, podstawienie
                            pojazdu, badania albo inne usługi szkoły i opłać je
                            jedną płatnością.
                        </CardDescription>
                    </div>
                    <Badge
                        variant={
                            selectedServices.length > 0
                                ? 'success'
                                : 'secondary'
                        }
                    >
                        {selectedServices.length > 0
                            ? `${selectedServices.length} z ${services.length} usług`
                            : formatCountPl(services.length, {
                                  one: 'usługa',
                                  few: 'usługi',
                                  many: 'usług',
                              })}
                    </Badge>
                </div>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="divide-border rounded-md border">
                    {services.map((service) => {
                        const selected = selectedServiceUuids.includes(
                            service.uuid,
                        );
                        const quantity =
                            quantities[service.uuid] ?? service.minQuantity;
                        const summary = getStandaloneServiceSummary(
                            service,
                            quantity,
                        );

                        return (
                            <StandaloneServiceRow
                                key={service.uuid}
                                service={service}
                                selected={selected}
                                quantity={quantity}
                                summary={summary}
                                onSelectionChange={updateSelectedService}
                                onQuantityChange={updateQuantity}
                            />
                        );
                    })}
                </div>

                <StandaloneServicesSummary
                    selectedServices={selectedServices}
                />
            </CardContent>
        </Card>
    );
};
