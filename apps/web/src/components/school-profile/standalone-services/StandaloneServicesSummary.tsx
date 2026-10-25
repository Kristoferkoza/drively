import { PaymentCheckoutButton } from '@/components/payments/PaymentCheckoutButton';

import { formatMoney } from '@/lib/formatters/money';
import { formatCountPl } from '@/utils/pluralize-pl';

import type { SelectedStandaloneServiceSummary } from './types';

interface StandaloneServicesSummaryProps {
    selectedServices: SelectedStandaloneServiceSummary[];
}

export const StandaloneServicesSummary = ({
    selectedServices,
}: StandaloneServicesSummaryProps) => {
    const selectedTotalPrice = selectedServices.reduce(
        (total, selectedService) => total + selectedService.totalPrice,
        0,
    );
    const checkoutItems = selectedServices.map((selectedService) => ({
        serviceUuid: selectedService.service.uuid,
        quantity: selectedService.quantity,
    }));

    return (
        <div className="bg-muted/30 space-y-3 rounded-md border p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <p className="text-foreground font-bold">
                        Podsumowanie usług
                    </p>
                    <p className="text-muted-foreground text-sm">
                        {selectedServices.length > 0
                            ? `${formatCountPl(selectedServices.length, {
                                  one: 'wybrana usługa',
                                  few: 'wybrane usługi',
                                  many: 'wybranych usług',
                              })} w jednej płatności.`
                            : 'Zaznacz usługi, które chcesz kupić.'}
                    </p>
                </div>
                <p className="text-primary-text text-2xl font-bold">
                    {formatMoney(selectedTotalPrice)}
                </p>
            </div>

            {selectedServices.length > 0 && (
                <div className="space-y-1 text-sm">
                    {selectedServices.map((selectedService) => (
                        <div
                            key={selectedService.service.uuid}
                            className="text-muted-foreground flex justify-between gap-3"
                        >
                            <span>
                                {selectedService.service.name} x{' '}
                                {selectedService.quantity}{' '}
                                {selectedService.service.unitLabel}
                            </span>
                            <span className="text-foreground font-bold">
                                {formatMoney(selectedService.totalPrice)}
                            </span>
                        </div>
                    ))}
                </div>
            )}

            <PaymentCheckoutButton
                schoolServiceItems={checkoutItems}
                className="w-full"
                disabled={selectedServices.length === 0}
                errorMessage="Nie udało się rozpocząć płatności za usługi. Nic nie zostało pobrane. Spróbuj ponownie za chwilę."
            >
                {`Opłać i zamów za ${formatMoney(selectedTotalPrice)}`}
            </PaymentCheckoutButton>
        </div>
    );
};
