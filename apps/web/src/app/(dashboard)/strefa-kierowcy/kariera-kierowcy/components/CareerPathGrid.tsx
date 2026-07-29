import Link from 'next/link';

import { ArrowRight, Route } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { IconText } from '@/components/IconText';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

import { careerPaths, type CareerPath } from './careerGuideData';

const CareerPathCard = ({ path }: { path: CareerPath }) => (
    <Link href={path.href} className="group block h-full rounded-md">
        <Card className="group-hover:border-primary/40 h-full transition-colors">
            <CardHeader className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                    <BgIcon icon={Route} color={path.color} />
                    <Badge variant="secondary">Kat. {path.category}</Badge>
                </div>
                <div className="space-y-2">
                    <h2 className="text-lg font-bold text-balance">
                        {path.title}
                    </h2>
                    <p className="text-muted-foreground text-sm">
                        {path.description}
                    </p>
                </div>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="flex flex-wrap gap-2">
                    {path.examples.map((example) => (
                        <Badge key={example} variant="default">
                            {example}
                        </Badge>
                    ))}
                </div>
                <IconText
                    as="span"
                    icon={ArrowRight}
                    iconPosition="end"
                    iconTone="primary"
                    size="sm"
                    iconClassName="transition-transform group-hover:translate-x-1"
                    className="text-primary-text inline-flex font-bold"
                >
                    Zobacz powiązane oferty
                </IconText>
            </CardContent>
        </Card>
    </Link>
);

export const CareerPathGrid = () => (
    <section className="space-y-4">
        <div className="space-y-1">
            <h2 className="text-xl font-bold">
                Przewodnik kariery po kategoriach
            </h2>
            <p className="text-muted-foreground max-w-3xl text-sm">
                Każda karta prowadzi do powiązanych ofert albo materiałów, ale
                samo porównanie zostaje widoczne już na tej stronie.
            </p>
        </div>
        <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
            {careerPaths.map((path) => (
                <CareerPathCard key={path.category} path={path} />
            ))}
        </div>
    </section>
);
