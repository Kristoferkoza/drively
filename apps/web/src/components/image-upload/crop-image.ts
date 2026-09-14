import type { CropperAreaData } from '@/components/ui/cropper';

import type { ImageUploadConfig } from './image-upload-config';

const loadImage = (file: File): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const image = new Image();
        image.onload = () => {
            URL.revokeObjectURL(url);
            resolve(image);
        };
        image.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error('Nie udało się odczytać zdjęcia.'));
        };
        image.src = url;
    });
};

const canvasToBlob = (canvas: HTMLCanvasElement): Promise<Blob> => {
    return new Promise((resolve, reject) => {
        canvas.toBlob(
            (blob) => {
                if (blob) resolve(blob);
                else reject(new Error('Nie udało się przygotować zdjęcia.'));
            },
            'image/webp',
            0.9,
        );
    });
};

const getCenteredCropArea = (
    image: HTMLImageElement,
    config: ImageUploadConfig,
): CropperAreaData => {
    const targetRatio = config.targetWidth / config.targetHeight;
    const sourceRatio = image.naturalWidth / image.naturalHeight;

    const height =
        sourceRatio > targetRatio
            ? image.naturalHeight
            : image.naturalWidth / targetRatio;
    const width = height * targetRatio;

    return {
        width,
        height,
        x: (image.naturalWidth - width) / 2,
        y: (image.naturalHeight - height) / 2,
    };
};

const clampCropArea = (
    image: HTMLImageElement,
    config: ImageUploadConfig,
    cropArea?: CropperAreaData | null,
): CropperAreaData => {
    const area = cropArea ?? getCenteredCropArea(image, config);

    const width = Math.min(Math.max(area.width, 1), image.naturalWidth);
    const height = Math.min(Math.max(area.height, 1), image.naturalHeight);

    return {
        width,
        height,
        x: Math.min(Math.max(area.x, 0), image.naturalWidth - width),
        y: Math.min(Math.max(area.y, 0), image.naturalHeight - height),
    };
};

export const cropImageFile = async (
    file: File,
    config: ImageUploadConfig,
    cropArea?: CropperAreaData | null,
): Promise<File> => {
    const image = await loadImage(file);
    const { x, y, width, height } = clampCropArea(image, config, cropArea);

    const canvas = document.createElement('canvas');
    canvas.width = config.targetWidth;
    canvas.height = config.targetHeight;

    const context = canvas.getContext('2d');
    if (!context) throw new Error('Przeglądarka nie obsługuje edycji zdjęć.');

    context.drawImage(
        image,
        x,
        y,
        width,
        height,
        0,
        0,
        config.targetWidth,
        config.targetHeight,
    );

    const blob = await canvasToBlob(canvas);
    return new File([blob], config.outputFileName, { type: 'image/webp' });
};
