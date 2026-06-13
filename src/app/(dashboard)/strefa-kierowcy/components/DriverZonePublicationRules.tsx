import { Card, CardContent } from '@/components/ui/card';

import type { DriverZoneSubmissionLimitStatus } from '../lib/schemas';

const MATERIAL_RULES = [
    'używaj pełnych linków do źródeł lub materiału, bez skracaczy URL',
    'nie dodawaj więcej niż 3 linków w opisach; najważniejsze adresy wpisz w dedykowane pola',
    'nie obiecuj zdania egzaminu ani obchodzenia wymagań prawnych',
];

const JOB_OFFER_RULES = [
    'podaj pełny link do aplikowania albo dane kontaktowe bez skracaczy URL',
    'nie dodawaj więcej niż 3 linków w opisach oferty',
    'nie publikuj obietnic załatwienia dokumentów, pracy bez wymaganych uprawnień albo omijania przepisów',
];

interface DriverZonePublicationRulesProps {
    submissionLimit: DriverZoneSubmissionLimitStatus;
    variant: 'material' | 'jobOffer';
}

export const DriverZonePublicationRules = ({
    submissionLimit,
    variant,
}: DriverZonePublicationRulesProps) => {
    const isMaterial = variant === 'material';
    const rules = isMaterial ? MATERIAL_RULES : JOB_OFFER_RULES;

    return (
        <Card className="bg-muted/30 border-dashed">
            <CardContent className="space-y-4 pt-6">
                <div className="space-y-1">
                    <h2 className="text-foreground text-base font-bold">
                        Zasady publikacji w Strefie kierowcy
                    </h2>
                    <p className="text-muted-foreground text-sm">
                        {isMaterial
                            ? 'Zgłoszenie trafi do moderacji. Moderator sprawdzi jakość materiału, autora, linki oraz zgodność z zasadami bezpieczeństwa.'
                            : 'Oferta trafi do moderacji. Moderator sprawdzi kompletność danych, wiarygodność kontaktu i zgodność ogłoszenia z zasadami bezpieczeństwa.'}
                    </p>
                </div>

                <div className="bg-background grid gap-3 rounded-lg border p-4 text-sm md:grid-cols-3">
                    <div>
                        <p className="text-muted-foreground">Status autora</p>
                        <p className="text-foreground font-bold">
                            {submissionLimit.trustLevelLabel}
                        </p>
                    </div>
                    <div>
                        <p className="text-muted-foreground">Limit dzienny</p>
                        <p className="text-foreground font-bold">
                            {submissionLimit.dailyUsed}/
                            {submissionLimit.dailyLimit} zgłoszeń
                        </p>
                    </div>
                    <div>
                        <p className="text-muted-foreground">Limit 30 dni</p>
                        <p className="text-foreground font-bold">
                            {submissionLimit.monthlyUsed}/
                            {submissionLimit.monthlyLimit} zgłoszeń
                        </p>
                    </div>
                </div>

                {submissionLimit.blockingReason && (
                    <p className="border-destructive/30 bg-destructive/10 text-destructive rounded-lg border p-3 text-sm">
                        {submissionLimit.blockingReason}
                    </p>
                )}

                <ul className="text-muted-foreground space-y-2 text-sm">
                    {rules.map((rule) => (
                        <li key={rule} className="flex gap-2">
                            <span aria-hidden="true">•</span>
                            <span>{rule}</span>
                        </li>
                    ))}
                </ul>
            </CardContent>
        </Card>
    );
};
