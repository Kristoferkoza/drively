import { Info } from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';

import type { LicenseCategoryCode } from '@/lib/category';

import type { Instructor } from '../lib/schemas';
import { InstructorSelectCard } from './InstructorSelectCard';
import { LetSchoolChooseInstructorCard } from './LetSchoolChooseInstructorCard';

export const InstructorSection = ({
    category,
    instructors,
    selectedInstructorUuid,
    onSelectInstructor,
}: {
    category: LicenseCategoryCode;
    instructors: Instructor[];
    selectedInstructorUuid: string | null;
    onSelectInstructor: (uuid: string | null) => void;
}) => {
    return (
        <Card>
            <CardHeader>
                <div className="flex items-center gap-2">
                    <CardTitle>Wybierz instruktora</CardTitle>

                    <Tooltip>
                        <TooltipTrigger asChild>
                            <button
                                type="button"
                                className="focus-ring hover:bg-muted inline-flex size-8 items-center justify-center rounded-full"
                                aria-label="Informacje o wyborze instruktora"
                            >
                                <Info
                                    className="text-muted-foreground size-4 shrink-0"
                                    aria-hidden="true"
                                />
                            </button>
                        </TooltipTrigger>

                        <TooltipContent>
                            <p className="max-w-xs">
                                Możesz wybrać instruktora lub pozostawić decyzję
                                szkole.
                            </p>
                        </TooltipContent>
                    </Tooltip>
                </div>
            </CardHeader>

            <CardContent className="space-y-3">
                <LetSchoolChooseInstructorCard
                    isSelected={selectedInstructorUuid === null}
                    onSelect={() => onSelectInstructor(null)}
                />

                {instructors.map((inst) => (
                    <InstructorSelectCard
                        key={inst.uuid}
                        instructor={inst}
                        isSelected={selectedInstructorUuid === inst.uuid}
                        onSelect={() => onSelectInstructor(inst.uuid)}
                        requiredCategory={category}
                    />
                ))}

                {instructors.length === 0 && (
                    <p className="text-muted-foreground text-sm">
                        Brak instruktorów dla kategorii {category}.
                    </p>
                )}
            </CardContent>
        </Card>
    );
};
