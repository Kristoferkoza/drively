'use client';

import * as React from 'react';

import { Move, RotateCcw } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
    Cropper,
    CropperArea,
    CropperImage,
    type CropperAreaData,
    type CropperPoint,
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

import type { ImageUploadConfig } from './image-upload-config';

type ImageCropDialogProps = {
    open: boolean;
    imageUrl: string | null;
    config: ImageUploadConfig;
    previewAlt: string;
    shape: 'circle' | 'square' | 'wide';
    pending?: boolean;
    title: string;
    saveLabel: string;
    onOpenChange: (open: boolean) => void;
    onCancel: () => void;
    onSave: (cropArea: CropperAreaData | null) => void;
    /** Where focus goes on close: the dialog opens without a trigger. */
    returnFocusRef: React.RefObject<HTMLElement | null>;
};

export const ImageCropDialog = (props: ImageCropDialogProps) => (
    <ImageCropDialogContent
        key={props.open && props.imageUrl ? props.imageUrl : 'closed'}
        {...props}
    />
);

const ImageCropDialogContent = ({
    open,
    imageUrl,
    config,
    previewAlt,
    shape,
    pending = false,
    title,
    saveLabel,
    onOpenChange,
    onCancel,
    onSave,
    returnFocusRef,
}: ImageCropDialogProps) => {
    const previewId = React.useId();
    const zoomInputId = React.useId();
    const [zoom, setZoom] = React.useState(1);
    const [crop, setCrop] = React.useState<CropperPoint>({ x: 0, y: 0 });
    const [cropArea, setCropArea] = React.useState<CropperAreaData | null>(
        null,
    );
    const resetCrop = () => {
        setZoom(1);
        setCrop({ x: 0, y: 0 });
        setCropArea(null);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-4xl"
                onCloseAutoFocus={(event) => {
                    const opener = returnFocusRef.current;
                    if (!opener?.isConnected) return;
                    event.preventDefault();
                    opener.focus();
                }}
            >
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription>
                        {config.description} Docelowy rozmiar:{' '}
                        {config.targetWidth} x {config.targetHeight} px.
                    </DialogDescription>
                </DialogHeader>

                {imageUrl && (
                    <div className="space-y-5">
                        <div className="space-y-4">
                            <div
                                className={cn(
                                    'bg-muted/40 border-border overflow-hidden',
                                    'rounded-lg border p-2',
                                )}
                            >
                                <div
                                    className={cn(
                                        'bg-background relative w-full overflow-hidden rounded-md',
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
                                        withGrid
                                        zoomSpeed={0.75}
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
                                className="flex items-start gap-3 rounded-lg border p-4 text-sm"
                            >
                                <Move
                                    className="text-primary-text mt-0.5 size-5 shrink-0"
                                    aria-hidden="true"
                                />
                                <p className="text-muted-foreground">
                                    Przeciągnij zdjęcie pod ramką, aby dopasować
                                    kadr. Użyj scrolla w obszarze zdjęcia, aby
                                    przybliżyć lub oddalić obraz. Ramka pokazuje
                                    fragment, który zostanie zapisany.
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
                                        icon={RotateCcw}
                                        disabled={pending}
                                        onClick={resetCrop}
                                    >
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
                        {pending && <Spinner />}
                        {saveLabel}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
