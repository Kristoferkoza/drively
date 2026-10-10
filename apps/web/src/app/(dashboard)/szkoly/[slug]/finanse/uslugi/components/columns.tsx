import { DeactivateEntityButton } from '@/components/entity';
import { createColumn } from '@/components/static-table';
import { Badge } from '@/components/ui/badge';

import type { LicenseCategory } from '@/lib/category';
import { formatMoney } from '@/lib/formatters/money';

import { getSchoolServiceDeactivationCopy } from '../../lib/deactivation-copy';
import { deactivateSchoolService } from '../lib/actions';
import {
    getSchoolServiceFulfillmentLabel,
    getSchoolServiceTypeLabel,
} from '../lib/constants';
import type { SchoolService } from '../lib/schemas';
import { ServiceDialog } from './ServiceDialog';

interface ServiceColumnsParams {
    schoolSlug: string;
    canManagePricing: boolean;
    categories: LicenseCategory[];
}

const getDiscountRulesLabel = (
    rules: SchoolService['courseAddonDiscountRules'],
    unitLabel: string,
) => {
    if (rules.length === 0) return 'bez progów';

    return rules
        .map(
            (rule) =>
                `od ${rule.minQuantity} ${unitLabel}: ${formatMoney(rule.unitPrice)}`,
        )
        .join(', ');
};

export const getServiceColumns = ({
    schoolSlug,
    canManagePricing,
    categories,
}: ServiceColumnsParams) => [
    createColumn<SchoolService>({
        header: 'Usługa',
        cell: (service) => (
            <div>
                <div className="font-bold">{service.name}</div>
                <div className="text-muted-foreground text-xs">
                    {getSchoolServiceTypeLabel(service.serviceType)} ·{' '}
                    {getSchoolServiceFulfillmentLabel(service.fulfillmentType)}
                </div>
                {service.description && (
                    <div className="text-muted-foreground mt-1 max-w-md text-xs">
                        {service.description}
                    </div>
                )}
            </div>
        ),
    }),
    createColumn<SchoolService>({
        header: 'Kategorie',
        cell: (service) =>
            service.categories.length > 0 ? (
                <div className="flex flex-wrap gap-1">
                    {service.categories.map((category) => (
                        <Badge key={category} variant="default">
                            {category}
                        </Badge>
                    ))}
                </div>
            ) : (
                <span className="text-muted-foreground">Wszystkie</span>
            ),
    }),
    createColumn<SchoolService>({
        header: 'Ceny',
        cell: (service) => (
            <div className="space-y-1 text-sm">
                <div>
                    <span className="font-bold">Z kursem:</span>{' '}
                    {formatMoney(service.courseAddonPrice)} /{' '}
                    {service.unitLabel}
                </div>
                <div>
                    <span className="font-bold">Osobno:</span>{' '}
                    {formatMoney(service.standalonePrice)} / {service.unitLabel}
                </div>
                <div className="text-muted-foreground text-xs">
                    ilość {service.minQuantity}-{service.maxQuantity}
                </div>
            </div>
        ),
    }),
    createColumn<SchoolService>({
        header: 'Progi',
        cell: (service) => (
            <div className="space-y-1 text-xs">
                <div>
                    <span className="font-bold">Z kursem:</span>{' '}
                    <span className="text-muted-foreground">
                        {getDiscountRulesLabel(
                            service.courseAddonDiscountRules,
                            service.unitLabel,
                        )}
                    </span>
                </div>
                <div>
                    <span className="font-bold">Osobno:</span>{' '}
                    <span className="text-muted-foreground">
                        {getDiscountRulesLabel(
                            service.standaloneDiscountRules,
                            service.unitLabel,
                        )}
                    </span>
                </div>
            </div>
        ),
    }),
    createColumn<SchoolService>({
        header: 'Widoczność',
        cell: (service) => (
            <div className="flex flex-wrap gap-1">
                <Badge variant={service.isActive ? 'success' : 'default'}>
                    {service.isActive ? 'Aktywna' : 'Nieaktywna'}
                </Badge>
                {service.availableAsCourseAddon && (
                    <Badge variant="pending">Dodatek do kursu</Badge>
                )}
                {service.availableStandalone && (
                    <Badge variant="secondary">Osobno</Badge>
                )}
            </div>
        ),
    }),
    ...(canManagePricing
        ? [
              createColumn<SchoolService>({
                  header: 'Akcje',
                  cell: (service) => (
                      <div className="flex flex-wrap gap-2">
                          <ServiceDialog
                              schoolSlug={schoolSlug}
                              service={service}
                              triggerLabel="Edytuj"
                              categories={categories}
                          />
                          <DeactivateEntityButton
                              action={deactivateSchoolService}
                              schoolSlug={schoolSlug}
                              entityUuid={service.uuid}
                              copy={getSchoolServiceDeactivationCopy(
                                  service.name,
                              )}
                              errorMessage="Nie udało się dezaktywować usługi."
                              disabled={!service.isActive}
                          />
                      </div>
                  ),
                  width: 'fit',
              }),
          ]
        : []),
];
