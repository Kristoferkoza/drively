import type { ImageUploadConfig } from './imageUploadConfig';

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

export const cropImageFile = async (
    file: File,
    config: ImageUploadConfig,
    zoom: number,
): Promise<File> => {
    const image = await loadImage(file);
    const targetRatio = config.targetWidth / config.targetHeight;
    const sourceRatio = image.naturalWidth / image.naturalHeight;

    const baseCropHeight =
        sourceRatio > targetRatio
            ? image.naturalHeight
            : image.naturalWidth / targetRatio;
    const baseCropWidth = baseCropHeight * targetRatio;
    const safeZoom = Math.min(Math.max(zoom, 1), 3);
    const cropWidth = baseCropWidth / safeZoom;
    const cropHeight = baseCropHeight / safeZoom;
    const cropX = (image.naturalWidth - cropWidth) / 2;
    const cropY = (image.naturalHeight - cropHeight) / 2;

    const canvas = document.createElement('canvas');
    canvas.width = config.targetWidth;
    canvas.height = config.targetHeight;

    const context = canvas.getContext('2d');
    if (!context) throw new Error('Przeglądarka nie obsługuje edycji zdjęć.');

    context.drawImage(
        image,
        cropX,
        cropY,
        cropWidth,
        cropHeight,
        0,
        0,
        config.targetWidth,
        config.targetHeight,
    );

    const blob = await canvasToBlob(canvas);
    return new File([blob], config.outputFileName, { type: 'image/webp' });
};
