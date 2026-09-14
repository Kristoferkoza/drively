'use client';

import { ImageIcon, X } from 'lucide-react';
import { toast } from 'sonner';

import {
    FileUpload,
    FileUploadDropzone,
    FileUploadItem,
    FileUploadItemDelete,
    FileUploadItemMetadata,
    FileUploadItemPreview,
    FileUploadList,
} from '@/components/ui/file-upload';

import type { ImageUploadConfig } from './image-upload-config';

type ImageDropzoneProps = {
    config: ImageUploadConfig;
    files: File[];
    disabled?: boolean;
    onFilesChange: (files: File[]) => void;
};

export const ImageDropzone = ({
    config,
    files,
    disabled = false,
    onFilesChange,
}: ImageDropzoneProps) => {
    return (
        <FileUpload
            value={files}
            onValueChange={onFilesChange}
            accept={config.accept}
            maxFiles={1}
            maxSize={config.maxSourceFileSize}
            disabled={disabled}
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
                            onClick={() => onFilesChange([])}
                        >
                            <X className="size-4" aria-hidden="true" />
                        </FileUploadItemDelete>
                    </FileUploadItem>
                ))}
            </FileUploadList>
        </FileUpload>
    );
};
