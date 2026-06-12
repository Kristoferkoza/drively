import Link from 'next/link';

import { BgIcon } from '@/components/BgIcon';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';

import {
    careerGuideJobFilterHrefs,
    careerQualifications,
    type CareerQualification,
} from './careerGuideData';

const CareerQualificationCard = ({ item }: { item: CareerQualification }) => (
    <Card>
        <CardHeader className="space-y-3">
            <BgIcon icon={item.icon} color="green" />
            <div className="space-y-2">
                <h3 className="font-bold">{item.title}</h3>
                <p className="text-muted-foreground text-sm">
                    {item.description}
                </p>
            </div>
        </CardHeader>
    </Card>
);

export const CareerQualificationSection = () => (
    <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1">
                <h2 className="text-xl font-bold">Kwalifikacje dodatkowe</h2>
                <p className="text-muted-foreground max-w-3xl text-sm">
                    Krótka baza pojęć potrzebnych przy przejściu z jazdy
                    prywatnej do zawodowej.
                </p>
            </div>
            <Button
                asChild
                size="sm"
                variant="outline"
                className="w-full sm:w-auto"
            >
                <Link href={careerGuideJobFilterHrefs.qualifications}>
                    Materiały o kwalifikacjach
                </Link>
            </Button>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {careerQualifications.map((item) => (
                <CareerQualificationCard key={item.title} item={item} />
            ))}
        </div>
    </section>
);
