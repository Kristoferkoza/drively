import { Download } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { BRAND_NAME } from '@/lib/brand';
import { dashboardRoutes } from '@/lib/routes';

export const DataExportCard = () => (
    <Card className="border-border">
        <CardHeader>
            <CardTitle>Twoje dane</CardTitle>
            <CardDescription>
                Pobierz wszystko, co {BRAND_NAME} o Tobie wie, w jednym pliku
            </CardDescription>
        </CardHeader>

        <CardContent>
            <Button asChild variant="outline" icon={Download} className="gap-2">
                <a href={dashboardRoutes.profileDataExport.format()} download>
                    Pobierz swoje dane
                </a>
            </Button>

            <p className="text-muted-foreground mt-2 text-xs">
                Plik JSON z Twoim kontem, kursami, jazdami, teorią i
                płatnościami. Przygotowanie zajmuje chwilę.
            </p>
        </CardContent>
    </Card>
);
