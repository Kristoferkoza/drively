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
    lede: `Kiedy możesz odstąpić od umowy, ile wtedy odzyskujesz i co się dzieje, gdy kurs już się zaczął.`,
    version: '1.0',
    updatedAt: '2026-08-06',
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
                        możesz zrezygnować z zakupu dokonanego przez Platformę i
                        na jakich zasadach otrzymujesz zwrot.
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
                        Umowa o szkolenie zawierana jest pomiędzy Kursantem a
                        Szkołą. {BRAND_NAME} pośredniczy w płatności, więc zwrot
                        środków zapłaconych przez Platformę realizowany jest tą
                        samą drogą, którą przyszła wpłata.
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
                        Jeżeli jesteś <strong>konsumentem</strong>, masz prawo
                        odstąpić od umowy zawartej na odległość w terminie{' '}
                        <strong>14 dni</strong>, bez podawania przyczyny i bez
                        ponoszenia kosztów innych niż opisane w § 3 (art. 27
                        ustawy z dnia 30 maja 2014 r. o prawach konsumenta).
                    </li>
                    <li>
                        Termin liczy się od dnia zawarcia umowy, czyli od
                        potwierdzenia zapisu na kurs.
                    </li>
                    <li>
                        Do zachowania terminu wystarczy wysłanie oświadczenia
                        przed jego upływem.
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
                        Szkolenie zwykle zaczyna się przed upływem 14 dni, bo po
                        to się na nie zapisujesz. Dlatego przy zapisie prosimy o{' '}
                        <strong>wyraźne żądanie</strong> rozpoczęcia świadczenia
                        przed upływem terminu odstąpienia.
                    </li>
                    <li>
                        Jeżeli odstąpisz od umowy po rozpoczęciu szkolenia na
                        takie żądanie,{' '}
                        <strong>płacisz za to, co zostało już wykonane</strong>,
                        proporcjonalnie do zakresu zrealizowanego do chwili
                        odstąpienia (art. 35 ustawy o prawach konsumenta).
                        Resztę zwracamy.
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
                        Napisz na{' '}
                        <a href={`mailto:${BRAND_EMAIL}`}>{BRAND_EMAIL}</a>,
                        podając, którego kursu dotyczy zgłoszenie. Nie musisz
                        używać żadnego wzoru ani formularza.
                    </li>
                    <li>
                        <strong>
                            W Platformie nie ma przycisku „zwróć pieniądze"
                        </strong>{' '}
                        i mówimy to wprost, żebyś go nie szukał. Zwrot
                        uruchamiamy po Twoim zgłoszeniu, ręcznie, bo dotyczy
                        pieniędzy i wymaga sprawdzenia, ile ze szkolenia zostało
                        zrealizowane.
                    </li>
                    <li>
                        Otrzymasz potwierdzenie przyjęcia zgłoszenia wraz z
                        wyliczeniem kwoty zwrotu.
                    </li>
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
                        Zwracamy środki{' '}
                        <strong>tą samą metodą płatności</strong>, którą
                        zapłaciłeś, chyba że zgodzisz się na inną. Zwrot nie
                        wiąże się z żadną opłatą po Twojej stronie.
                    </li>
                    <li>
                        Zwrot następuje{' '}
                        <strong>
                            niezwłocznie, nie później niż w terminie 14 dni
                        </strong>{' '}
                        od dnia otrzymania Twojego oświadczenia o odstąpieniu.
                    </li>
                    <li>
                        Zwrot może być <strong>pełny albo częściowy</strong>.
                        Przy zwrocie częściowym prowizja Platformy i opłaty
                        operatora płatności są pomniejszane proporcjonalnie do
                        zwracanej kwoty, więc nie zostajesz obciążony opłatami
                        od pieniędzy, które do Ciebie wróciły.
                    </li>
                    <li>
                        Po zwrocie pełnej kwoty tracisz dostęp do tego, co było
                        nim opłacone.
                    </li>
                </ol>
            </>
        ),
    },
    {
        id: 'po-terminie',
        no: 6,
        title: 'Rezygnacja po upływie 14 dni',
        body: (
            <>
                <ol>
                    <li>
                        Po upływie terminu odstąpienia rezygnacja z kursu
                        podlega umowie ze Szkołą, a nie temu dokumentowi. Zasady
                        rozliczenia niewykorzystanych godzin ustala Szkoła.
                    </li>
                    <li>
                        Platforma pośredniczy wtedy w rozliczeniu, ale nie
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
                        Jeżeli uważasz, że płatność została pobrana niesłusznie
                        albo zwrot rozliczono błędnie, zgłoś reklamację na{' '}
                        <a href={`mailto:${BRAND_EMAIL}`}>{BRAND_EMAIL}</a>.
                    </li>
                    <li>
                        Reklamacja rozpatrywana jest w terminie 14 dni. Jeżeli
                        jej skutkiem jest zwrot, realizujemy go na zasadach z §
                        5.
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
