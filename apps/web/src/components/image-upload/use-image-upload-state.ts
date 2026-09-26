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
    // The crop dialog opens on its own, without a trigger Radix could return
    // focus to, so the control the file came from is remembered here.
    const openerRef = React.useRef<HTMLElement | null>(null);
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
            const active = document.activeElement;
            if (active instanceof HTMLElement && active !== document.body) {
                openerRef.current = active;
            }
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
        openerRef,
    };
};
