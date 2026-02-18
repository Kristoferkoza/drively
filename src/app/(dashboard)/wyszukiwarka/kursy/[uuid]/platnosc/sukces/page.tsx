import Link from 'next/link';

import { ArrowRight, BookOpen, Car, CheckCircle } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { StepRow } from './components/StepRow';

export default function CoursePaymentSuccessPage() {
    return (
        <div className="mx-auto flex w-full flex-col items-center justify-center px-4 py-6">
            {/* Success badge */}
            <div className="mb-6 flex size-20 items-center justify-center rounded-full bg-green-600/10">
                <CheckCircle
                    className="size-10 shrink-0 text-green-600"
                    aria-hidden="true"
                />
            </div>

            <div className="space-y-2">
                <h1 className="text-center text-2xl font-bold">
                    Gratulacje! 🎉
                </h1>
                <p className="text-muted-foreground text-center">
                    Zostałeś pomyślnie zapisany na kurs prawa jazdy. Twoja
                    przygoda z nauką jazdy właśnie się zaczyna!
                </p>
            </div>

            {/* Next steps */}
            <Card className="mt-8 w-full">
                <CardHeader className="pb-0">
                    <CardTitle>Co dalej?</CardTitle>
                </CardHeader>

                <CardContent className="space-y-4 pt-4">
                    <StepRow
                        icon={BookOpen}
                        title="Rozpocznij naukę teorii"
                        description="Przejdź do sekcji Teoria i zacznij przerabiać materiał."
                        color="blue"
                    />
                    <StepRow
                        icon={Car}
                        title="Umów pierwszą jazdę"
                        description="Sprawdź dostępne terminy i zarezerwuj lekcję."
                        color="green"
                    />
                </CardContent>
            </Card>

            {/* Actions */}
            <div className="mt-6 w-full space-y-3">
                <Button className="w-full" asChild>
                    <Link href="/drives">
                        Przejdź do jazd
                        <ArrowRight
                            className="size-4 shrink-0"
                            aria-hidden="true"
                        />
                    </Link>
                </Button>

                <Button variant="outline" className="w-full" asChild>
                    <Link href="/teoria">Zacznij naukę teorii</Link>
                </Button>

                <Button variant="ghost" className="w-full" asChild>
                    <Link href="/strona-glowna">Wróć do ekranu głównego</Link>
                </Button>
            </div>
        </div>
    );
}
