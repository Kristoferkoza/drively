'use client';

import * as React from 'react';

import { ImageIcon, Move, RotateCcw } from 'lucide-react';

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
import { Slider } from '@/components/ui/slider';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/cn';

import { cropImageFile } from './cropImage';
import type { ImageUploadConfig } from './imageUploadConfig';

type ImageCropDialogProps = {
    open: boolean;
    imageUrl: string | null;
    file: File | null;
    config: ImageUploadConfig;
    previewAlt: string;
    shape: 'circle' | 'square' | 'wide';
    pending?: boolean;
    title: string;
    saveLabel: string;
    onOpenChange: (open: boolean) => void;
    onCancel: () => void;
    onSave: (cropArea: CropperAreaData | null) => void;
};

export const ImageCropDialog = ({
    open,
    imageUrl,
    file,
    config,
    previewAlt,
    shape,
    pending = false,
    title,
    saveLabel,
    onOpenChange,
    onCancel,
    onSave,
}: ImageCropDialogProps) => {
    const previewId = React.useId();
    const zoomInputId = React.useId();
    const [zoom, setZoom] = React.useState(1);
    const [crop, setCrop] = React.useState<CropperPoint>({ x: 0, y: 0 });
    const [cropArea, setCropArea] = React.useState<CropperAreaData | null>(
        null,
    );
    const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);

    React.useEffect(() => {
        if (!open || !imageUrl) {
            setZoom(1);
            setCrop({ x: 0, y: 0 });
            setCropArea(null);
        }
    }, [imageUrl, open]);

    React.useEffect(() => {
        if (!file || !cropArea) {
            setPreviewUrl(null);
            return undefined;
        }

        let cancelled = false;
        let nextPreviewUrl: string | null = null;
        const timer = window.setTimeout(() => {
            cropImageFile(file, config, cropArea)
                .then((previewFile) => {
                    nextPreviewUrl = URL.createObjectURL(previewFile);
                    if (cancelled) {
                        URL.revokeObjectURL(nextPreviewUrl);
                        return;
                    }
                    setPreviewUrl((current) => {
                        if (current) URL.revokeObjectURL(current);
                        return nextPreviewUrl;
                    });
                })
                .catch(() => {
                    if (!cancelled) setPreviewUrl(null);
                });
        }, 180);

        return () => {
            cancelled = true;
            window.clearTimeout(timer);
            if (nextPreviewUrl) URL.revokeObjectURL(nextPreviewUrl);
        };
    }, [config, cropArea, file]);

    React.useEffect(() => {
        return () => {
            if (previewUrl) URL.revokeObjectURL(previewUrl);
        };
    }, [previewUrl]);

    const resetCrop = () => {
        setZoom(1);
        setCrop({ x: 0, y: 0 });
        setCropArea(null);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-5xl">
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription>
                        {config.description} Docelowy rozmiar:{' '}
                        {config.targetWidth} × {config.targetHeight} px.
                    </DialogDescription>
                </DialogHeader>

                {imageUrl && (
                    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_17rem]">
                        <div className="space-y-4">
                            <div
                                className={cn(
                                    'bg-muted/40 border-border overflow-hidden',
                                    'rounded-2xl border p-2 shadow-inner',
                                )}
                            >
                                <div
                                    className={cn(
                                        'bg-background relative w-full overflow-hidden rounded-xl',
                                        'h-[min(72vw,30rem)] min-h-80',
                                        config.aspectRatio !== 1 &&
                                            'sm:h-[min(56vw,32rem)]',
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
                                        aria-describedby={previewId}
                                        aria-label="Podgląd kadrowania zdjęcia"
                                        className={cn(
                                            'size-full cursor-grab touch-none select-none',
                                            'active:cursor-grabbing',
                                        )}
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
                                        <CropperArea
                                            className={cn(
                                                'pointer-events-none',
                                                'ring-background/90 ring-2 ring-offset-0',
                                                'shadow-[0_0_0_9999px_rgb(0_0_0/0.45)]',
                                            )}
                                        />
                                    </Cropper>
                                </div>
                            </div>

                            <div
                                id={previewId}
                                className="flex items-start gap-3 rounded-2xl border p-4 text-sm"
                            >
                                <Move
                                    className="text-primary mt-0.5 size-5 shrink-0"
                                    aria-hidden="true"
                                />
                                <p className="text-muted-foreground">
                                    Przeciągnij zdjęcie pod ramką, aby dopasować
                                    kadr. Ramka pokazuje fragment, który zostanie
                                    zapisany.
                                </p>
                            </div>

                            <div className="space-y-2">
                                <div className="flex items-center justify-between gap-3">
                                    <label
                                        htmlFor={zoomInputId}
                                        className="text-sm font-bold"
                                    >
                                        Przybliżenie
                                    </label>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        disabled={pending}
                                        onClick={resetCrop}
                                    >
                                        <RotateCcw
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                        Reset
                                    </Button>
                                </div>
                                <Slider
                                    id={zoomInputId}
                                    min={1}
                                    max={4}
                                    step={0.05}
                                    value={[zoom]}
                                    disabled={pending}
                                    onValueChange={([nextZoom]) =>
                                        setZoom(nextZoom ?? 1)
                                    }
                                />
                            </div>
                        </div>

                        <aside className="space-y-3 rounded-2xl border p-4">
                            <div className="space-y-1">
                                <h3 className="font-bold">Podgląd zapisu</h3>
                                <p className="text-muted-foreground text-sm">
                                    Tak będzie wyglądał zapisany obraz po
                                    przycięciu.
                                </p>
                            </div>

                            <div
                                className={cn(
                                    'bg-muted/40 border-border mx-auto flex',
                                    'items-center justify-center overflow-hidden border',
                                    shape === 'circle' && 'size-36 rounded-full',
                                    shape === 'square' && 'size-36 rounded-2xl',
                                    shape === 'wide' &&
                                        'aspect-video w-full rounded-2xl',
                                )}
                            >
                                {previewUrl ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                        src={previewUrl}
                                        alt="Podgląd przyciętego zdjęcia"
                                        className="size-full object-cover"
                                    />
                                ) : (
                                    <ImageIcon
                                        className="text-muted-foreground size-8"
                                        aria-hidden="true"
                                    />
                                )}
                            </div>
                        </aside>
                    </div>
                )}

                <DialogFooter className="flex-col gap-3 pt-2 sm:flex-row sm:justify-end sm:gap-3">
                    <Button
                        type="button"
                        variant="outline"
                        disabled={pending}
                        onClick={onCancel}
                    >
                        Anuluj
                    </Button>
                    <Button
                        type="button"
                        disabled={pending || !imageUrl}
                        onClick={() => onSave(cropArea)}
                    >
                        {pending ? <Spinner /> : null}
                        {saveLabel}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
