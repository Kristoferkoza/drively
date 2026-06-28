'use client';

import * as React from 'react';

import { Clock, ImageIcon, RotateCcw, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
    Cropper,
    type CropperAreaData,
    type CropperPoint,
    CropperArea,
    CropperImage,
} from '@/components/ui/cropper';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    FileUpload,
    FileUploadDropzone,
    FileUploadItem,
    FileUploadItemDelete,
    FileUploadItemMetadata,
    FileUploadItemPreview,
    FileUploadList,
} from '@/components/ui/file-upload';
import { Slider } from '@/components/ui/slider';
import { Spinner } from '@/components/ui/spinner';

import { isApiResponseError } from '@/lib/api-errors';
import { cn } from '@/lib/cn';
import { resolveMediaUrl } from '@/lib/media-url';
import {
    formatMediaUploadAvailability,
    isMediaUploadLocked,
    type MediaUploadLimit,
    type MediaUploadResult,
} from '@/lib/media-upload-limits';

import { cropImageFile } from './cropImage';
import type { ImageUploadConfig } from './imageUploadConfig';

type ImageUploadControlProps = {
    config: ImageUploadConfig;
    currentUrl?: string;
    previewAlt: string;
    shape?: 'circle' | 'square' | 'wide';
    showPreview?: boolean;
    disabled?: boolean;
    uploadLimit?: MediaUploadLimit;
    labels: {
        selectButton: string;
        deleteButton?: string;
        dialogTitle: string;
        saveButton: string;
        emptyPreview: string;
    };
    onUploaded: (imageUrl: string, uploadLimit?: MediaUploadLimit) => void;
    onDeleted?: (uploadLimit?: MediaUploadLimit) => void;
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
    uploadAction,
    deleteAction,
}: ImageUploadControlProps) => {
    const [files, setFiles] = React.useState<File[]>([]);
    const [imageUrl, setImageUrl] = React.useState<string | null>(null);
    const [dialogOpen, setDialogOpen] = React.useState(false);
    const [zoom, setZoom] = React.useState(1);
    const [crop, setCrop] = React.useState<CropperPoint>({ x: 0, y: 0 });
    const [cropArea, setCropArea] = React.useState<CropperAreaData | null>(
        null,
    );
    const [pending, startTransition] = React.useTransition();
    const uploadLocked = isMediaUploadLocked(uploadLimit);
    const uploadAvailableAt = formatMediaUploadAvailability(uploadLimit);
    const uploadDisabled = disabled || pending || uploadLocked;

    React.useEffect(() => {
        if (files[0]) {
            const nextUrl = URL.createObjectURL(files[0]);
            setImageUrl(nextUrl);
            setZoom(1);
            setCrop({ x: 0, y: 0 });
            setCropArea(null);
            setDialogOpen(true);
            return () => URL.revokeObjectURL(nextUrl);
        }
        setImageUrl(null);
        setCrop({ x: 0, y: 0 });
        setCropArea(null);
        return undefined;
    }, [files]);

    const closeDialog = () => {
        setDialogOpen(false);
        setFiles([]);
        setImageUrl(null);
        setZoom(1);
        setCrop({ x: 0, y: 0 });
        setCropArea(null);
    };

    const handleSave = () => {
        const file = files[0];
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
                    closeDialog();
                    toast.success('Zdjęcie zostało zapisane');
                })
                .catch((error) => {
                    toast.error(getUploadErrorMessage(error));
                });
        });
    };

    const handleDelete = () => {
        if (!deleteAction) return;

        startTransition(() => {
            deleteAction()
                .then((nextUploadLimit) => {
                    onDeleted?.(nextUploadLimit);
                    toast.success('Zdjęcie zostało usunięte');
                })
                .catch((error) => toast.error(getUploadErrorMessage(error)));
        });
    };

    const resolvedCurrentUrl = resolveMediaUrl(currentUrl);

    return (
        <div className="space-y-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                {showPreview && (
                    <div
                        className={cn(
                            'border-border bg-muted relative flex shrink-0',
                            'items-center justify-center overflow-hidden border text-center',
                            shape === 'circle' && 'size-24 rounded-full',
                            shape === 'square' && 'size-24 rounded-2xl',
                            shape === 'wide' &&
                                'aspect-video w-full rounded-2xl sm:w-64',
                        )}
                    >
                        {resolvedCurrentUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                                src={resolvedCurrentUrl}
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
                                <ImageIcon
                                    className="size-6"
                                    aria-hidden="true"
                                />
                                <span>{labels.emptyPreview}</span>
                            </div>
                        )}
                    </div>
                )}

                <div className="min-w-0 flex-1 space-y-3">
                    <FileUpload
                        value={files}
                        onValueChange={setFiles}
                        accept={config.accept}
                        maxFiles={1}
                        maxSize={config.maxSourceFileSize}
                        disabled={uploadDisabled}
                        onFileReject={(_file, message) => toast.error(message)}
                    >
                        <FileUploadDropzone className="min-h-32">
                            <ImageIcon
                                className="text-muted-foreground size-8"
                                aria-hidden="true"
                            />
                            <span className="text-sm font-bold">
                                {config.dropzoneLabel}
                            </span>
                            <span className="text-muted-foreground text-xs">
                                {config.helperText}
                            </span>
                        </FileUploadDropzone>

                        <FileUploadList>
                            {files.map((file) => (
                                <FileUploadItem key={file.name} value={file}>
                                    <FileUploadItemPreview />
                                    <FileUploadItemMetadata />
                                    <FileUploadItemDelete
                                        aria-label="Usuń wybrany plik"
                                        onClick={() => setFiles([])}
                                    >
                                        <X
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                    </FileUploadItemDelete>
                                </FileUploadItem>
                            ))}
                        </FileUploadList>
                    </FileUpload>

                    {uploadLocked && (
                        <div
                            role="status"
                            className={cn(
                                'border-primary/30 bg-primary/10 text-foreground',
                                'flex gap-3 rounded-2xl border p-4 text-sm',
                            )}
                        >
                            <Clock
                                className="mt-0.5 size-5 shrink-0"
                                aria-hidden="true"
                            />
                            <div className="space-y-1">
                                <p className="font-bold">
                                    Limit zmiany został wykorzystany
                                </p>
                                <p>
                                    Kolejna zmiana tego zdjęcia będzie możliwa{' '}
                                    {uploadAvailableAt ??
                                        'po upływie limitu 12 godzin'}
                                    .
                                </p>
                            </div>
                        </div>
                    )}

                    {deleteAction && resolvedCurrentUrl && (
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={disabled || pending}
                            onClick={handleDelete}
                        >
                            {pending ? (
                                <Spinner />
                            ) : (
                                <Trash2 className="size-4" aria-hidden="true" />
                            )}
                            {labels.deleteButton ?? 'Usuń zdjęcie'}
                        </Button>
                    )}
                </div>
            </div>

            <Dialog
                open={dialogOpen}
                onOpenChange={(open) =>
                    open ? setDialogOpen(true) : closeDialog()
                }
            >
                <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-3xl">
                    <DialogHeader>
                        <DialogTitle>{labels.dialogTitle}</DialogTitle>
                        <DialogDescription>
                            {config.description} Docelowy rozmiar:{' '}
                            {config.targetWidth} × {config.targetHeight} px.
                        </DialogDescription>
                    </DialogHeader>

                    {imageUrl && (
                        <div className="space-y-5">
                            <div
                                className={cn(
                                    'bg-muted/40 border-border overflow-hidden',
                                    'rounded-2xl border p-2 shadow-inner',
                                )}
                            >
                                <div
                                    className={cn(
                                        'bg-background relative w-full overflow-hidden',
                                        'rounded-xl',
                                        config.aspectRatio === 1
                                            ? 'h-[min(72vw,30rem)] min-h-72 max-h-120'
                                            : 'h-[min(62vw,32rem)] min-h-72 max-h-128',
                                    )}
                                >
                                    <Cropper
                                        crop={crop}
                                        zoom={zoom}
                                        aspectRatio={config.aspectRatio}
                                        shape={
                                            shape === 'circle'
                                                ? 'circle'
                                                : 'rectangle'
                                        }
                                        objectFit="cover"
                                        withGrid
                                        preventScrollZoom
                                        aria-label="Podgląd kadrowania zdjęcia"
                                        className="size-full"
                                        onCropChange={setCrop}
                                        onZoomChange={setZoom}
                                        onCropAreaChange={(_area, pixels) =>
                                            setCropArea(pixels)
                                        }
                                        onCropComplete={(_area, pixels) =>
                                            setCropArea(pixels)
                                        }
                                    >
                                        <CropperImage
                                            src={imageUrl}
                                            alt={previewAlt}
                                        />
                                        <CropperArea className="pointer-events-none" />
                                    </Cropper>
                                </div>
                            </div>

                            <p className="text-muted-foreground text-sm">
                                Ramka kadrowania pozostaje na środku.
                                Przeciągnij zdjęcie pod ramką, żeby dopasować
                                kadr. Suwak zmienia przybliżenie.
                            </p>

                            <div className="space-y-2">
                                <div className="flex items-center justify-between gap-3">
                                    <label
                                        htmlFor="image-upload-zoom"
                                        className="text-sm font-bold"
                                    >
                                        Przybliżenie
                                    </label>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        disabled={pending}
                                        onClick={() => {
                                            setZoom(1);
                                            setCrop({ x: 0, y: 0 });
                                            setCropArea(null);
                                        }}
                                    >
                                        <RotateCcw
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                        Reset
                                    </Button>
                                </div>
                                <Slider
                                    id="image-upload-zoom"
                                    min={1}
                                    max={3}
                                    step={0.05}
                                    value={[zoom]}
                                    disabled={pending}
                                    onValueChange={([nextZoom]) =>
                                        setZoom(nextZoom ?? 1)
                                    }
                                />
                            </div>
                        </div>
                    )}

                    <DialogFooter className="gap-3 pt-2 sm:gap-3">
                        <Button
                            type="button"
                            variant="outline"
                            disabled={pending}
                            onClick={closeDialog}
                        >
                            Anuluj
                        </Button>
                        <Button
                            type="button"
                            disabled={pending}
                            onClick={handleSave}
                        >
                            {pending ? <Spinner /> : null}
                            {labels.saveButton}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
    value !== null && typeof value === 'object' && !Array.isArray(value);

const getNumberValue = (value: unknown): number | null => {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value !== 'string') return null;

    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
};

const getThrottleLimitFromError = (raw: unknown): MediaUploadLimit | null => {
    if (!isRecord(raw)) return null;

    return {
        available: false,
        retryAfterSeconds: getNumberValue(raw.retryAfterSeconds),
        availableAt:
            typeof raw.availableAt === 'string' ? raw.availableAt : null,
    };
};

const getUploadErrorMessage = (error: unknown) => {
    if (isApiResponseError(error)) {
        if (error.status === 429) {
            const availableAt = formatMediaUploadAvailability(
                getThrottleLimitFromError(error.error.raw),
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
