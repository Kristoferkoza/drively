import type { BadgeVariant } from '@/components/ui/badge';

export const getFinanceSellerStatusLabel = (status: string) => {
    switch (status) {
        case 'ACTIVE':
            return 'Aktywne';
        case 'NEEDS_VERIFICATION':
            return 'Wymaga weryfikacji';
        case 'DISABLED':
            return 'Wyłączone';
        default:
            return status;
    }
};

export const getFinanceOnboardingStatusLabel = (status: string) => {
    switch (status) {
        case 'NOT_STARTED':
            return 'Nie rozpoczęto';
        case 'PENDING':
            return 'W toku';
        case 'ACTIVE':
            return 'Aktywny';
        case 'RESTRICTED':
            return 'Ograniczony';
        default:
            return status;
    }
};

export const getFinancePayoutStatusLabel = (status: string) => {
    switch (status) {
        case 'DRAFT':
            return 'W przygotowaniu';
        // Counted in the scheduled tile; the pending one is the net amount no payout covers yet.
        case 'PENDING':
            return 'Zaplanowana';
        case 'PAID':
            return 'Wypłacona';
        case 'FAILED':
            return 'Odrzucona';
        case 'CANCELLED':
            return 'Anulowana';
        default:
            return status;
    }
};

export const getFinancePayoutStatusVariant = (status: string): BadgeVariant => {
    switch (status) {
        case 'PAID':
            return 'success';
        case 'PENDING':
            return 'pending';
        case 'FAILED':
            return 'destructive';
        default:
            return 'secondary';
    }
};
