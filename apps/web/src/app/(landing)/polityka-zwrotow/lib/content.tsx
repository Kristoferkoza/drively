import Link from 'next/link';

import { BRAND_EMAIL, BRAND_NAME } from '@/lib/brand';
import { legalRoutes } from '@/lib/routes';

import type {
    LegalDocumentMeta,
    LegalSectionData,
} from '../../components/legal/legal-types';

export const refundsMeta: LegalDocumentMeta = {
    eyebrow: 'Dokument prawny',
    title: 'Polityka zwrotów i rezygnacji',
    lede: `Kto zwraca pieniądze za kurs, kiedy możesz odstąpić od umowy i co się dzieje, gdy kurs już się zaczął.`,
    version: '1.2',
    updatedAt: '2026-10-13',
};

export const refundsSections: LegalSectionData[] = [
    {
        id: 'zakres',
        no: 1,
        title: 'Czego dotyczy ten dokument',
        body: (
            <>
                <ol>
                    <li>
                        Ten dokument opisuje <strong>pieniądze</strong>: kiedy
                        możesz zrezygnować z kursu i kto oraz na jakich zasadach
                        zwraca Ci za niego pieniądze.
                    </li>
                    <li>
                        Zasady samego szkolenia, w tym odwoływanie i
                        przekładanie pojedynczych jazd, opisują{' '}
                        <Link href={legalRoutes.courseTerms.format()}>
                            warunki uczestnictwa w kursie
                        </Link>
                        . Odwołana jazda a rezygnacja z kursu to dwie różne
                        sprawy i mają różne skutki.
                    </li>
                    <li>
                        Kurs kupujesz i opłacasz bezpośrednio w Szkole, z którą
                        zawierasz umowę o szkolenie. {BRAND_NAME} nie pobiera
                        płatności za kurs ani w nich nie pośredniczy, więc{' '}
                        <strong>zwrot zawsze realizuje Szkoła</strong>.
                    </li>
                    <li>
                        Korzystanie z samej Platformy jest bezpłatne do końca
                        2027 roku, więc z tego tytułu nie ma czego zwracać.
                        Potem panel pracy Szkoły staje się odpłatny, z
                        trzymiesięcznym wyprzedzeniem.
                    </li>
                </ol>
            </>
        ),
    },
    {
        id: 'odstapienie',
        no: 2,
        title: 'Prawo odstąpienia w 14 dni',
        body: (
            <>
                <ol>
                    <li>
                        Jeżeli jesteś <strong>konsumentem</strong>, a umowę ze
                        Szkołą zawarto na odległość albo poza jej lokalem, masz
                        prawo odstąpić od niej w terminie{' '}
                        <strong>14 dni</strong>, bez podawania przyczyny i bez
                        ponoszenia kosztów innych niż opisane w § 3 (art. 27
                        ustawy z dnia 30 maja 2014 r. o prawach konsumenta).
                    </li>
                    <li>Termin liczy się od dnia zawarcia umowy ze Szkołą.</li>
                    <li>
                        Do zachowania terminu wystarczy wysłanie oświadczenia
                        przed jego upływem.
                    </li>
                    <li>
                        Umowa zawarta w lokalu Szkoły nie daje ustawowego prawa
                        odstąpienia. Rezygnację rozlicza się wtedy według § 6.
                    </li>
                </ol>
            </>
        ),
    },
    {
        id: 'rozpoczete-szkolenie',
        no: 3,
        title: 'Kurs rozpoczęty na Twoje wyraźne żądanie',
        body: (
            <>
                <ol>
                    <li>
                        Szkolenie zwykle zaczyna się przed upływem 14 dni.
                        Dlatego Szkoła może poprosić o{' '}
                        <strong>wyraźne żądanie</strong> rozpoczęcia świadczenia
                        przed upływem terminu odstąpienia.
                    </li>
                    <li>
                        Jeżeli odstąpisz od umowy po rozpoczęciu szkolenia na
                        takie żądanie,{' '}
                        <strong>
                            płacisz Szkole za to, co zostało już wykonane
                        </strong>
                        , proporcjonalnie do zakresu zrealizowanego do chwili
                        odstąpienia (art. 35 ustawy o prawach konsumenta).
                        Resztę zwraca Szkoła.
                    </li>
                    <li>
                        Prawo odstąpienia <strong>wygasa</strong>, gdy usługa
                        została wykonana w całości za Twoją wyraźną zgodą i po
                        poinformowaniu Cię, że utracisz to prawo (art. 38 pkt 1
                        ustawy o prawach konsumenta). Przy kursie prawa jazdy
                        oznacza to zakończone szkolenie, a nie pierwszą jazdę.
                    </li>
                </ol>
            </>
        ),
    },
    {
        id: 'jak-odstapic',
        no: 4,
        title: 'Jak zgłosić odstąpienie lub rezygnację',
        body: (
            <>
                <ol>
                    <li>
                        Oświadczenie o odstąpieniu albo rezygnację składasz{' '}
                        <strong>Szkole</strong>, z którą masz umowę, na przykład
                        pisemnie albo e-mailem na jej adres. Nie musisz używać
                        żadnego wzoru ani formularza.
                    </li>
                    <li>
                        <strong>
                            W Platformie nie ma przycisku „zwróć pieniądze"
                        </strong>{' '}
                        i mówimy to wprost, żebyś go nie szukał. {BRAND_NAME}{' '}
                        nie przyjmuje pieniędzy za kurs, więc nie może ich też
                        zwrócić.
                    </li>
                    <li>Wyliczenie kwoty zwrotu przekazuje Ci Szkoła.</li>
                </ol>
            </>
        ),
    },
    {
        id: 'zwrot',
        no: 5,
        title: 'Termin i forma zwrotu',
        body: (
            <>
                <ol>
                    <li>
                        Szkoła zwraca środki{' '}
                        <strong>tą samą metodą płatności</strong>, którą
                        zapłaciłeś, chyba że zgodzisz się na inną. Zwrot nie
                        wiąże się z żadną opłatą po Twojej stronie.
                    </li>
                    <li>
                        Zwrot po odstąpieniu następuje{' '}
                        <strong>
                            niezwłocznie, nie później niż w terminie 14 dni
                        </strong>{' '}
                        od dnia, w którym Szkoła otrzymała Twoje oświadczenie.
                    </li>
                    <li>
                        Zwrot może być <strong>pełny albo częściowy</strong>,
                        zależnie od tego, ile ze szkolenia zostało już
                        zrealizowane (§ 3).
                    </li>
                </ol>
            </>
        ),
    },
    {
        id: 'po-terminie',
        no: 6,
        title: 'Rezygnacja na zasadach umowy ze Szkołą',
        body: (
            <>
                <ol>
                    <li>
                        Po upływie terminu odstąpienia, a przy umowie zawartej w
                        lokalu Szkoły od początku, rezygnacja z kursu podlega
                        umowie ze Szkołą, a nie temu dokumentowi. Zasady
                        rozliczenia niewykorzystanych godzin ustala Szkoła.
                    </li>
                    <li>
                        {BRAND_NAME} nie uczestniczy w tym rozliczeniu i nie
                        rozstrzyga o jego warunkach.
                    </li>
                    <li>
                        Odwołanie pojedynczej jazdy nie jest rezygnacją z kursu.
                        Kiedy godziny przepadają, opisują{' '}
                        <Link href={legalRoutes.courseTerms.format()}>
                            warunki uczestnictwa w kursie
                        </Link>
                        .
                    </li>
                </ol>
            </>
        ),
    },
    {
        id: 'reklamacje',
        no: 7,
        title: 'Reklamacje',
        body: (
            <>
                <ol>
                    <li>
                        Reklamacje dotyczące płatności za kurs i rozliczenia
                        zwrotu rozpatruje Szkoła jako strona umowy.
                    </li>
                    <li>
                        Reklamacje dotyczące działania Platformy zgłaszasz na{' '}
                        <a href={`mailto:${BRAND_EMAIL}`}>{BRAND_EMAIL}</a>.
                        Rozpatrujemy je w terminie 14 dni.
                    </li>
                    <li>
                        Skorzystanie z reklamacji nie ogranicza Twoich uprawnień
                        wynikających z przepisów, w tym prawa do dochodzenia
                        roszczeń przed sądem.
                    </li>
                </ol>
            </>
        ),
    },
];
