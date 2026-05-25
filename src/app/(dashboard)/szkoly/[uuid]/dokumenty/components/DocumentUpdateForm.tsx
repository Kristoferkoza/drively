'use client';

import { useActionState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

import { Save } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import type { FormState } from '@/types/formState';

import { updateSchoolCourseDocument } from '../lib/actions';
import { documentStatusOptions } from '../lib/constants';
import type { SchoolCourseDocument } from '../lib/schemas';

const INITIAL_STATE: FormState = { success: false };

const selectClassName =
    'border-input bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-ring flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50';

interface DocumentUpdateFormProps {
    schoolUuid: string;
    document: SchoolCourseDocument;
}

export const DocumentUpdateForm = ({
    schoolUuid,
    document,
}: DocumentUpdateFormProps) => {
    const router = useRouter();
    const [state, formAction, pending] = useActionState(
        updateSchoolCourseDocument,
        INITIAL_STATE,
    );

    useEffect(() => {
        if (!state.message) return;

        if (state.success) {
            toast.success(state.message);
            router.refresh();
        } else {
            toast.error(state.message);
        }
    }, [router, state.message, state.success]);

    return (
        <form action={formAction} className="grid gap-2 xl:grid-cols-[10rem_10rem_1fr_auto]">
            <input type="hidden" name="schoolUuid" value={schoolUuid} />
            <input type="hidden" name="documentUuid" value={document.uuid} />
            <select
                name="status"
                defaultValue={document.status}
                className={selectClassName}
                aria-label="Status dokumentu"
            >
                {documentStatusOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>
            <Input
                name="documentNumber"
                defaultValue={document.documentNumber}
                placeholder="Numer dokumentu"
                aria-label="Numer dokumentu"
            />
            <Textarea
                name="note"
                defaultValue={document.note}
                placeholder="Notatka dla szkoły"
                aria-label="Notatka dla szkoły"
                className="min-h-10 resize-y xl:min-h-10"
            />
            <Button type="submit" size="sm" disabled={pending}>
                {pending ? <Spinner /> : <Save className="size-4" aria-hidden="true" />}
                Zapisz
            </Button>
        </form>
    );
};
