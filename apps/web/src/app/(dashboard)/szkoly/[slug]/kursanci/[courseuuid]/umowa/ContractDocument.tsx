import { DateTime } from '@/components/time/DateTime';

import { formatTheoryAndFirstAidHours } from '@/lib/course-first-aid-hours';
import { formatMoney } from '@/lib/formatters/money';
import { formatNumber } from '@/lib/formatters/number';

import type { StudentContract } from './contract-schemas';

// Filled in by hand on paper, like the signatures under it.
const BlankLine = () => (
    <span className="inline-block w-36 border-b align-bottom">
        <span className="sr-only">do wpisania</span>
    </span>
);

export const ContractDocument = ({
    contract,
}: {
    contract: StudentContract;
}) => {
    // A schedule agreed before the backend capped it at the price can still exceed it.
    const overPrice = contract.scheduledAmount - contract.course.totalPrice;

    return (
        <article
            data-contract-root
            className="bg-card space-y-6 rounded-lg border p-6"
        >
            <header className="space-y-1 text-center">
                <h2 className="font-heading text-lg font-bold">
                    Umowa o szkolenie osoby ubiegającej się o uprawnienia do
                    kierowania pojazdami
                </h2>
                <p className="text-muted-foreground text-xs">
                    {contract.templateVersion}
                </p>
            </header>

            <section className="space-y-2">
                <h3 className="text-sm font-bold">§ 1. Strony umowy</h3>
                <p className="text-sm">
                    <strong>Ośrodek szkolenia:</strong> {contract.school.name},{' '}
                    {[contract.school.street, contract.school.city]
                        .filter(Boolean)
                        .join(', ') || 'adres nieuzupełniony'}
                    {contract.school.registryNumber
                        ? `, nr w rejestrze ${contract.school.registryNumber}`
                        : ''}
                    .
                </p>
                <p className="text-sm">
                    <strong>Osoba szkolona:</strong> {contract.student.fullName}
                    {contract.student.birthDate ? ', ur. ' : ''}
                    {contract.student.birthDate && (
                        <DateTime
                            date={contract.student.birthDate}
                            format="date"
                        />
                    )}
                    .
                </p>
            </section>

            <section className="space-y-2">
                <h3 className="text-sm font-bold">§ 2. Przedmiot umowy</h3>
                <p className="text-sm">
                    Szkolenie w zakresie prawa jazdy kategorii{' '}
                    <strong>{contract.course.category}</strong>
                    {contract.course.courseLabel
                        ? ` (${contract.course.courseLabel})`
                        : ''}
                    , obejmujące{' '}
                    {formatTheoryAndFirstAidHours(
                        contract.course.theoryRequired,
                        contract.course.firstAidRequired,
                    )}{' '}
                    oraz {formatNumber(contract.course.practiceRequired)} godzin
                    zajęć praktycznych
                    {contract.course.startedAt ? ', rozpoczęte ' : ''}
                    {contract.course.startedAt && (
                        <DateTime
                            date={contract.course.startedAt}
                            format="date"
                        />
                    )}
                    .
                </p>
            </section>

            <section className="space-y-2">
                <h3 className="text-sm font-bold">§ 3. Wynagrodzenie</h3>
                <p className="text-sm">
                    Cena szkolenia:{' '}
                    <strong>{formatMoney(contract.course.totalPrice)}</strong>.
                </p>
                {contract.installments.length > 0 ? (
                    <>
                        <table className="text-sm">
                            <caption className="sr-only">
                                Harmonogram płatności
                            </caption>
                            <thead>
                                <tr>
                                    <th scope="col">Płatność</th>
                                    <th scope="col">Kwota</th>
                                    <th scope="col">Termin</th>
                                </tr>
                            </thead>
                            <tbody>
                                {contract.installments.map(
                                    (installment, index) => (
                                        <tr
                                            key={`${installment.dueOn.toISOString()}-${index}`}
                                        >
                                            <td>
                                                {installment.note ||
                                                    `Rata ${index + 1}`}
                                            </td>
                                            <td>
                                                {formatMoney(
                                                    installment.amount,
                                                )}
                                            </td>
                                            <td>
                                                <DateTime
                                                    date={installment.dueOn}
                                                    format="date"
                                                />
                                            </td>
                                        </tr>
                                    ),
                                )}
                            </tbody>
                        </table>
                        <p className="text-sm">
                            Suma harmonogramu:{' '}
                            <strong>
                                {formatMoney(contract.scheduledAmount)}
                            </strong>
                            .
                            {contract.unscheduledAmount > 0 &&
                                ` Harmonogram nie pokrywa ${formatMoney(contract.unscheduledAmount)} ceny szkolenia; ta kwota pozostaje do uzgodnienia poza harmonogramem.`}
                            {overPrice > 0 &&
                                ` Harmonogram przekracza cenę szkolenia o ${formatMoney(overPrice)}.`}
                        </p>
                    </>
                ) : (
                    <p className="text-muted-foreground text-sm">
                        Strony nie ustaliły harmonogramu rat.
                    </p>
                )}
            </section>

            <section className="space-y-2">
                <h3 className="text-sm font-bold">§ 4. Obowiązki stron</h3>
                <p className="text-sm">
                    Ośrodek zapewnia zajęcia w wymiarze wskazanym w § 2,
                    prowadzone przez instruktora wpisanego do ewidencji, oraz
                    wydaje zaświadczenie o ukończeniu szkolenia po spełnieniu
                    przesłanek art. 27 ust. 4-5 ustawy o kierujących pojazdami.
                    Osoba szkolona uczestniczy w zajęciach i reguluje należność
                    zgodnie z § 3.
                </p>
            </section>

            <section className="space-y-2">
                <h3 className="text-sm font-bold">
                    § 5. Informacja o przetwarzaniu danych osobowych
                </h3>
                {/* A notice, not a consent: the school processes this data under a legal obligation and
                    the contract, and a consent would imply a right to erasure that does not exist. */}
                <ul className="list-disc space-y-1 pl-5 text-sm">
                    {contract.privacyNoticePoints.map((point) => (
                        <li key={point}>{point}</li>
                    ))}
                </ul>
                <p className="text-muted-foreground text-xs">
                    {contract.privacyNoticeVersion}
                </p>
            </section>

            {/* No conclusion date is stored, and a printed one would be the print date. */}
            <p data-contract-conclusion className="pt-4 text-sm">
                Umowę zawarto w miejscowości{' '}
                {contract.school.city || <BlankLine />} dnia <BlankLine />.
            </p>

            <section className="grid gap-8 pt-10 sm:grid-cols-2">
                <p className="w-full border-t pt-1 text-xs">
                    Podpis osoby reprezentującej ośrodek
                </p>
                <p className="w-full border-t pt-1 text-xs">
                    Podpis osoby szkolonej
                </p>
            </section>
        </article>
    );
};
