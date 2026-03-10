import { BookOpen } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

export default async function PricingPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;

    // TODO: podmień na realne uprawnienia
    // const canManagePricing = true;

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Cennik"
                icon={BookOpen}
                backLinkHref={`/szkoly/${uuid}`}
                backLinkText="Wróć do strony głównej"
            />
        </div>
    );
}
