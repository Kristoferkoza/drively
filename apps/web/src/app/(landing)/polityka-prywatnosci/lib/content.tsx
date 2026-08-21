import Link from 'next/link';

import { BRAND_EMAIL, BRAND_NAME } from '@/lib/brand';

import type {
    LegalDocumentMeta,
    LegalSectionData,
} from '../../components/legal/legal-types';

export const privacyPolicyMeta: LegalDocumentMeta = {
    eyebrow: 'Dokument prawny',
    title: 'Polityka prywatności',
    lede: `Jak ${BRAND_NAME} przetwarza i chroni dane osobowe Użytkowników.`,
    version: '1.0',
    updatedAt: '2026-06-25',
};

export const privacyPolicySections: LegalSectionData[] = [
    {
        id: 'administrator',
        no: 1,
        title: 'Administrator danych',
        body: (
            <ol>
                <li>
                    Administratorem danych osobowych Użytkowników jest{' '}
                    <strong>
                        [ pełna nazwa podmiotu, adres siedziby, NIP ]
                    </strong>{' '}
                    - operator platformy {BRAND_NAME}. Dane rejestrowe zostaną
                    uzupełnione przed publikacją produkcyjną.
                </li>
                <li>
                    W sprawach dotyczących danych osobowych można kontaktować
                    się pod adresem{' '}
                    <a href={`mailto:${BRAND_EMAIL}`}>{BRAND_EMAIL}</a>.
                </li>
            </ol>
        ),
    },
    {
        id: 'jakie-dane',
        no: 2,
        title: 'Jakie dane przetwarzamy',
        body: (
            <ul>
                <li>
                    <strong>Dane konta</strong> - imię, adres e-mail, hasło w
                    postaci zaszyfrowanej.
                </li>
                <li>
                    <strong>Dane profilu i kursu</strong> - kategoria prawa
                    jazdy, postęp nauki, zapisy, wybrana Szkoła i Instruktor.
                </li>
                <li>
                    <strong>Dane techniczne</strong> - informacje o sesji i
                    urządzeniu niezbędne do bezpiecznego działania Platformy.
                </li>
                <li>
                    <strong>Treści</strong> - materiały i opinie dodawane przez
                    Użytkownika w Strefie kierowcy.
                </li>
            </ul>
        ),
    },
    {
        id: 'cele-i-podstawy',
        no: 3,
        title: 'Cele i podstawy przetwarzania',
        body: (
            <ul>
                <li>
                    <strong>Świadczenie Usług</strong> - wykonanie umowy (art. 6
                    ust. 1 lit. b RODO).
                </li>
                <li>
                    <strong>Płatności i rozliczenia</strong> - wykonanie umowy
                    oraz obowiązki prawne (art. 6 ust. 1 lit. b i c RODO).
                </li>
                <li>
                    <strong>Bezpieczeństwo i rozwój Platformy</strong> - prawnie
                    uzasadniony interes administratora (art. 6 ust. 1 lit. f
                    RODO).
                </li>
                <li>
                    <strong>Komunikacja marketingowa</strong> - wyłącznie na
                    podstawie zgody (art. 6 ust. 1 lit. a RODO), którą można
                    wycofać w każdej chwili.
                </li>
            </ul>
        ),
    },
    {
        id: 'odbiorcy',
        no: 4,
        title: 'Odbiorcy danych',
        body: (
            <ol>
                <li>
                    Gdy Kursant zapisuje się na kurs, niezbędne dane są
                    udostępniane wybranej{' '}
                    <strong>Szkole i Instruktorowi</strong> w celu realizacji
                    szkolenia.
                </li>
                <li>
                    Korzystamy z zaufanych dostawców (hosting, obsługa
                    płatności, wysyłka wiadomości), którzy przetwarzają dane na
                    nasze zlecenie i zgodnie z umowami powierzenia.
                </li>
                <li>
                    Dane mogą zostać udostępnione organom publicznym, gdy wymaga
                    tego obowiązujące prawo.
                </li>
            </ol>
        ),
    },
    {
        id: 'okres-przechowywania',
        no: 5,
        title: 'Okres przechowywania',
        body: (
            <p>
                Dane przechowujemy przez czas posiadania Konta oraz przez okresy
                wymagane przepisami (np. rozliczeniowymi) lub do czasu
                przedawnienia ewentualnych roszczeń. Po tym czasie dane są
                usuwane albo anonimizowane.
            </p>
        ),
    },
    {
        id: 'twoje-prawa',
        no: 6,
        title: 'Twoje prawa',
        body: (
            <>
                <p>
                    W związku z przetwarzaniem danych przysługuje Ci prawo do:
                </p>
                <ul>
                    <li>dostępu do danych i otrzymania ich kopii;</li>
                    <li>sprostowania oraz usunięcia danych;</li>
                    <li>ograniczenia przetwarzania i przenoszenia danych;</li>
                    <li>
                        sprzeciwu wobec przetwarzania opartego na uzasadnionym
                        interesie;
                    </li>
                    <li>cofnięcia zgody w dowolnym momencie;</li>
                    <li>
                        wniesienia skargi do Prezesa Urzędu Ochrony Danych
                        Osobowych.
                    </li>
                </ul>
                <p>
                    Aby skorzystać z tych praw, napisz na{' '}
                    <a href={`mailto:${BRAND_EMAIL}`}>{BRAND_EMAIL}</a>. Konto
                    możesz też usunąć samodzielnie, bez udziału obsługi:
                    opisujemy to na stronie{' '}
                    <Link href="/usuniecie-konta">Usunięcie konta</Link>.
                </p>
            </>
        ),
    },
    {
        id: 'cookies',
        no: 7,
        title: 'Pliki cookies i pamięć przeglądarki',
        body: (
            <ul>
                <li>
                    <strong>Niezbędne</strong> - utrzymanie sesji i bezpieczne
                    logowanie. Bez nich Platforma nie działa poprawnie.
                </li>
                <li>
                    <strong>Preferencje</strong> - zapamiętanie ustawień, np.
                    jasnego lub ciemnego motywu interfejsu.
                </li>
                <li>
                    Ustawienia plików cookies możesz zmienić w swojej
                    przeglądarce; ograniczenie niektórych z nich może wpłynąć na
                    działanie Platformy.
                </li>
            </ul>
        ),
    },
    {
        id: 'bezpieczenstwo',
        no: 8,
        title: 'Bezpieczeństwo danych',
        body: (
            <p>
                Stosujemy środki techniczne i organizacyjne odpowiednie do
                ryzyka, w tym szyfrowanie transmisji, kontrolę dostępu oraz
                zasadę minimalizacji danych. Hasła przechowujemy wyłącznie w
                postaci zaszyfrowanej.
            </p>
        ),
    },
    {
        id: 'przekazywanie',
        no: 9,
        title: 'Przekazywanie poza EOG',
        body: (
            <p>
                Co do zasady dane przetwarzamy w Europejskim Obszarze
                Gospodarczym. Jeśli dostawca usług przetwarza dane poza EOG,
                zapewniamy odpowiednie zabezpieczenia wymagane przez RODO, np.
                standardowe klauzule umowne.
            </p>
        ),
    },
    {
        id: 'zmiany-polityki',
        no: 10,
        title: 'Zmiany polityki',
        body: (
            <p>
                Politykę możemy aktualizować, gdy zmienią się przepisy lub
                zakres Usług. O istotnych zmianach poinformujemy w Platformie
                lub wiadomością e-mail. Zasady korzystania z Platformy opisuje{' '}
                <Link href="/regulamin">Regulamin</Link>.
            </p>
        ),
    },
];
