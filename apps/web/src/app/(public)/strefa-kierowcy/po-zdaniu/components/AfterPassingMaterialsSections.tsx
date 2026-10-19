import Link from 'next/link';

import { ArrowRight, BookOpenCheck } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { Heading } from '@/components/Heading';
import { IconText } from '@/components/IconText';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

import {
    afterPassingMaterialFilters,
    afterPassingMaterialsHref,
} from './after-passing-guide-data';

export const AfterPassingMaterialsSections = () => (
    <section className="space-y-4">
        <div className="space-y-1">
            <Heading level={2}>Materiały dla świeżego kierowcy</Heading>
            <p className="text-muted-foreground max-w-3xl text-sm">
                Zamiast pokazywać kolejne listy na tej stronie, przejdź do
                wyszukiwarki materiałów z ustawionym filtrem po zdaniu egzaminu.
            </p>
        </div>

        <Card className="group hover:border-primary/40 relative overflow-hidden transition-colors">
            <Link
                href={afterPassingMaterialsHref}
                className="focus-visible:focus-ring absolute inset-0 z-10 rounded-md"
            >
                <span className="sr-only">
                    Zobacz materiały dla świeżego kierowcy
                </span>
            </Link>
            <CardHeader className="space-y-4">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex items-start gap-4">
                        <BgIcon icon={BookOpenCheck} color="green" />
                        <div className="space-y-2">
                            <Heading
                                level={3}
                                size="md"
                                className="text-balance"
                            >
                                Przejdź do poradników po zdaniu egzaminu
                            </Heading>
                            <p className="text-muted-foreground max-w-2xl text-sm">
                                Lista otworzy się z filtrem „Po zdaniu”, więc od
                                razu zobaczysz materiały o pierwszym aucie,
                                formalnościach, utrzymaniu samochodu i
                                bezpiecznych samodzielnych trasach.
                            </p>
                        </div>
                    </div>
                    <IconText
                        as="span"
                        icon={ArrowRight}
                        iconPosition="end"
                        iconTone="primary"
                        size="sm"
                        iconClassName="transition-transform group-hover:translate-x-1"
                        className="text-primary-text pointer-events-none inline-flex font-bold"
                    >
                        Otwórz materiały
                    </IconText>
                </div>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="grid gap-3 lg:grid-cols-3">
                    {afterPassingMaterialFilters.map(
                        ({ title, description, href, icon: Icon }) => (
                            <Button
                                key={title}
                                asChild
                                variant="outline"
                                className="relative z-20 h-auto justify-start p-4 text-left whitespace-normal"
                            >
                                <Link href={href}>
                                    <IconText
                                        icon={Icon}
                                        iconTone="primary"
                                        align="start"
                                        className="items-start"
                                    >
                                        <span className="block space-y-1">
                                            <span className="block font-bold">
                                                {title}
                                            </span>
                                            <span className="text-muted-foreground block text-xs">
                                                {description}
                                            </span>
                                        </span>
                                    </IconText>
                                </Link>
                            </Button>
                        ),
                    )}
                </div>
                <p className="text-muted-foreground text-xs">
                    Kliknięcie w kartę otwiera wszystkie materiały z filtrem „Po
                    zdaniu”. Przyciski zawężają listę do wybranego tematu.
                </p>
            </CardContent>
        </Card>
    </section>
);
