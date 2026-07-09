import { notFound } from 'next/navigation';

import { canAccessFinanceTab } from '../../_shared/lib/schoolAreaNavigationAccess';
import { getSchoolAccessOrNotFound } from '../../lib/access';
import { FinancesAreaShell } from '../components/FinancesAreaShell';
import { FinanceOfferTabs } from './components/FinanceOfferTabs';

const FinanceOfferLayout = async ({
    children,
    params,
}: {
    children: React.ReactNode;
    params: Promise<{ uuid: string }>;
}) => {
    const { uuid } = await params;
    const access = await getSchoolAccessOrNotFound(uuid, {
        requireGroupsAny: ['financeView', 'pricingView'],
    });

    if (!canAccessFinanceTab(access.schoolDetails.permissions, 'offer')) {
        notFound();
    }

    return (
        <FinancesAreaShell
            schoolUuid={uuid}
            permissions={access.schoolDetails.permissions}
        >
            <div className="space-y-4">
                <div className="space-y-1">
                    <h2 className="text-lg font-bold">Oferta i sprzedaż</h2>
                    <p className="text-muted-foreground text-sm">
                        Zarządzaj kursami, usługami dodatkowymi i zamówieniami
                        kupowanymi przez kursantów.
                    </p>
                </div>

                <FinanceOfferTabs
                    schoolUuid={uuid}
                    permissions={access.schoolDetails.permissions}
                >
                    {children}
                </FinanceOfferTabs>
            </div>
        </FinancesAreaShell>
    );
};

export default FinanceOfferLayout;
