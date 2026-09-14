'use client';

import * as React from 'react';

interface ImageUploadState {
    files: File[];
    imageUrl: string | null;
    dialogOpen: boolean;
}

const initialImageUploadState: ImageUploadState = {
    files: [],
    imageUrl: null,
    dialogOpen: false,
};

export const useImageUploadState = () => {
    const imageUrlRef = React.useRef<string | null>(null);
    const [state, setState] = React.useState<ImageUploadState>(
        initialImageUploadState,
    );

    const replaceImageUrl = React.useCallback((file: File | null) => {
        if (imageUrlRef.current) {
            URL.revokeObjectURL(imageUrlRef.current);
        }

        const nextUrl = file ? URL.createObjectURL(file) : null;
        imageUrlRef.current = nextUrl;
        return nextUrl;
    }, []);

    const setFiles = React.useCallback(
        (nextFiles: File[] | ((previousFiles: File[]) => File[])) => {
            setState((previousState) => {
                const files =
                    typeof nextFiles === 'function'
                        ? nextFiles(previousState.files)
                        : nextFiles;
                const selectedFile = files[0] ?? null;
                const imageUrl = replaceImageUrl(selectedFile);

                return {
                    files,
                    imageUrl,
                    dialogOpen: Boolean(selectedFile),
                };
            });
        },
        [replaceImageUrl],
    );

    const setDialogOpen = React.useCallback((dialogOpen: boolean) => {
        setState((previousState) => ({
            ...previousState,
            dialogOpen,
        }));
    }, []);

    const reset = React.useCallback(() => {
        replaceImageUrl(null);
        setState(initialImageUploadState);
    }, [replaceImageUrl]);

    React.useEffect(
        () => () => {
            if (imageUrlRef.current) {
                URL.revokeObjectURL(imageUrlRef.current);
            }
        },
        [],
    );

    const selectedFile = state.files[0] ?? null;

    return {
        files: state.files,
        setFiles,
        selectedFile,
        imageUrl: state.imageUrl,
        dialogOpen: state.dialogOpen,
        setDialogOpen,
        reset,
    };
};
