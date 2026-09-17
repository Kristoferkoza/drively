'use client';

import { Share2 } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';

// Two ways out, because a desktop browser has no share sheet: the system sheet
// where it exists, the clipboard where it does not. Nothing is sent anywhere by
// the product itself.
export const ShareSchoolButton = ({
    schoolName,
    text,
}: {
    schoolName: string;
    text: string;
}) => {
    const share = async () => {
        if (typeof navigator.share === 'function') {
            try {
                await navigator.share({ title: schoolName, text });
            } catch (error) {
                // Closing the system sheet is not a failure worth a message.
                if ((error as Error)?.name !== 'AbortError') {
                    toast.error('Nie udało się otworzyć udostępniania.');
                }
            }
            return;
        }

        try {
            await navigator.clipboard.writeText(text);
            toast.success('Tekst polecenia skopiowany. Wklej go znajomemu.');
        } catch {
            toast.error('Nie udało się skopiować tekstu polecenia.');
        }
    };

    return (
        <Button
            type="button"
            variant="outline"
            size="sm"
            icon={Share2}
            onClick={share}
        >
            Poleć szkołę
        </Button>
    );
};
