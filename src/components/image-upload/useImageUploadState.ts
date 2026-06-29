'use client';

import * as React from 'react';

export const useImageUploadState = () => {
    const [files, setFiles] = React.useState<File[]>([]);
    const [imageUrl, setImageUrl] = React.useState<string | null>(null);
    const [dialogOpen, setDialogOpen] = React.useState(false);
    const selectedFile = files[0] ?? null;

    React.useEffect(() => {
        if (!selectedFile) {
            setImageUrl(null);
            return undefined;
        }

        const nextUrl = URL.createObjectURL(selectedFile);
        setImageUrl(nextUrl);
        setDialogOpen(true);

        return () => {
            URL.revokeObjectURL(nextUrl);
        };
    }, [selectedFile]);

    const reset = React.useCallback(() => {
        setDialogOpen(false);
        setFiles([]);
        setImageUrl(null);
    }, []);

    return {
        files,
        setFiles,
        selectedFile,
        imageUrl,
        dialogOpen,
        setDialogOpen,
        reset,
    };
};
