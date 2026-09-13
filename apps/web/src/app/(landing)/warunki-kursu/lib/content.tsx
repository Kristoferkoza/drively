import Link from 'next/link';

import { BRAND_EMAIL, BRAND_NAME } from '@/lib/brand';
import { legalRoutes } from '@/lib/routes';

import type {
    LegalDocumentMeta,
    LegalSectionData,
} from '../../components/legal/legal-types';

export const courseTermsMeta: LegalDocumentMeta = {
    eyebrow: 'Dokument prawny',
    title: 'Warunki uczestnictwa w kursie',
    lede: `Co kupujesz, zapisując się na kurs przez ${BRAND_NAME}, i na czym stoi Twoja umowa ze szkołą jazdy.`,
    version: '1.0',
    updatedAt: '2026-08-04',
};

export const courseTermsSections: LegalSectionData[] = [
    {
        id: 'zakres',
        no: 1,
        title: 'Czego dotyczy ten dokument',
        body: (
            <>
                <ol>
                    <li>
                        <Link href={legalRoutes.terms.format()}>Regulamin</Link>{' '}
                        opisuje zasady korzystania z samej Platformy. Ten
                        dokument opisuje coś innego:{' '}
                        <strong>kurs prawa jazdy</strong>, na który zapisujesz
                        się przez Platformę.
                    </li>
                    <li>
                        Umowa o szkolenie zawierana jest{' '}
                        <strong>pomiędzy Kursantem a Szkołą</strong>.{' '}
                        {BRAND_NAME} nie jest jej stroną i nie prowadzi
                        szkolenia. Platforma pośredniczy w zapisie, płatności i
                        organizacji zajęć.
                    </li>
                    <li>
                        Szkolenie kandydatów na kierowców prowadzone jest na
                        zasadach określonych w ustawie o kierujących pojazdami
                        oraz w rozporządzeniu w sprawie szkolenia osób
                        ubiegających się o uprawnienia do kierowania pojazdami
                        (Dz.U. 2018 poz. 1885). Te warunki niczego z tych
                        przepisów nie zmieniają i nie mogą ich ograniczać.
                    </li>
                    <li>
                        Szkoła może mieć własne warunki uczestnictwa,
                        doprecyzowujące ten dokument (na przykład liczbę godzin
                        ponad minimum, zasady dojazdu pod adres lub pakiety
                        dodatkowe). W razie rozbieżności obowiązuje to, co
                        korzystniejsze dla Kursanta będącego konsumentem.
                    </li>
                </ol>
            </>
        ),
    },
    {
        id: 'kto-moze-uczestniczyc',
        no: 2,
        title: 'Kto może wziąć udział w kursie',
        body: (
            <>
                <p>
                    Warunki są ustawowe, a nie ustalane przez Szkołę ani przez{' '}
                    {BRAND_NAME}. Przed rozpoczęciem szkolenia Kursant:
                </p>
                <ul>
                    <li>
                        osiągnął wymagany wiek dla danej kategorii albo osiągnie
                        go najpóźniej w dniu egzaminu państwowego; szkolenie
                        można rozpocząć nie wcześniej niż 3 miesiące przed
                        osiągnięciem tego wieku, a za zgodą rodzica lub opiekuna
                        nie wcześniej niż 6 miesięcy przed;
                    </li>
                    <li>
                        posiada <strong>orzeczenie lekarskie</strong> o braku
                        przeciwwskazań zdrowotnych do kierowania pojazdem;
                    </li>
                    <li>
                        posiada{' '}
                        <strong>Profil Kandydata na Kierowcę (PKK)</strong>{' '}
                        wygenerowany przez właściwy wydział komunikacji;
                    </li>
                    <li>
                        jeżeli nie ukończył 18 lat, przedstawia{' '}
                        <strong>pisemną zgodę rodzica lub opiekuna</strong>.
                    </li>
                </ul>
                <p>
                    Brak któregokolwiek z tych dokumentów nie pozwala Szkole
                    rozpocząć szkolenia. Zapis i płatność przez Platformę tego
                    nie zastępują.
                </p>
            </>
        ),
    },
    {
        id: 'zakres-kursu',
        no: 3,
        title: 'Co obejmuje kurs',
        body: (
            <>
                <ol>
                    <li>
                        Zakres kursu, liczbę godzin, cenę i to, co się w niej
                        mieści, określa <strong>oferta Szkoły</strong>
                        prezentowana przed potwierdzeniem zapisu. Ta oferta jest
                        wiążąca w kształcie, w jakim została pokazana w momencie
                        zakupu.
                    </li>
                    <li>
                        Kurs obejmuje część teoretyczną i część praktyczną w
                        wymiarze nie niższym niż minimum przewidziane przepisami
                        dla danej kategorii, oraz egzamin wewnętrzny z obu
                        części.
                    </li>
                    <li>
                        Godzina zajęć praktycznych trwa 60 minut. Godzina zajęć
                        teoretycznych trwa 45 minut.
                    </li>
                    <li>
                        Cena kursu <strong>nie obejmuje</strong> opłaty za
                        egzamin państwowy, opłaty za wydanie prawa jazdy ani
                        badania lekarskiego, chyba że oferta Szkoły wyraźnie
                        stanowi inaczej.
                    </li>
                    <li>
                        Godziny wykupione ponad minimum, jazdy dodatkowe i
                        pakiety rozliczane są zgodnie z cennikiem Szkoły
                        obowiązującym w dniu zakupu.
                    </li>
                </ol>
            </>
        ),
    },
    {
        id: 'rozpoczecie',
        no: 4,
        title: 'Rozpoczęcie kursu i dokumentacja',
        body: (
            <ol>
                <li>
                    Szkolenie rozpoczyna się z chwilą wpisania Kursanta do
                    książki ewidencji osób szkolonych, prowadzonej przez Szkołę.
                    Kursant otrzymuje wtedy numer ewidencyjny w danym roku.
                </li>
                <li>
                    Szkoła prowadzi{' '}
                    <strong>kartę przeprowadzonych zajęć</strong> dla każdego
                    Kursanta. Jest to dokument wymagany przepisami, a nie
                    wewnętrzna notatka: każda przeprowadzona jazda musi w nim
                    znaleźć odzwierciedlenie.
                </li>
                <li>
                    Kursant ma prawo wglądu we własną dokumentację szkolenia i
                    widzi jej stan w swoim panelu na Platformie.
                </li>
                <li>
                    Podpisanie karty zajęć przez Kursanta potwierdza, że dana
                    jazda się odbyła w podanym wymiarze. Po zamknięciu karta nie
                    podlega swobodnej edycji, a poprawka wymaga udokumentowanego
                    wniosku o korektę.
                </li>
            </ol>
        ),
    },
    {
        id: 'umawianie-i-odwolywanie',
        no: 5,
        title: 'Umawianie, przekładanie i odwoływanie jazd',
        body: (
            <>
                <ol>
                    <li>
                        Terminy jazd umawiane są przez Platformę, w ramach
                        dostępności instruktora udostępnionej przez Szkołę.
                    </li>
                    <li>
                        Każda Szkoła ustala własne{' '}
                        <strong>okno na zmianę terminu</strong>, liczone w
                        godzinach przed startem jazdy. Aktualna wartość dla
                        Twojej Szkoły jest widoczna przy każdej zaplanowanej
                        jeździe.
                    </li>
                    <li>
                        <strong>Przełożenie</strong> jazdy na inny termin jest
                        możliwe wyłącznie <em>przed</em> wejściem w to okno.
                        Później zmiana terminu wymaga kontaktu ze Szkołą.
                    </li>
                    <li>
                        <strong>Odwołanie</strong> jazdy jest możliwe do momentu
                        jej rozpoczęcia. Odwołanie w oknie oznacza jednak, że{' '}
                        <strong>wykupione godziny praktyki przepadają</strong>,
                        tak samo jak przy niestawieniu się na jazdę. Platforma
                        ostrzega o tym skutku przed potwierdzeniem odwołania.
                    </li>
                    <li>
                        Po rozpoczęciu jazdy o jej rozliczeniu decyduje Szkoła.
                    </li>
                    <li>
                        Jeżeli jazda nie odbywa się z przyczyn leżących po
                        stronie Szkoły lub instruktora, godziny{' '}
                        <strong>nie przepadają</strong> i termin jest ustalany
                        ponownie bez dodatkowej opłaty.
                    </li>
                </ol>
            </>
        ),
    },
    {
        id: 'nieobecnosci-i-przerwy',
        no: 6,
        title: 'Nieobecności i przerwy w kursie',
        body: (
            <ol>
                <li>
                    Niestawienie się na umówioną jazdę bez jej wcześniejszego
                    odwołania traktowane jest jak odwołanie w oknie: godziny
                    przepadają.
                </li>
                <li>
                    Kursant zgłaszający się na jazdę w stanie uniemożliwiającym
                    bezpieczne kierowanie pojazdem, w szczególności po spożyciu
                    alkoholu lub środka odurzającego, nie zostanie dopuszczony
                    do zajęć, a godziny przepadają. Instruktor ma obowiązek
                    odmówić przeprowadzenia takiej jazdy.
                </li>
                <li>
                    Przerwa w kursie nie unieważnia dotychczas zrealizowanych
                    godzin. Szkoła może natomiast wskazać, że po dłuższej
                    przerwie konieczne jest powtórzenie części materiału.
                </li>
                <li>
                    Zmiana instruktora w trakcie kursu jest dopuszczalna, w
                    szczególności przy nieobecności instruktora. Dotychczasowy
                    dorobek Kursanta zostaje zachowany.
                </li>
            </ol>
        ),
    },
    {
        id: 'egzamin-wewnetrzny',
        no: 7,
        title: 'Egzamin wewnętrzny',
        body: (
            <ol>
                <li>
                    Kurs kończy się egzaminem wewnętrznym z części teoretycznej
                    i praktycznej, przeprowadzanym przez Szkołę. Jest on
                    wymagany przepisami i nie da się go pominąć.
                </li>
                <li>
                    Do egzaminu wewnętrznego przystępuje Kursant, który
                    zrealizował pełny wymagany wymiar zajęć.
                </li>
                <li>
                    Wynik negatywny nie kończy kursu. Zasady i koszt powtórzenia
                    egzaminu wewnętrznego określa oferta Szkoły.
                </li>
            </ol>
        ),
    },
    {
        id: 'zakonczenie',
        no: 8,
        title: 'Zakończenie kursu',
        body: (
            <ol>
                <li>
                    Po zdaniu egzaminu wewnętrznego Szkoła wydaje{' '}
                    <strong>zaświadczenie o ukończeniu szkolenia</strong> i
                    aktualizuje Profil Kandydata na Kierowcę, co otwiera drogę
                    do egzaminu państwowego.
                </li>
                <li>
                    Szkoła może odmówić wydania zaświadczenia, jeżeli Kursant
                    nie zrealizował wymaganego wymiaru zajęć albo nie zdał
                    egzaminu wewnętrznego. Odmowa jest uzasadniana na piśmie i
                    widoczna dla Kursanta w panelu.
                </li>
                <li>
                    Egzamin państwowy przeprowadza wojewódzki ośrodek ruchu
                    drogowego. Ani Szkoła, ani {BRAND_NAME} nie mają wpływu na
                    jego termin ani wynik.
                </li>
            </ol>
        ),
    },
    {
        id: 'platnosci',
        no: 9,
        title: 'Płatności',
        body: (
            <ol>
                <li>
                    Cena kursu i harmonogram płatności prezentowane są przed
                    potwierdzeniem zapisu. Zapłata może obejmować całość kwoty
                    albo zaliczkę i dalsze raty, zgodnie z ofertą Szkoły.
                </li>
                <li>
                    Płatności online obsługuje zewnętrzny dostawca usług
                    płatniczych. {BRAND_NAME} nie przechowuje danych kart
                    płatniczych.
                </li>
                <li>
                    Nieopłacona w terminie rata może skutkować wstrzymaniem
                    umawiania kolejnych jazd do czasu uregulowania należności.
                    Nie unieważnia to godzin już zrealizowanych.
                </li>
                <li>
                    Dokument rozliczeniowy Kursant otrzymuje drogą
                    elektroniczną.
                </li>
            </ol>
        ),
    },
    {
        id: 'rezygnacja-i-reklamacje',
        no: 10,
        title: 'Rezygnacja, odstąpienie i reklamacje',
        body: (
            <ol>
                <li>
                    Kursantowi będącemu konsumentem przysługuje prawo{' '}
                    <strong>odstąpienia od umowy w terminie 14 dni</strong> od
                    jej zawarcia, bez podawania przyczyny.
                </li>
                <li>
                    Jeżeli Kursant wyraźnie zażądał rozpoczęcia szkolenia przed
                    upływem tego terminu i szkolenie faktycznie się rozpoczęło,
                    przy odstąpieniu zapłaci za świadczenia spełnione do chwili
                    odstąpienia. Sama zgoda na rozpoczęcie nie pozbawia prawa
                    odstąpienia.
                </li>
                <li>
                    Rezygnacja z kursu po tym terminie rozliczana jest według
                    zrealizowanych godzin i zasad określonych w ofercie Szkoły.
                </li>
                <li>
                    Reklamacje dotyczące przebiegu szkolenia rozpatruje Szkoła
                    jako strona umowy. Reklamacje dotyczące działania Platformy
                    i płatności zgłaszane są na adres{' '}
                    <a href={`mailto:${BRAND_EMAIL}`}>{BRAND_EMAIL}</a>.
                </li>
            </ol>
        ),
    },
    {
        id: 'dane-osobowe',
        no: 11,
        title: 'Dane osobowe i dokumentacja',
        body: (
            <ol>
                <li>
                    Szkoła przetwarza dane Kursanta w celu realizacji szkolenia
                    i wykonania obowiązków wynikających z przepisów, w tym
                    prowadzenia dokumentacji szkolenia.
                </li>
                <li>
                    Dokumentacja szkolenia podlega przepisowym okresom
                    przechowywania, niezależnym od tego, czy Kursant nadal
                    korzysta z Platformy. Usunięcie konta nie usuwa dokumentów,
                    które Szkoła ma obowiązek przechowywać.
                </li>
                <li>
                    Szczegóły przetwarzania danych opisuje{' '}
                    <Link href={legalRoutes.privacy.format()}>
                        polityka prywatności
                    </Link>
                    .
                </li>
            </ol>
        ),
    },
];
