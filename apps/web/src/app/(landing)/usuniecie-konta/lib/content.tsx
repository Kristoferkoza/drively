import Link from 'next/link';

import { BRAND_EMAIL, BRAND_NAME } from '@/lib/brand';
import { dashboardRoutes } from '@/lib/routes';

import type {
    LegalDocumentMeta,
    LegalSectionData,
} from '../../components/legal/legal-types';

export const accountDeletionMeta: LegalDocumentMeta = {
    eyebrow: 'Twoje konto',
    title: 'Usunięcie konta',
    lede: `Jak trwale usunąć konto ${BRAND_NAME} i co dzieje się z Twoimi danymi.`,
    version: '1.0',
    updatedAt: '2026-08-21',
};

export const accountDeletionSections: LegalSectionData[] = [
    {
        id: 'jak-usunac',
        no: 1,
        title: 'Jak usunąć konto',
        body: (
            <>
                <p>
                    Konto usuwasz samodzielnie, z poziomu aplikacji lub panelu w
                    przeglądarce, bez udziału obsługi:
                </p>
                <ul>
                    <li>
                        <strong>Aplikacja mobilna:</strong> Profil →
                        Bezpieczeństwo → Usuń konto.
                    </li>
                    <li>
                        <strong>Panel w przeglądarce:</strong>{' '}
                        <Link href={dashboardRoutes.profileActions.format()}>
                            Profil → Akcje
                        </Link>
                        , sekcja „Usunięcie konta". Wymaga zalogowania i
                        potwierdzenia hasłem (albo samej treści usuwanej frazy,
                        jeśli logujesz się przez Google lub Facebook).
                    </li>
                </ul>
            </>
        ),
    },
    {
        id: 'co-sie-dzieje',
        no: 2,
        title: 'Co dzieje się z Twoimi danymi',
        body: (
            <ul>
                <li>
                    Usuwamy Twoje dane osobowe z konta, a dostęp do aplikacji
                    zostaje natychmiast zablokowany.
                </li>
                <li>
                    Adres e-mail wraca do obiegu: możesz później założyć konto
                    od nowa na ten sam adres.
                </li>
                <li>
                    Szkoła, w której się szkoliłeś, zachowuje dokumentację
                    szkolenia, do której zobowiązuje ją prawo (m.in. książka
                    ewidencji osób szkolonych, karty jazd), bez danych
                    umożliwiających Twoją identyfikację poza tym, czego wymaga
                    przepis.
                </li>
            </ul>
        ),
    },
    {
        id: 'bez-dostepu',
        no: 3,
        title: 'Nie możesz się zalogować?',
        body: (
            <p>
                Jeśli nie masz już dostępu do konta (np. utraciłeś dostęp do
                skrzynki e-mail), napisz na{' '}
                <a href={`mailto:${BRAND_EMAIL}`}>{BRAND_EMAIL}</a> z prośbą o
                usunięcie konta. Poprosimy o dane potrzebne do potwierdzenia
                tożsamości, żeby nikt inny nie mógł usunąć konta w Twoim
                imieniu.
            </p>
        ),
    },
];
