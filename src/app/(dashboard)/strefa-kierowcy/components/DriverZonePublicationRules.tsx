import { Card, CardContent } from '@/components/ui/card';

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
    variant: 'material' | 'jobOffer';
}

export const DriverZonePublicationRules = ({
    variant,
}: DriverZonePublicationRulesProps) => {
    const isMaterial = variant === 'material';
    const rules = isMaterial ? MATERIAL_RULES : JOB_OFFER_RULES;

    return (
        <Card className="border-dashed bg-muted/30">
            <CardContent className="space-y-3 pt-6">
                <div className="space-y-1">
                    <h2 className="text-base font-bold text-foreground">
                        Zasady publikacji w Strefie kierowcy
                    </h2>
                    <p className="text-sm text-muted-foreground">
                        {isMaterial
                            ? 'Zgłoszenie trafi do moderacji. Moderator sprawdzi jakość materiału, autora, linki oraz zgodność z zasadami bezpieczeństwa.'
                            : 'Oferta trafi do moderacji. Moderator sprawdzi kompletność danych, wiarygodność kontaktu i zgodność ogłoszenia z zasadami bezpieczeństwa.'}
                    </p>
                </div>
                <ul className="space-y-2 text-sm text-muted-foreground">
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
