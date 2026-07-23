import { notFound } from 'next/navigation';

import { toSchoolPolicy } from '@/lib/work-permissions';

import { canAccessFinanceTab } from '../../_shared/lib/schoolAreaNavigationAccess';
import { getSchoolAccessOrNotFound } from '../../lib/access';
import { FinancesAreaShell } from '../components/FinancesAreaShell';
import { FinanceOfferTabs } from './components/FinanceOfferTabs';

const FinanceOfferLayout = async ({
    children,
    params,
}: {
    children: React.ReactNode;
    params: Promise<{ slug: string }>;
}) => {
    const { slug } = await params;
    const access = await getSchoolAccessOrNotFound(slug, {
        requireCapabilitiesAny: ['finances:view', 'pricing:view'],
    });

    if (!canAccessFinanceTab(access.schoolDetails, 'offer')) {
        notFound();
    }

    return (
        <FinancesAreaShell
            schoolSlug={slug}
            policy={toSchoolPolicy(access.schoolDetails)}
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
                    schoolSlug={slug}
                    policy={toSchoolPolicy(access.schoolDetails)}
                >
                    {children}
                </FinanceOfferTabs>
            </div>
        </FinancesAreaShell>
    );
};

export default FinanceOfferLayout;
