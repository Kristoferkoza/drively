import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { getRenewalCancelDescription } from '@/app/(dashboard)/profil/platnosci/lib/subscription-renewal';

// Paths are literal against the runner's cwd (`apps/web`).
const read = (path: string) =>
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- Only the repo-local source paths written below.
    readFileSync(path, 'utf8');
const SCHOOL = 'src/app/(dashboard)/szkoly/[slug]/';

describe('confirmation dialogs name their effect and behave like their neighbours', () => {
    it('deleting an announcement goes through its confirmation', () => {
        const dialogs = read(
            `${SCHOOL}szkola/ogloszenia/components/announcement-dialogs/ManagedAnnouncementDialogs.tsx`,
        );
        const controller = read(
            `${SCHOOL}szkola/ogloszenia/components/AnnouncementsDialogsController.tsx`,
        );

        // The preview's "Usuń" only opens the confirmation; the confirmation deletes.
        assert.match(
            dialogs,
            /<AnnouncementViewDialog[\s\S]*?onDelete=\{onRequestDelete\}/,
        );
        assert.match(
            dialogs,
            /<AnnouncementDeleteDialog[\s\S]*?onConfirm=\{onConfirmDelete\}/,
        );
        assert.match(controller, /onRequestDelete=\{openDeleteDialog\}/);
        assert.match(controller, /onConfirmDelete=\{handleDeleteSuccess\}/);
    });

    it('the vehicle retirement dialog scrolls its lesson list, not its buttons', () => {
        const source = read(
            `${SCHOOL}pojazdy/components/DeactivateVehicleButton.tsx`,
        );
        const list = source.match(/<ul[\s\S]*?>/)?.[0] ?? '';

        assert.match(list, /max-h-\d+/);
        assert.match(list, /overflow-y-auto/);
        // A scrolling region has to be reachable from the keyboard.
        assert.match(list, /tabIndex=\{0\}/);
    });

    it('the crop dialog returns focus to the control the file came from', () => {
        const dialog = read('src/components/image-upload/ImageCropDialog.tsx');
        const state = read(
            'src/components/image-upload/use-image-upload-state.ts',
        );
        const control = read(
            'src/components/image-upload/ImageUploadControl.tsx',
        );

        assert.match(
            state,
            /document\.activeElement[\s\S]{0,160}openerRef\.current = active/,
        );
        assert.match(
            dialog,
            /onCloseAutoFocus=\{\(event\) => \{[\s\S]*?returnFocusRef\.current[\s\S]*?event\.preventDefault\(\);\s*opener\.focus\(\);/,
        );
        assert.match(control, /returnFocusRef=\{uploadState\.openerRef\}/);
    });

    it('the theory access revoke dialog opens from its trigger, which gets focus back', () => {
        const source = read(
            `${SCHOOL}kursanci/components/StudentTheoryAccessRevokeButton.tsx`,
        );

        assert.match(
            source,
            /<AlertDialogTrigger asChild>\s*<Button[^>]*>\s*Cofnij dostęp do teorii/,
        );
        assert.doesNotMatch(source, /onClick=\{\(\) => setOpen\(true\)\}/);
    });

    it('cancelling a lesson says what happens to the reserved hours', () => {
        const source = read(
            `${SCHOOL}lekcje/nadchodzace/components/CancelLessonDialog.tsx`,
        );
        const description = source.match(
            /<DialogDescription>([\s\S]*?)<\/DialogDescription>/,
        )?.[1];

        assert.match(description ?? '', /zarezerwowane\s+godziny/);
    });

    it('turning off renewal names the day access ends', () => {
        assert.match(
            getRenewalCancelDescription('18.09.2027'),
            /dostęp masz do końca opłaconego okresu, czyli do 18\.09\.2027\./,
        );

        const card = read(
            'src/app/(dashboard)/profil/platnosci/components/ProfileSubscriptionsCard.tsx',
        );
        assert.match(
            card,
            /<CancelSubscriptionButton[\s\S]*?accessEndsOn=\{formatDate\(\s*subscription\.currentPeriodEnd,?\s*\)\}/,
        );
    });
});
