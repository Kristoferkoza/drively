import { toSchoolPolicy } from '@/lib/work-permissions';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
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
    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['finances:view', 'pricing:view'],
    });

    // A layout denial answers for the whole subtree, so it stands on its own:
    // every tab the module shell would draw leads back to this same gate.
    // `canAccessFinanceTab(policy, 'offer')` used to be re-checked here and is
    // gone, because it is this very pair of capabilities - the second check
    // could not fail once the first had passed.
    if (isSchoolAreaDenied(access)) {
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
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
