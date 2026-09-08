import { ForbiddenState } from '@/components/ForbiddenState';

import { privatePageMetadata } from '@/lib/seo/metadata';
import { isForbidden } from '@/server';

import { getSchoolAccessOrForbidden, isSchoolAreaDenied } from '../lib/access';
import { SchoolAreaForbidden } from '../shared/components/SchoolAreaForbidden';
import { FinanceOverviewPanel } from './components/FinanceOverviewPanel';
import { ManagerialFinancePanel } from './components/ManagerialFinancePanel';
import { getSchoolFinances, getSchoolManagerialFinance } from './lib/api';

export const metadata = privatePageMetadata(
    'Finanse szkoły',
    'Monitoruj przychody, płatności i rozliczenia szkoły jazdy.',
);
const FinanceOverviewPage = async ({
    params,
}: {
    params: Promise<{ slug: string }>;
}) => {
    const { slug } = await params;

    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['finances:view'],
    });
    if (isSchoolAreaDenied(access)) {
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
    }

    const [finances, managerial] = await Promise.all([
        getSchoolFinances(slug),
        // L26-AN-10 slice 4/8, narrowed by QA-45: the report needs the reach of
        // the whole school, the rest of this page does not. A refusal stays in
        // its own panel instead of taking the payments list with it.
        getSchoolManagerialFinance(slug),
    ]);

    return (
        <>
            <FinanceOverviewPanel finances={finances} schoolSlug={slug} />
            {isForbidden(managerial) ? (
                // QA-45: the report covers the whole school, including payouts
                // and complaints that carry no branch, so it needs the reach of
                // the whole school. The payments list above narrows and stays.
                <ForbiddenState
                    title="Brak dostępu do raportu zarządczego"
                    description="Raport obejmuje finanse całej szkoły, w tym wypłaty i reklamacje, których nie da się przypisać do oddziału. Twój zakres danych jest węższy, więc zbiorczy raport jest niedostępny. Lista płatności powyżej pokazuje Twój zakres."
                />
            ) : (
                managerial && <ManagerialFinancePanel managerial={managerial} />
            )}
        </>
    );
};

export default FinanceOverviewPage;
