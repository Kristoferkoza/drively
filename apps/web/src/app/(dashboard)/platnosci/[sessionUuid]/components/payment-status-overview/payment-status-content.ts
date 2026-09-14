import {
    AlertCircle,
    CheckCircle2,
    Clock3,
    XCircle,
    type LucideIcon,
} from 'lucide-react';

import type { PaymentCheckoutSession } from '@/lib/payments/schemas';

type CheckoutStatusContent = {
    title: string;
    description: string;
    icon: LucideIcon;
};

export const checkoutStatusContent = {
    PENDING: {
        title: 'Czekamy na potwierdzenie płatności',
        description:
            'Po potwierdzeniu płatności dostęp zostanie odblokowany automatycznie. Ten widok odświeża się bez ręcznego przeładowania.',
        icon: Clock3,
    },
    REQUIRES_ACTION: {
        title: 'Potrzebne jest dodatkowe potwierdzenie',
        description:
            'Dokończ wymagany krok płatności, a następnie wróć tutaj, żeby sprawdzić aktualny status dostępu.',
        icon: AlertCircle,
    },
    SUCCEEDED: {
        title: 'Płatność zakończona sukcesem',
        description:
            'Dostęp jest aktywny. Możesz przejść do zakupionych materiałów albo wrócić do panelu użytkownika.',
        icon: CheckCircle2,
    },
    FAILED: {
        title: 'Płatność została odrzucona',
        description:
            'Dostęp nie został aktywowany. Wróć do produktu i spróbuj ponownie albo wyślij zgłoszenie, jeśli środki zostały pobrane.',
        icon: XCircle,
    },
    CANCELLED: {
        title: 'Płatność została anulowana',
        description:
            'Nie aktywowaliśmy dostępu do produktu. Możesz wrócić do oferty i rozpocząć płatność ponownie.',
        icon: XCircle,
    },
    EXPIRED: {
        title: 'Link do płatności wygasł',
        description:
            'Ta płatność nie może już aktywować dostępu. Wróć do produktu i rozpocznij nową płatność.',
        icon: XCircle,
    },
} as const satisfies Record<
    PaymentCheckoutSession['status'],
    CheckoutStatusContent
>;

export const pendingCheckoutStatuses: PaymentCheckoutSession['status'][] = [
    'PENDING',
    'REQUIRES_ACTION',
];
