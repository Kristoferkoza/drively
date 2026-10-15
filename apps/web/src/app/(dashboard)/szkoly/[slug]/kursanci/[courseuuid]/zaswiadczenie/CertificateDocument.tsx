import { DetailItem, DetailList } from '@/components/detail-list';
import { PrintSignature } from '@/components/print/PrintSignature';
import { DateTime } from '@/components/time/DateTime';

import { formatTheoryAndFirstAidHours } from '@/lib/course-first-aid-hours';
import { formatPercent, formatPracticeHours } from '@/lib/formatters/number';

import type { CompletionCertificateDocument } from './certificate-schemas';

const Field = ({
    label,
    children,
}: {
    label: string;
    children: React.ReactNode;
}) => (
    <DetailItem
        label={label}
        labelClassName="text-sm"
        valueClassName="font-bold"
    >
        {children}
    </DetailItem>
);

export const CertificateDocument = ({
    certificate,
}: {
    certificate: CompletionCertificateDocument;
}) => (
    <article
        data-certificate-root
        className="bg-card space-y-6 rounded-lg border p-6"
    >
        <header className="space-y-1 text-center">
            <h2 className="font-heading text-lg font-bold">
                Zaświadczenie o ukończeniu szkolenia
            </h2>
            <p className="text-muted-foreground text-xs">
                {certificate.legalBasis}
            </p>
            <p className="text-sm">
                Nr {certificate.number} · wydane{' '}
                <DateTime date={certificate.issuedAt} format="date" />
            </p>
        </header>

        <section className="space-y-2">
            <h3 className="text-sm font-bold">Ośrodek szkolenia kierowców</h3>
            <DetailList columns={2} className="gap-3">
                <Field label="Nazwa">{certificate.school.name}</Field>
                <Field label="Adres">
                    {[certificate.school.street, certificate.school.city]
                        .filter(Boolean)
                        .join(', ') || '—'}
                </Field>
                <Field label="Numer w rejestrze">
                    {certificate.school.registryNumber || '—'}
                </Field>
            </DetailList>
        </section>

        <section className="space-y-2">
            <h3 className="text-sm font-bold">Osoba szkolona</h3>
            <DetailList columns={2} className="gap-3">
                <Field label="Imię i nazwisko">
                    {certificate.student.fullName}
                </Field>
                <Field label="Data urodzenia">
                    {certificate.student.birthDate ? (
                        <DateTime
                            date={certificate.student.birthDate}
                            format="date"
                        />
                    ) : (
                        '—'
                    )}
                </Field>
            </DetailList>
        </section>

        <section className="space-y-2">
            <h3 className="text-sm font-bold">Przebieg szkolenia</h3>
            <DetailList columns={2} className="gap-3">
                <Field label="Zakres szkolenia">
                    kat. {certificate.training.category}
                    {certificate.training.courseLabel
                        ? ` · ${certificate.training.courseLabel}`
                        : ''}
                </Field>
                <Field label="Rozpoczęcie szkolenia">
                    {certificate.training.startedAt ? (
                        <DateTime
                            date={certificate.training.startedAt}
                            format="date"
                        />
                    ) : (
                        '—'
                    )}
                </Field>
                <Field label="Zakończenie szkolenia">
                    {certificate.training.closedAt ? (
                        <DateTime
                            date={certificate.training.closedAt}
                            format="date"
                        />
                    ) : (
                        'kurs nie został jeszcze zamknięty'
                    )}
                </Field>
                <Field label="Zrealizowane godziny">
                    {formatTheoryAndFirstAidHours(
                        certificate.training.theoryHours,
                        certificate.training.firstAidHours ?? 0,
                    )}{' '}
                    · praktyka{' '}
                    {formatPracticeHours(certificate.training.practiceHours)}
                </Field>
                <Field label="Obecność na zajęciach teoretycznych">
                    {formatPercent(
                        certificate.training.theoryAttendancePercent,
                    )}
                    {certificate.training.theorySourceLabel &&
                        ` (${certificate.training.theorySourceLabel})`}
                </Field>
            </DetailList>
        </section>

        <section className="grid gap-8 pt-4 sm:grid-cols-2">
            <PrintSignature caption="Pieczęć ośrodka szkolenia kierowców" />
            <PrintSignature
                caption="Podpis kierownika ośrodka szkolenia kierowców"
                name={certificate.issuedByName || undefined}
            />
        </section>

        <p className="text-muted-foreground text-xs">
            {certificate.templateVersion}
        </p>
    </article>
);
