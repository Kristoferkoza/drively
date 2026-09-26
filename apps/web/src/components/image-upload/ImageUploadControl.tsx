'use client';

import * as React from 'react';

import { ImageIcon, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';

import { isApiResponseError } from '@/lib/api-errors';
import { cn } from '@/lib/cn';
import {
    extractMediaUploadLimit,
    formatMediaUploadAvailability,
    isMediaUploadLocked,
    type MediaUploadLimit,
    type MediaUploadResult,
} from '@/lib/media-upload-limits';
import { resolveMediaUrl } from '@/lib/media-url';

import { ImageCropDialog } from './ImageCropDialog';
import { ImageDropzone } from './ImageDropzone';
import { MediaUploadLimitNotice } from './MediaUploadLimitNotice';
import { cropImageFile } from './crop-image';
import type { ImageUploadConfig } from './image-upload-config';
import { useImageUploadState } from './use-image-upload-state';

type ImageUploadControlProps = {
    config: ImageUploadConfig;
    currentUrl?: string | null;
    previewAlt: string;
    shape?: 'circle' | 'square' | 'wide';
    showPreview?: boolean;
    disabled?: boolean;
    uploadLimit?: MediaUploadLimit | null;
    labels: {
        deleteButton?: string;
        /** Named per surface, because "zdjęcie" is wrong for a school logo. */
        deleteConfirmTitle?: string;
        dialogTitle: string;
        saveButton: string;
        emptyPreview: string;
    };
    onUploaded: (imageUrl: string, uploadLimit?: MediaUploadLimit) => void;
    onDeleted?: (uploadLimit?: MediaUploadLimit) => void;
    onUploadLimitChange?: (uploadLimit: MediaUploadLimit) => void;
    uploadAction: (formData: FormData) => Promise<MediaUploadResult>;
    deleteAction?: () => Promise<MediaUploadLimit | undefined>;
};

export const ImageUploadControl = ({
    config,
    currentUrl,
    previewAlt,
    shape = 'square',
    showPreview = true,
    disabled = false,
    uploadLimit,
    labels,
    onUploaded,
    onDeleted,
    onUploadLimitChange,
    uploadAction,
    deleteAction,
}: ImageUploadControlProps) => {
    const uploadState = useImageUploadState();
    const [pending, startTransition] = React.useTransition();
    const uploadLocked = isMediaUploadLocked(uploadLimit);
    const uploadDisabled = disabled || pending || uploadLocked;
    const resolvedCurrentUrl = resolveMediaUrl(currentUrl);

    const handleUploadError = (error: unknown) => {
        const nextUploadLimit = isApiResponseError(error)
            ? extractMediaUploadLimit(error.error.raw)
            : null;

        if (nextUploadLimit) onUploadLimitChange?.(nextUploadLimit);
        toast.error(getUploadErrorMessage(error));
    };

    const handleSave = (cropArea: Parameters<typeof cropImageFile>[2]) => {
        const file = uploadState.selectedFile;
        if (!file) return;

        startTransition(() => {
            cropImageFile(file, config, cropArea)
                .then((croppedFile) => {
                    const formData = new FormData();
                    formData.set('image', croppedFile);
                    return uploadAction(formData);
                })
                .then((result) => {
                    onUploaded(result.imageUrl, result.uploadLimit);
                    if (result.uploadLimit) {
                        onUploadLimitChange?.(result.uploadLimit);
                    }
                    uploadState.reset();
                    toast.success('Zdjęcie zostało zapisane');
                })
                .catch(handleUploadError);
        });
    };

    const handleDelete = () => {
        if (!deleteAction) return;

        startTransition(() => {
            deleteAction()
                .then((nextUploadLimit) => {
                    onDeleted?.(nextUploadLimit);
                    if (nextUploadLimit) onUploadLimitChange?.(nextUploadLimit);
                    toast.success('Zdjęcie zostało usunięte');
                })
                .catch(handleUploadError);
        });
    };

    return (
        <div className="space-y-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                {showPreview && (
                    <ImageUploadPreview
                        currentUrl={resolvedCurrentUrl}
                        previewAlt={previewAlt}
                        emptyLabel={labels.emptyPreview}
                        shape={shape}
                    />
                )}

                <div className="min-w-0 flex-1 space-y-3">
                    <ImageDropzone
                        config={config}
                        files={uploadState.files}
                        disabled={uploadDisabled}
                        onFilesChange={uploadState.setFiles}
                    />

                    <MediaUploadLimitNotice limit={uploadLimit} />

                    {/* Deleting cannot be undone from here, so it asks first
                        (DESIGN.md §6). One click used to be the whole gesture,
                        and the button sits right under the dropzone. */}
                    {deleteAction && resolvedCurrentUrl && (
                        <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    icon={Trash2}
                                    loading={pending}
                                    disabled={disabled}
                                >
                                    {labels.deleteButton ?? 'Usuń zdjęcie'}
                                </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>
                                        {labels.deleteConfirmTitle ??
                                            'Usunąć zdjęcie?'}
                                    </AlertDialogTitle>
                                    <AlertDialogDescription>
                                        Przywrócenie wymaga wgrania pliku
                                        jeszcze raz, a każde wgranie liczy się
                                        do limitu zmian.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>
                                        Zostaw
                                    </AlertDialogCancel>
                                    <AlertDialogAction onClick={handleDelete}>
                                        {labels.deleteButton ?? 'Usuń zdjęcie'}
                                    </AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    )}
                </div>
            </div>

            <ImageCropDialog
                open={uploadState.dialogOpen}
                imageUrl={uploadState.imageUrl}
                config={config}
                previewAlt={previewAlt}
                shape={shape}
                pending={pending}
                title={labels.dialogTitle}
                saveLabel={labels.saveButton}
                onOpenChange={(open) => {
                    if (open) uploadState.setDialogOpen(true);
                    else uploadState.reset();
                }}
                onCancel={uploadState.reset}
                onSave={handleSave}
                returnFocusRef={uploadState.openerRef}
            />
        </div>
    );
};

