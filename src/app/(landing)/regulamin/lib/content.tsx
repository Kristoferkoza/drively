import Link from 'next/link';

import { BRAND_EMAIL, BRAND_NAME } from '@/lib/brand';

import type {
    LegalDocumentMeta,
    LegalSectionData,
} from '../../components/legal/legal-types';

export const regulaminMeta: LegalDocumentMeta = {
    eyebrow: 'Dokument prawny',
    title: 'Regulamin',
    lede: `Zasady korzystania z platformy ${BRAND_NAME} — dla kursantów, instruktorów i szkół jazdy.`,
    version: '1.0',
    updatedAt: '2026-06-25',
};

export const regulaminSections: LegalSectionData[] = [
    {
        id: 'postanowienia-ogolne',
        no: 1,
        title: 'Postanowienia ogólne',
        body: (
            <>
                <ol>
                    <li>
                        Regulamin określa zasady korzystania z platformy{' '}
                        {BRAND_NAME} (dalej „Platforma”) dostępnej online oraz
                        zakres usług świadczonych drogą elektroniczną.
                    </li>
                    <li>
                        Operatorem Platformy jest{' '}
                        <strong>
                            [ pełna nazwa podmiotu, adres siedziby, NIP ]
                        </strong>{' '}
                        (dalej „Operator”). Dane rejestrowe Operatora zostaną
                        uzupełnione przed publikacją produkcyjną.
                    </li>
                    <li>
                        Kontakt z Operatorem jest możliwy pod adresem{' '}
                        <a href={`mailto:${BRAND_EMAIL}`}>{BRAND_EMAIL}</a>.
                    </li>
                    <li>
                        Rozpoczęcie korzystania z Platformy oznacza akceptację
                        Regulaminu. Z Platformy mogą korzystać wyłącznie osoby,
                        które zaakceptowały jego treść.
                    </li>
                </ol>
            </>
        ),
    },
    {
        id: 'definicje',
        no: 2,
        title: 'Definicje',
        body: (
            <ul>
                <li>
                    <strong>Użytkownik</strong> — osoba korzystająca z
                    Platformy, w tym Kursant oraz przedstawiciel Szkoły.
                </li>
                <li>
                    <strong>Kursant</strong> — Użytkownik przygotowujący się do
                    egzaminu na prawo jazdy, korzystający z nauki teorii oraz
                    wyszukiwarki kursów.
                </li>
                <li>
                    <strong>Szkoła</strong> — ośrodek szkolenia kierowców (OSK)
                    prezentujący swoją ofertę i zarządzający kursami w panelu
                    pracy.
                </li>
                <li>
                    <strong>Instruktor</strong> — osoba prowadząca szkolenie w
                    imieniu Szkoły, korzystająca z grafiku i kalendarza jazd.
                </li>
                <li>
                    <strong>Konto</strong> — zbiór danych i ustawień Użytkownika
                    powiązanych z jego adresem e-mail.
                </li>
                <li>
                    <strong>Usługa</strong> — funkcje udostępniane przez
                    Platformę, w tym nauka teorii, wyszukiwarka, zapisy i
                    zarządzanie kursami.
                </li>
            </ul>
        ),
    },
    {
        id: 'zakres-uslug',
        no: 3,
        title: 'Rodzaje i zakres usług',
        body: (
            <>
                <ol>
                    <li>
                        Platforma łączy Kursantów ze Szkołami oraz udostępnia
                        narzędzia do nauki teorii, wyszukiwania kursów,
                        zarządzania zapisami, grafikiem jazd i rozliczeniami.
                    </li>
                    <li>
                        <strong>
                            {BRAND_NAME} nie jest ośrodkiem szkolenia kierowców
                        </strong>{' '}
                        i nie prowadzi szkoleń ani egzaminów. Szkolenie
                        praktyczne i teoretyczne realizuje wybrana przez
                        Kursanta Szkoła na podstawie odrębnej umowy.
                    </li>
                    <li>
                        Materiały do nauki teorii mają charakter pomocniczy i
                        nie zastępują szkolenia prowadzonego przez Szkołę ani
                        nie gwarantują zdania egzaminu państwowego.
                    </li>
                </ol>
            </>
        ),
    },
    {
        id: 'konto',
        no: 4,
        title: 'Konto użytkownika',
        body: (
            <ol>
                <li>
                    Korzystanie z części Usług wymaga założenia Konta i podania
                    prawdziwych danych, w tym aktywnego adresu e-mail.
                </li>
                <li>
                    Użytkownik odpowiada za poufność danych logowania i za
                    działania wykonane na jego Koncie. O podejrzeniu dostępu
                    osób trzecich należy niezwłocznie powiadomić Operatora.
                </li>
                <li>
                    Konto zakładają osoby, które ukończyły 16 lat. Jeśli
                    przepisy wymagają zgody opiekuna, Użytkownik oświadcza, że
                    ją posiada.
                </li>
                <li>
                    Użytkownik może w każdej chwili usunąć Konto w ustawieniach
                    profilu lub kontaktując się z Operatorem.
                </li>
            </ol>
        ),
    },
    {
        id: 'zapisy-i-platnosci',
        no: 5,
        title: 'Zapisy na kurs i płatności',
        body: (
            <ol>
                <li>
                    Zapis na kurs odbywa się przez Platformę, ale umowa o
                    szkolenie zawierana jest pomiędzy Kursantem a Szkołą. To
                    Szkoła ustala zakres, terminy i warunki szkolenia.
                </li>
                <li>
                    Ceny kursów i usług dodatkowych ustala Szkoła i są one
                    prezentowane przed potwierdzeniem zapisu wraz z informacją o
                    tym, co obejmują.
                </li>
                <li>
                    Płatności online obsługuje zewnętrzny dostawca usług
                    płatniczych. {BRAND_NAME} nie przechowuje danych kart
                    płatniczych.
                </li>
                <li>
                    Potwierdzenie zapisu oraz dokument rozliczeniowy Kursant
                    otrzymuje drogą elektroniczną.
                </li>
            </ol>
        ),
    },
    {
        id: 'prawa-i-obowiazki',
        no: 6,
        title: 'Prawa i obowiązki Użytkownika',
        body: (
            <>
                <p>Użytkownik zobowiązuje się do:</p>
                <ul>
                    <li>
                        korzystania z Platformy zgodnie z prawem, Regulaminem i
                        dobrymi obyczajami;
                    </li>
                    <li>
                        niepodejmowania działań zakłócających działanie
                        Platformy ani prób nieuprawnionego dostępu do danych;
                    </li>
                    <li>
                        publikowania w Strefie kierowcy wyłącznie treści, do
                        których ma prawa i które nie naruszają praw osób
                        trzecich.
                    </li>
                </ul>
                <p>
                    Treści zgłaszane przez Użytkowników w Strefie kierowcy mogą
                    podlegać moderacji przed publikacją.
                </p>
            </>
        ),
    },
    {
        id: 'szkoly-i-instruktorzy',
        no: 7,
        title: 'Szkoły i instruktorzy',
        body: (
            <ol>
                <li>
                    Szkoła odpowiada za prawdziwość prezentowanej oferty, za
                    realizację szkolenia oraz za działania swoich Instruktorów.
                </li>
                <li>
                    {BRAND_NAME} udostępnia Szkole narzędzia organizacyjne
                    (kalendarz, kursanci, rozliczenia), ale nie jest stroną
                    umowy o szkolenie ani nie ponosi odpowiedzialności za jej
                    wykonanie.
                </li>
                <li>
                    Szkoła przetwarza dane Kursantów wyłącznie w celu realizacji
                    szkolenia, zgodnie z obowiązującymi przepisami.
                </li>
            </ol>
        ),
    },
    {
        id: 'reklamacje-i-odstapienie',
        no: 8,
        title: 'Reklamacje i odstąpienie od umowy',
        body: (
            <ol>
                <li>
                    Reklamacje dotyczące działania Platformy można zgłaszać na
                    adres <a href={`mailto:${BRAND_EMAIL}`}>{BRAND_EMAIL}</a>.
                    Operator rozpatruje reklamację w terminie 14 dni.
                </li>
                <li>
                    Reklamacje dotyczące samego szkolenia rozpatruje Szkoła jako
                    strona umowy o szkolenie.
                </li>
                <li>
                    Konsumentowi przysługuje prawo odstąpienia od umowy zawartej
                    na odległość w terminie 14 dni, z zastrzeżeniem usług
                    cyfrowych, których wykonywanie rozpoczęto za wyraźną zgodą
                    Użytkownika przed upływem tego terminu.
                </li>
            </ol>
        ),
    },
    {
        id: 'odpowiedzialnosc',
        no: 9,
        title: 'Odpowiedzialność',
        body: (
            <ol>
                <li>
                    Operator dokłada starań, aby Platforma działała poprawnie i
                    była dostępna, jednak nie gwarantuje nieprzerwanej
                    dostępności i może prowadzić niezbędne prace serwisowe.
                </li>
                <li>
                    Operator nie odpowiada za skutki podania nieprawdziwych
                    danych przez Użytkownika ani za wynik egzaminu państwowego.
                </li>
                <li>
                    Materiały edukacyjne mają charakter pomocniczy; decyzje
                    dotyczące przygotowania do egzaminu Użytkownik podejmuje we
                    własnym zakresie i w porozumieniu ze Szkołą.
                </li>
            </ol>
        ),
    },
    {
        id: 'dane-osobowe',
        no: 10,
        title: 'Dane osobowe',
        body: (
            <p>
                Zasady przetwarzania danych osobowych Użytkowników opisuje{' '}
                <Link href="/polityka-prywatnosci">Polityka prywatności</Link>,
                stanowiąca integralne uzupełnienie Regulaminu.
            </p>
        ),
    },
    {
        id: 'postanowienia-koncowe',
        no: 11,
        title: 'Postanowienia końcowe',
        body: (
            <ol>
                <li>
                    Operator może zmienić Regulamin z ważnych przyczyn (np.
                    zmiana przepisów lub zakresu Usług), informując o tym
                    Użytkowników z odpowiednim wyprzedzeniem.
                </li>
                <li>
                    W sprawach nieuregulowanych stosuje się prawo polskie. Spory
                    z konsumentami rozstrzygane są przez właściwe sądy
                    powszechne, z poszanowaniem przepisów o ochronie
                    konsumentów.
                </li>
                <li>Regulamin obowiązuje od dnia jego publikacji.</li>
            </ol>
        ),
    },
];
