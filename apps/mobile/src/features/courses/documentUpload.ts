import * as ImagePicker from 'expo-image-picker';

import { ApiError, apiUpload } from '@/lib/api/client';

/**
 * The backend caps a document at 10 MB and accepts PDF, JPG, PNG and WEBP
 * (`CourseDocumentUploadSerializer`). The picker only produces images, so the
 * extension is never in question here; the size is, because a modern phone
 * camera clears 10 MB without trying.
 */
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

/**
 * Quality the picker re-encodes a photo at.
 *
 * The spec left compression open. 0.7 is the answer: a document photographed at
 * full quality is routinely 6-9 MB, which is one bad angle away from the cap,
 * while the text on a PKK or a medical certificate stays perfectly legible.
 * Choosing it here rather than at the cap keeps the learner from discovering
 * the limit through a rejection, and every rejection also costs one of their
 * throttled upload attempts.
 */
const IMAGE_QUALITY = 0.7;

export interface PickedDocument {
    uri: string;
    name: string;
    mimeType: string;
    size: number | null;
}

const fileNameFor = (asset: ImagePicker.ImagePickerAsset): string => {
    if (asset.fileName) return asset.fileName;
    // Android's camera result often has no fileName; the extension has to match
    // the MIME type or the serializer rejects the file on its suffix check.
    const extension = asset.mimeType?.includes('png') ? 'png' : 'jpg';
    return `dokument.${extension}`;
};

const toPickedDocument = (
    asset: ImagePicker.ImagePickerAsset,
): PickedDocument => ({
    uri: asset.uri,
    name: fileNameFor(asset),
    mimeType: asset.mimeType ?? 'image/jpeg',
    size: asset.fileSize ?? null,
});

/** Opens the camera. Returns null when the learner backs out or refuses access. */
export async function captureDocument(): Promise<PickedDocument | null> {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) throw new PermissionDeniedError('camera');

    const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: IMAGE_QUALITY,
    });
    if (result.canceled) return null;
    return result.assets[0] ? toPickedDocument(result.assets[0]) : null;
}

/** Opens the gallery. Returns null when the learner backs out or refuses access. */
export async function pickDocumentFromLibrary(): Promise<PickedDocument | null> {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) throw new PermissionDeniedError('library');

    const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: IMAGE_QUALITY,
    });
    if (result.canceled) return null;
    return result.assets[0] ? toPickedDocument(result.assets[0]) : null;
}

export class PermissionDeniedError extends Error {
    constructor(public readonly source: 'camera' | 'library') {
        super(
            source === 'camera'
                ? 'Bez dostępu do aparatu nie zrobimy zdjęcia dokumentu. Zmienisz to w ustawieniach telefonu.'
                : 'Bez dostępu do zdjęć nie wybierzemy pliku. Zmienisz to w ustawieniach telefonu.',
        );
        this.name = 'PermissionDeniedError';
    }
}

/**
 * Reads the first field error out of a DRF validation response.
 *
 * The upload serializer answers with `{"file": ["Plik dokumentu może mieć
 * maksymalnie 10 MB."]}`, not with `detail`, so the generic client message
 * would swallow the one sentence that tells the learner what went wrong.
 */
export function uploadErrorMessage(error: unknown): string {
    if (error instanceof PermissionDeniedError) return error.message;

    if (error instanceof ApiError) {
        const data = error.data;
        if (data && typeof data === 'object') {
            for (const value of Object.values(
                data as Record<string, unknown>,
            )) {
                if (typeof value === 'string') return value;
                if (Array.isArray(value) && typeof value[0] === 'string') {
                    return value[0];
                }
            }
        }
        return error.message;
    }

    return 'Nie udało się wysłać dokumentu. Spróbuj ponownie.';
}

export function isTooLarge(document: PickedDocument): boolean {
    return document.size !== null && document.size > MAX_UPLOAD_BYTES;
}

export async function uploadCourseDocument({
    courseUuid,
    documentUuid,
    document,
}: {
    courseUuid: string;
    documentUuid: string;
    document: PickedDocument;
}): Promise<void> {
    const form = new FormData();
    // React Native's FormData takes this shape for a file; it is not a Blob.
    form.append('file', {
        uri: document.uri,
        name: document.name,
        type: document.mimeType,
    } as unknown as Blob);

    await apiUpload(
        `/api/v1/schools/my-courses/${courseUuid}/documents/${documentUuid}/upload/`,
        form,
    );
}
