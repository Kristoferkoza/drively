import { Sparkles } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';

import { DriverZoneToolSurface } from './DriverZoneToolSurface';
import type { ReadinessInput } from './data';
import { getReadinessSummary, parseAmount } from './utils';

interface DriverZoneReadinessPanelProps {
    readinessInputs: ReadinessInput[];
    readinessScore: number;
    onInputChange: (id: string, value: number) => void;
}

const DriverZoneReadinessPanel = ({
    readinessInputs,
    readinessScore,
    onInputChange,
}: DriverZoneReadinessPanelProps) => {
    const readinessSummary = getReadinessSummary(readinessScore);

    return (
        <Card>
            <CardHeader className="space-y-3">
                <BgIcon icon={Sparkles} color="navy" />
                <div className="space-y-1">
                    <h2 className="text-lg font-bold">
                        Symulacja gotowości do egzaminu
                    </h2>
                    <p className="text-muted-foreground text-sm">
                        Prosty wynik orientacyjny na podstawie godzin, pewności
                        jazdy, teorii i stresu.
                    </p>
                </div>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                    {readinessInputs.map((item) => {
                        const inputId = `driver-zone-readiness-${item.id}`;

                        return (
                            <div key={item.id} className="space-y-2">
                                <Label htmlFor={inputId}>{item.label}</Label>
                                <Input
                                    id={inputId}
                                    min={0}
                                    max={item.max}
                                    inputMode="numeric"
                                    type="number"
                                    value={item.value}
                                    onChange={(event) =>
                                        onInputChange(
                                            item.id,
                                            parseAmount(event.target.value),
                                        )
                                    }
                                />
                                <p className="text-muted-foreground text-xs">
                                    Maksymalnie {item.max}
                                    {item.suffix === 'h' ? ' h' : ' pkt'}
                                </p>
                            </div>
                        );
                    })}
                </div>
                <DriverZoneToolSurface>
                    <div className="mb-3 flex items-center justify-between gap-3">
                        <Badge variant={readinessSummary.variant}>
                            {readinessSummary.label}
                        </Badge>
                        <span className="text-2xl font-bold">
                            {readinessScore}%
                        </span>
                    </div>
                    <Progress
                        value={readinessScore}
                        aria-label={`${readinessSummary.label}: ${readinessScore}%`}
                    />
                    <p className="text-muted-foreground mt-3 text-sm">
                        {readinessSummary.description}
                    </p>
                </DriverZoneToolSurface>
            </CardContent>
        </Card>
    );
};

export { DriverZoneReadinessPanel };
