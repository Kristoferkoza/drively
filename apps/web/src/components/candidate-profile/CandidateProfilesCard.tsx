'use client';

import { useId, useState, useTransition } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { PlusIcon } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';

import {
    PkkNumberFormField,
    SingleSelectFormField,
} from '@/components/form-fields';
import type { SelectOption } from '@/components/select';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';

import { saveCandidateProfileNumberAction } from '@/lib/candidate-profile/actions';
import {
    candidateProfileFormSchema,
    type CandidateProfile,
    type CandidateProfileFormInput,
} from '@/lib/candidate-profile/schemas';
import {
    describeCandidateProfileStatus,
    getTakenCategories,
} from '@/lib/candidate-profile/status';
import { PKK_DIGITS, displayPkkNumber, toPkkDigits } from '@/lib/pkk';

// Rows save one at a time, because the backend upserts a single category per
// call and one button over several writes could not say which failed.
export const CandidateProfilesCard = ({
    profiles: initialProfiles,
    categoryOptions,
}: {
    profiles: CandidateProfile[];
    categoryOptions: SelectOption[];
}) => {
    const id = useId();
    const titleId = `${id}-candidate-profiles-title`;

    const [profiles, setProfiles] = useState(initialProfiles);
    const [isAdding, setIsAdding] = useState(false);
    const [isPending, startTransition] = useTransition();

    const form = useForm<CandidateProfileFormInput>({
        resolver: zodResolver(candidateProfileFormSchema),
        defaultValues: { category: '', pkkNumber: '' },
    });

    // The category being corrected, kept here rather than read back through
    // `form.watch()`: the compiler cannot memoize that, and this component
    // already knows which row it opened.
    const [editedCategory, setEditedCategory] = useState('');

    const taken = getTakenCategories(profiles);
    const available = categoryOptions.filter(
        (option) =>
            !taken.includes(option.value) || option.value === editedCategory,
    );

    // Correcting one digit must not mean retyping the other nineteen. Only
    // digits fill the slots, so a malformed imported value opens empty.
    const startAdding = (profile?: CandidateProfile) => {
        const digits = toPkkDigits(profile?.pkkNumber ?? '');

        form.reset({
            category: profile?.category ?? '',
            pkkNumber: digits.length === PKK_DIGITS ? digits : '',
        });
        setEditedCategory(profile?.category ?? '');
        setIsAdding(true);
    };

    const handleSubmit = form.handleSubmit((values) => {
        startTransition(() => {
            saveCandidateProfileNumberAction(values)
                .then((saved) => {
                    setProfiles((current) => [
                        ...current.filter(
                            (profile) => profile.category !== saved.category,
                        ),
                        saved,
                    ]);
                    setIsAdding(false);
                    form.reset({ category: '', pkkNumber: '' });
                    toast.success('Numer PKK został zapisany');
                })
                .catch(() => toast.error('Nie udało się zapisać numeru PKK'));
        });
    });

    return (
        <Card aria-labelledby={titleId}>
            <CardHeader>
                <CardTitle id={titleId}>Profil kandydata na kierowcę</CardTitle>
                <CardDescription>
                    Numer PKK dostajesz w starostwie, osobno dla każdej
                    kategorii. Szkoła pobiera profil na czas szkolenia i zwalnia
                    go po egzaminie.
                </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
                {profiles.length === 0 && !isAdding && (
                    <p className="text-muted-foreground text-sm">
                        Nie masz tu jeszcze żadnego profilu. Jeśli złożyłeś
                        wniosek w starostwie i masz numer PKK, dodaj go, żeby
                        szkoła nie musiała o niego pytać.
                    </p>
                )}

                {profiles.length > 0 && (
                    <ul className="space-y-2">
                        {profiles.map((profile) => (
                            <li
                                key={profile.uuid}
                                className="border-input flex flex-col gap-2 rounded-md border p-3 sm:flex-row sm:items-center sm:justify-between"
                            >
                                <div className="min-w-0">
                                    <p className="font-bold">
                                        Kat. {profile.category}
                                        {profile.pkkNumber && (
                                            <span className="font-normal">
                                                {' · '}
                                                {displayPkkNumber(
                                                    profile.pkkNumber,
                                                )}
                                            </span>
                                        )}
                                    </p>
                                    <p className="text-muted-foreground text-sm">
                                        {describeCandidateProfileStatus(
                                            profile,
                                        )}
                                    </p>
                                </div>

                                {/* A closed case has nothing to correct, and
                                    the write would open a new profile. */}
                                {profile.status !== 'ARCHIVED' && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        disabled={isPending}
                                        onClick={() => startAdding(profile)}
                                    >
                                        {profile.pkkNumber
                                            ? 'Popraw numer'
                                            : 'Dodaj numer'}
                                    </Button>
                                )}
                            </li>
                        ))}
                    </ul>
                )}

                {isAdding ? (
                    <Form {...form}>
                        <form
                            method="post"
                            onSubmit={handleSubmit}
                            className="space-y-4"
                            aria-busy={isPending}
                            noValidate
                        >
                            <fieldset
                                disabled={isPending}
                                className="grid gap-4 sm:grid-cols-2"
                            >
                                <SingleSelectFormField
                                    control={form.control}
                                    name="category"
                                    label="Kategoria"
                                    options={available}
                                    placeholder="Wybierz kategorię"
                                    showClearOption={false}
                                />
                                <PkkNumberFormField
                                    control={form.control}
                                    name="pkkNumber"
                                    className="sm:col-span-2"
                                />
                            </fieldset>

                            <div className="flex flex-wrap gap-2">
                                <Button type="submit" disabled={isPending}>
                                    {isPending && <Spinner />}
                                    Zapisz numer
                                </Button>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    disabled={isPending}
                                    onClick={() => setIsAdding(false)}
                                >
                                    Anuluj
                                </Button>
                            </div>
                        </form>
                    </Form>
                ) : (
                    available.length > 0 && (
                        <Button
                            type="button"
                            variant="outline"
                            icon={PlusIcon}
                            onClick={() => startAdding()}
                        >
                            Dodaj numer PKK
                        </Button>
                    )
                )}
            </CardContent>
        </Card>
    );
};
