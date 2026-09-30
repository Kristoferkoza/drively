import type { PaymentAccessSummary } from '@/lib/payments/schemas';

interface TheoryFreeLimitCardProps {
    access: PaymentAccessSummary['theory'];
}

export const TheoryFreeLimitCard = ({ access }: TheoryFreeLimitCardProps) => (
    <div className="rounded-lg border p-4">
        <p className="font-bold">Dzisiejszy darmowy limit</p>
        <p className="text-muted-foreground text-sm">
            Pozostało:{' '}
            {Math.min(
                access.freeExamAttemptsRemainingToday,
                access.freeExamAttemptsPerDay,
            )}
            /{access.freeExamAttemptsPerDay} egzamin próbny.
        </p>
    </div>
);
