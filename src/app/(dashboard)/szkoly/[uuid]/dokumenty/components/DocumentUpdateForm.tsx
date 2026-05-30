'use client';

import { useActionState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

import { Save } from 'lucide-react';
import { toast } from 'sonner';

import { SingleSelect } from '@/components/select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';

import type { FormState } from '@/types/formState';

import { updateSchoolCourseDocument } from '../lib/actions';
import { documentStatusOptions } from '../lib/constants';
import type { SchoolCourseDocument } from '../lib/schemas';

const INITIAL_STATE: FormState = { success: false };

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
        <form
            action={formAction}
            className="grid gap-2 xl:grid-cols-[10rem_10rem_1fr_auto]"
        >
            <input type="hidden" name="schoolUuid" value={schoolUuid} />
            <input type="hidden" name="documentUuid" value={document.uuid} />
            <SingleSelect
                name="status"
                label="Status dokumentu"
                showLabel={false}
                options={documentStatusOptions}
                defaultValue={document.status}
                showClearOption={false}
            />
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
                {pending ? (
                    <Spinner />
                ) : (
                    <Save className="size-4" aria-hidden="true" />
                )}
                Zapisz
            </Button>
        </form>
    );
};