type ImageUploadPreviewProps = {
    currentUrl: string | null;
    previewAlt: string;
    emptyLabel: string;
    shape: 'circle' | 'square' | 'wide';
};

const ImageUploadPreview = ({
    currentUrl,
    previewAlt,
    emptyLabel,
    shape,
}: ImageUploadPreviewProps) => {
    return (
        <div
            className={cn(
                'border-border bg-muted relative flex shrink-0',
                'items-center justify-center overflow-hidden border text-center',
                shape === 'circle' && 'size-24 rounded-full',
                shape === 'square' && 'size-24 rounded-lg',
                shape === 'wide' && 'aspect-video w-full rounded-lg sm:w-64',
            )}
        >
            {currentUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                    src={currentUrl}
                    alt={previewAlt}
                    className="size-full object-cover"
                />
            ) : (
                <div
                    className={cn(
                        'text-muted-foreground flex flex-col',
                        'items-center gap-2 px-3 text-xs',
                    )}
                >
                    <ImageIcon className="size-6" aria-hidden="true" />
                    <span>{emptyLabel}</span>
                </div>
            )}
        </div>
    );
};

const getUploadErrorMessage = (error: unknown) => {
    if (isApiResponseError(error)) {
        if (error.status === 429) {
            const availableAt = formatMediaUploadAvailability(
                extractMediaUploadLimit(error.error.raw),
            );

            if (availableAt) {
                return [
                    'Limit zmiany został wykorzystany.',
                    `Kolejna próba będzie możliwa ${availableAt}.`,
                ].join(' ');
            }
        }
        return error.message;
    }
    if (error instanceof Error) return error.message;
    return 'Nie udało się zapisać zdjęcia.';
};
