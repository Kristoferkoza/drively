'use client';

import * as React from 'react';

import { Slot as SlotPrimitive } from 'radix-ui';

import { useAsRef } from '@/hooks/use-as-ref';
import { useLazyRef } from '@/hooks/use-lazy-ref';
import { cn } from '@/lib/cn';

const ROOT_NAME = 'FileUpload';
const DROPZONE_NAME = 'FileUploadDropzone';
const LIST_NAME = 'FileUploadList';
const ITEM_NAME = 'FileUploadItem';
const ITEM_PREVIEW_NAME = 'FileUploadItemPreview';
const ITEM_METADATA_NAME = 'FileUploadItemMetadata';
const ITEM_DELETE_NAME = 'FileUploadItemDelete';

function getByteUnitLabel(index: number): string {
    switch (index) {
        case 0:
            return 'B';
        case 1:
            return 'KB';
        case 2:
            return 'MB';
        case 3:
            return 'GB';
        case 4:
            return 'TB';
        default:
            return 'TB';
    }
}

function formatBytes(bytes: number) {
    if (bytes === 0) return '0 B';
    const unitIndex = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), 4);
    const value = (bytes / 1024 ** unitIndex).toFixed(unitIndex ? 1 : 0);
    return `${value} ${getByteUnitLabel(unitIndex)}`;
}

function assignFilesToInput(inputElement: HTMLInputElement, files: File[]) {
    const dataTransfer = new DataTransfer();
    for (const file of files) {
        dataTransfer.items.add(file);
    }

    inputElement.files = dataTransfer.files;
    inputElement.dispatchEvent(new Event('change', { bubbles: true }));
}

interface FileState {
    file: File;
}

interface StoreState {
    files: Map<File, FileState>;
    dragOver: boolean;
    invalid: boolean;
}

type StoreAction =
    | { type: 'ADD_FILES'; files: File[] }
    | { type: 'SET_FILES'; files: File[] }
    | { type: 'REMOVE_FILE'; file: File }
    | { type: 'SET_DRAG_OVER'; dragOver: boolean }
    | { type: 'SET_INVALID'; invalid: boolean }
    | { type: 'CLEAR' };

type Store = {
    getState: () => StoreState;
    dispatch: (action: StoreAction) => void;
    subscribe: (listener: () => void) => () => void;
};

const StoreContext = React.createContext<Store | null>(null);

function useStoreContext(consumerName: string) {
    const context = React.useContext(StoreContext);
    if (!context) {
        throw new Error(
            `\`${consumerName}\` must be used within \`${ROOT_NAME}\``,
        );
    }
    return context;
}

function useStore<T>(selector: (state: StoreState) => T): T {
    const store = useStoreContext('useStore');

    const lastValueRef = useLazyRef<{ value: T; state: StoreState } | null>(
        () => null,
    );

    const getSnapshot = React.useCallback(() => {
        const state = store.getState();
        const prevValue = lastValueRef.current;

        if (prevValue && prevValue.state === state) {
            return prevValue.value;
        }

        const nextValue = selector(state);
        lastValueRef.current = { value: nextValue, state };
        return nextValue;
    }, [store, selector, lastValueRef]);

    return React.useSyncExternalStore(
        store.subscribe,
        getSnapshot,
        getSnapshot,
    );
}

interface FileUploadContextValue {
    inputId: string;
    dropzoneId: string;
    listId: string;
    labelId: string;
    disabled: boolean;
    inputRef: React.RefObject<HTMLInputElement | null>;
    urlCache: WeakMap<File, string>;
}

const FileUploadContext = React.createContext<FileUploadContextValue | null>(
    null,
);

function useFileUploadContext(consumerName: string) {
    const context = React.useContext(FileUploadContext);
    if (!context) {
        throw new Error(
            `\`${consumerName}\` must be used within \`${ROOT_NAME}\``,
        );
    }
    return context;
}

interface FileUploadProps extends Omit<
    React.ComponentProps<'div'>,
    'defaultValue' | 'onChange'
> {
    value?: File[];
    defaultValue?: File[];
    onValueChange?: (files: File[]) => void;
    onAccept?: (files: File[]) => void;
    onFileAccept?: (file: File) => void;
    onFileReject?: (file: File, message: string) => void;
    onFileValidate?: (file: File) => string | null | undefined;
    accept?: string;
    maxFiles?: number;
    maxSize?: number;
    label?: string;
    name?: string;
    asChild?: boolean;
    disabled?: boolean;
    invalid?: boolean;
    multiple?: boolean;
    required?: boolean;
}

const FileUpload = (props: FileUploadProps) => {
    const {
        value,
        defaultValue,
        onValueChange,
        onAccept,
        onFileAccept,
        onFileReject,
        onFileValidate,
        accept,
        maxFiles,
        maxSize,
        label,
        name,
        asChild,
        disabled = false,
        invalid = false,
        multiple = false,
        required = false,
        children,
        className,
        ...rootProps
    } = props;

    const inputId = React.useId();
    const dropzoneId = React.useId();
    const listId = React.useId();
    const labelId = React.useId();

    const listeners = useLazyRef(() => new Set<() => void>()).current;
    const files = useLazyRef<Map<File, FileState>>(() => new Map()).current;
    const urlCache = useLazyRef(() => new WeakMap<File, string>()).current;
    const inputRef = React.useRef<HTMLInputElement>(null);
    const isControlled = value !== undefined;

    const propsRef = useAsRef({
        onValueChange,
        onAccept,
        onFileAccept,
        onFileReject,
        onFileValidate,
    });

    const stateRef = React.useRef<StoreState>({
        files,
        dragOver: false,
        invalid,
    });

    const store = React.useMemo<Store>(() => {
        function reducer(state: StoreState, action: StoreAction): StoreState {
            switch (action.type) {
                case 'ADD_FILES': {
                    for (const file of action.files) {
                        files.set(file, { file });
                    }

                    if (propsRef.current.onValueChange) {
                        const fileList = Array.from(files.values()).map(
                            (fileState) => fileState.file,
                        );
                        propsRef.current.onValueChange(fileList);
                    }
                    return { ...state, files };
                }

                case 'SET_FILES': {
                    const newFileSet = new Set(action.files);
                    for (const existingFile of files.keys()) {
                        if (!newFileSet.has(existingFile)) {
                            files.delete(existingFile);
                        }
                    }

                    for (const file of action.files) {
                        const existingState = files.get(file);
                        if (!existingState) {
                            files.set(file, { file });
                        }
                    }
                    return { ...state, files };
                }

                case 'REMOVE_FILE': {
                    const cachedUrl = urlCache.get(action.file);
                    if (cachedUrl) {
                        URL.revokeObjectURL(cachedUrl);
                        urlCache.delete(action.file);
                    }

                    files.delete(action.file);

                    if (propsRef.current.onValueChange) {
                        const fileList = Array.from(files.values()).map(
                            (fileState) => fileState.file,
                        );
                        propsRef.current.onValueChange(fileList);
                    }
                    return { ...state, files };
                }

                case 'SET_DRAG_OVER': {
                    return { ...state, dragOver: action.dragOver };
                }

                case 'SET_INVALID': {
                    return { ...state, invalid: action.invalid };
                }

                case 'CLEAR': {
                    for (const file of files.keys()) {
                        const cachedUrl = urlCache.get(file);
                        if (cachedUrl) {
                            URL.revokeObjectURL(cachedUrl);
                            urlCache.delete(file);
                        }
                    }

                    files.clear();
                    if (propsRef.current.onValueChange) {
                        propsRef.current.onValueChange([]);
                    }
                    return { ...state, files, invalid: false };
                }

                default:
                    return state;
            }
        }

        return {
            getState: () => stateRef.current,
            dispatch: (action) => {
                stateRef.current = reducer(stateRef.current, action);
                for (const listener of listeners) {
                    listener();
                }
            },
            subscribe: (listener) => {
                listeners.add(listener);
                return () => listeners.delete(listener);
            },
        };
    }, [listeners, files, propsRef, stateRef, urlCache]);

    React.useEffect(() => {
        store.dispatch({ type: 'SET_INVALID', invalid });
    }, [invalid, store]);

    const acceptTypes = React.useMemo(
        () => accept?.split(',').map((t) => t.trim()) ?? null,
        [accept],
    );

    React.useEffect(() => {
        if (isControlled) {
            store.dispatch({ type: 'SET_FILES', files: value });
        } else if (
            defaultValue &&
            defaultValue.length > 0 &&
            !store.getState().files.size
        ) {
            store.dispatch({ type: 'SET_FILES', files: defaultValue });
        }
    }, [value, defaultValue, isControlled, store]);

    React.useEffect(() => {
        return () => {
            for (const file of files.keys()) {
                const cachedUrl = urlCache.get(file);
                if (cachedUrl) {
                    URL.revokeObjectURL(cachedUrl);
                }
            }
        };
    }, [files, urlCache]);

    const onFilesChange = React.useCallback(
        (originalFiles: File[]) => {
            if (disabled) return;

            let filesToProcess = [...originalFiles];
            let invalid = false;

            if (maxFiles) {
                const currentCount = store.getState().files.size;
                const remainingSlotCount = Math.max(0, maxFiles - currentCount);

                if (remainingSlotCount < filesToProcess.length) {
                    const rejectedFiles =
                        filesToProcess.slice(remainingSlotCount);
                    invalid = true;

                    filesToProcess = filesToProcess.slice(
                        0,
                        remainingSlotCount,
                    );

                    for (const file of rejectedFiles) {
                        let rejectionMessage = `Można wybrać maksymalnie ${maxFiles} ${maxFiles === 1 ? 'plik' : 'pliki'}`;

                        if (propsRef.current.onFileValidate) {
                            const validationMessage =
                                propsRef.current.onFileValidate(file);
                            if (validationMessage) {
                                rejectionMessage = validationMessage;
                            }
                        }

                        propsRef.current.onFileReject?.(file, rejectionMessage);
                    }
                }
            }

            const acceptedFiles: File[] = [];
            const rejectedFiles: { file: File; message: string }[] = [];

            for (const file of filesToProcess) {
                let rejected = false;
                let rejectionMessage = '';

                if (propsRef.current.onFileValidate) {
                    const validationMessage =
                        propsRef.current.onFileValidate(file);
                    if (validationMessage) {
                        rejectionMessage = validationMessage;
                        propsRef.current.onFileReject?.(file, rejectionMessage);
                        rejected = true;
                        invalid = true;
                        continue;
                    }
                }

                if (acceptTypes) {
                    const fileType = file.type;
                    const fileExtension = `.${file.name.split('.').pop()}`;

                    if (
                        !acceptTypes.some(
                            (type) =>
                                type === fileType ||
                                type === fileExtension ||
                                (type.includes('/*') &&
                                    fileType.startsWith(
                                        type.replace('/*', '/'),
                                    )),
                        )
                    ) {
                        rejectionMessage = 'Nieobsługiwany format pliku';
                        propsRef.current.onFileReject?.(file, rejectionMessage);
                        rejected = true;
                        invalid = true;
                    }
                }

                if (maxSize && file.size > maxSize) {
                    rejectionMessage = 'Plik jest za duży';
                    propsRef.current.onFileReject?.(file, rejectionMessage);
                    rejected = true;
                    invalid = true;
                }

                if (!rejected) {
                    acceptedFiles.push(file);
                } else {
                    rejectedFiles.push({ file, message: rejectionMessage });
                }
            }

            if (invalid) {
                store.dispatch({ type: 'SET_INVALID', invalid });
                setTimeout(() => {
                    store.dispatch({ type: 'SET_INVALID', invalid: false });
                }, 2000);
            }

            if (acceptedFiles.length > 0) {
                store.dispatch({ type: 'ADD_FILES', files: acceptedFiles });

                if (isControlled && propsRef.current.onValueChange) {
                    const currentFiles = Array.from(
                        store.getState().files.values(),
                    ).map((f) => f.file);
                    propsRef.current.onValueChange([...currentFiles]);
                }

                if (propsRef.current.onAccept) {
                    propsRef.current.onAccept(acceptedFiles);
                }

                for (const file of acceptedFiles) {
                    propsRef.current.onFileAccept?.(file);
                }
            }
        },
        [
            store,
            isControlled,
            propsRef,
            maxFiles,
            acceptTypes,
            maxSize,
            disabled,
        ],
    );

    const onInputChange = React.useCallback(
        (event: React.ChangeEvent<HTMLInputElement>) => {
            const files = Array.from(event.target.files ?? []);
            onFilesChange(files);
            event.target.value = '';
        },
        [onFilesChange],
    );

    const contextValue = React.useMemo<FileUploadContextValue>(
        () => ({
            dropzoneId,
            inputId,
            listId,
            labelId,
            disabled,
            inputRef,
            urlCache,
        }),
        [dropzoneId, inputId, listId, labelId, disabled, urlCache],
    );

    const RootPrimitive = asChild ? SlotPrimitive.Slot : 'div';

    return (
        <StoreContext.Provider value={store}>
            <FileUploadContext.Provider value={contextValue}>
                <RootPrimitive
                    data-disabled={disabled ? '' : undefined}
                    data-slot="file-upload"
                    {...rootProps}
                    className={cn('relative flex flex-col gap-2', className)}
                >
                    {children}
                    <input
                        type="file"
                        id={inputId}
                        aria-labelledby={labelId}
                        aria-describedby={dropzoneId}
                        ref={inputRef}
                        tabIndex={-1}
                        accept={accept}
                        name={name}
                        className="sr-only"
                        disabled={disabled}
                        multiple={multiple}
                        required={required}
                        onChange={onInputChange}
                    />
                    <div id={labelId} className="sr-only">
                        {label ?? 'Wybór pliku'}
                    </div>
                </RootPrimitive>
            </FileUploadContext.Provider>
        </StoreContext.Provider>
    );
};

interface FileUploadDropzoneProps extends React.ComponentProps<'div'> {
    asChild?: boolean;
}

const FileUploadDropzone = (props: FileUploadDropzoneProps) => {
    const {
        asChild,
        className,
        onClick: onClickProp,
        onDragOver: onDragOverProp,
        onDragEnter: onDragEnterProp,
        onDragLeave: onDragLeaveProp,
        onDrop: onDropProp,
        onPaste: onPasteProp,
        onKeyDown: onKeyDownProp,
        ...dropzoneProps
    } = props;

    const context = useFileUploadContext(DROPZONE_NAME);
    const store = useStoreContext(DROPZONE_NAME);
    const dragOver = useStore((state) => state.dragOver);
    const invalid = useStore((state) => state.invalid);

    const propsRef = useAsRef({
        onClick: onClickProp,
        onDragOver: onDragOverProp,
        onDragEnter: onDragEnterProp,
        onDragLeave: onDragLeaveProp,
        onDrop: onDropProp,
        onPaste: onPasteProp,
        onKeyDown: onKeyDownProp,
    });

    const onClick = React.useCallback(
        (event: React.MouseEvent<HTMLDivElement>) => {
            propsRef.current.onClick?.(event);

            if (event.defaultPrevented) return;

            context.inputRef.current?.click();
        },
        [context.inputRef, propsRef],
    );

    const onDragOver = React.useCallback(
        (event: React.DragEvent<HTMLDivElement>) => {
            propsRef.current.onDragOver?.(event);

            if (event.defaultPrevented) return;

            event.preventDefault();
            store.dispatch({ type: 'SET_DRAG_OVER', dragOver: true });
        },
        [store, propsRef],
    );

    const onDragEnter = React.useCallback(
        (event: React.DragEvent<HTMLDivElement>) => {
            propsRef.current.onDragEnter?.(event);

            if (event.defaultPrevented) return;

            event.preventDefault();
            store.dispatch({ type: 'SET_DRAG_OVER', dragOver: true });
        },
        [store, propsRef],
    );

    const onDragLeave = React.useCallback(
        (event: React.DragEvent<HTMLDivElement>) => {
            propsRef.current.onDragLeave?.(event);

            if (event.defaultPrevented) return;

            const relatedTarget = event.relatedTarget;
            if (
                relatedTarget &&
                relatedTarget instanceof Node &&
                event.currentTarget.contains(relatedTarget)
            ) {
                return;
            }

            event.preventDefault();
            store.dispatch({ type: 'SET_DRAG_OVER', dragOver: false });
        },
        [store, propsRef],
    );

    const onDrop = React.useCallback(
        (event: React.DragEvent<HTMLDivElement>) => {
            propsRef.current.onDrop?.(event);

            if (event.defaultPrevented) return;

            event.preventDefault();
            store.dispatch({ type: 'SET_DRAG_OVER', dragOver: false });

            const files = Array.from(event.dataTransfer.files);
            const inputElement = context.inputRef.current;
            if (!inputElement) return;

            assignFilesToInput(inputElement, files);
        },
        [store, context.inputRef, propsRef],
    );

    const onPaste = React.useCallback(
        (event: React.ClipboardEvent<HTMLDivElement>) => {
            propsRef.current.onPaste?.(event);

            if (event.defaultPrevented) return;

            event.preventDefault();
            store.dispatch({ type: 'SET_DRAG_OVER', dragOver: false });

            const items = event.clipboardData?.items;
            if (!items) return;

            const files: File[] = [];
            for (const item of Array.from(items)) {
                if (item.kind === 'file') {
                    const file = item.getAsFile();
                    if (file) {
                        files.push(file);
                    }
                }
            }

            if (files.length === 0) return;

            const inputElement = context.inputRef.current;
            if (!inputElement) return;

            assignFilesToInput(inputElement, files);
        },
        [store, context.inputRef, propsRef],
    );

    const onKeyDown = React.useCallback(
        (event: React.KeyboardEvent<HTMLDivElement>) => {
            propsRef.current.onKeyDown?.(event);

            if (
                !event.defaultPrevented &&
                (event.key === 'Enter' || event.key === ' ')
            ) {
                event.preventDefault();
                context.inputRef.current?.click();
            }
        },
        [context.inputRef, propsRef],
    );

    const DropzonePrimitive = asChild ? SlotPrimitive.Slot : 'div';

    return (
        <DropzonePrimitive
            role="region"
            id={context.dropzoneId}
            aria-controls={`${context.inputId} ${context.listId}`}
            data-disabled={context.disabled ? '' : undefined}
            data-dragging={dragOver ? '' : undefined}
            data-invalid={invalid ? '' : undefined}
            data-slot="file-upload-dropzone"
            tabIndex={context.disabled ? undefined : 0}
            {...dropzoneProps}
            className={cn(
                'hover:bg-accent/30 focus-visible:border-ring/50 data-dragging:border-primary/30 data-invalid:border-destructive data-dragging:bg-accent/30 data-invalid:ring-destructive/20 relative flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-6 transition-colors outline-none select-none data-disabled:pointer-events-none',
                className,
            )}
            onClick={onClick}
            onDragEnter={onDragEnter}
            onDragLeave={onDragLeave}
            onDragOver={onDragOver}
            onDrop={onDrop}
            onKeyDown={onKeyDown}
            onPaste={onPaste}
        />
    );
};

interface FileUploadListProps extends React.ComponentProps<'div'> {
    orientation?: 'horizontal' | 'vertical';
    asChild?: boolean;
    forceMount?: boolean;
}

const FileUploadList = (props: FileUploadListProps) => {
    const {
        className,
        orientation = 'vertical',
        asChild,
        forceMount,
        ...listProps
    } = props;

    const context = useFileUploadContext(LIST_NAME);
    const fileCount = useStore((state) => state.files.size);
    const shouldRender = forceMount || fileCount > 0;

    if (!shouldRender) return null;

    const ListPrimitive = asChild ? SlotPrimitive.Slot : 'div';

    return (
        <ListPrimitive
            role="list"
            id={context.listId}
            data-orientation={orientation}
            data-slot="file-upload-list"
            data-state={shouldRender ? 'active' : 'inactive'}
            {...listProps}
            className={cn(
                'data-[state=inactive]:fade-out-0 data-[state=active]:fade-in-0 data-[state=inactive]:slide-out-to-top-2 data-[state=active]:slide-in-from-top-2 data-[state=active]:animate-in data-[state=inactive]:animate-out flex flex-col gap-2',
                orientation === 'horizontal' &&
                    'flex-row overflow-x-auto p-1.5',
                className,
            )}
        />
    );
};

interface FileUploadItemContextValue {
    id: string;
    fileState: FileState | undefined;
    nameId: string;
    sizeId: string;
    statusId: string;
}

const FileUploadItemContext =
    React.createContext<FileUploadItemContextValue | null>(null);

function useFileUploadItemContext(consumerName: string) {
    const context = React.useContext(FileUploadItemContext);
    if (!context) {
        throw new Error(
            `\`${consumerName}\` must be used within \`${ITEM_NAME}\``,
        );
    }
    return context;
}

interface FileUploadItemProps extends React.ComponentProps<'div'> {
    value: File;
    asChild?: boolean;
}

const FileUploadItem = (props: FileUploadItemProps) => {
    const { value, asChild, className, ...itemProps } = props;

    const id = React.useId();
    const statusId = `${id}-status`;
    const nameId = `${id}-name`;
    const sizeId = `${id}-size`;

    const fileState = useStore((state) => state.files.get(value));
    const fileCount = useStore((state) => state.files.size);
    const fileIndex = useStore((state) => {
        const files = Array.from(state.files.keys());
        return files.indexOf(value) + 1;
    });

    const itemContext = React.useMemo(
        () => ({
            id,
            fileState,
            nameId,
            sizeId,
            statusId,
        }),
        [id, fileState, statusId, nameId, sizeId],
    );

    if (!fileState) return null;

    const ItemPrimitive = asChild ? SlotPrimitive.Slot : 'div';

    return (
        <FileUploadItemContext.Provider value={itemContext}>
            <ItemPrimitive
                role="listitem"
                id={id}
                aria-setsize={fileCount}
                aria-posinset={fileIndex}
                aria-describedby={`${nameId} ${sizeId} ${statusId}`}
                aria-labelledby={nameId}
                data-slot="file-upload-item"
                {...itemProps}
                className={cn(
                    'relative flex items-center gap-2.5 rounded-md border p-3',
                    className,
                )}
            >
                {props.children}
                <span id={statusId} className="sr-only">
                    Plik wybrany
                </span>
            </ItemPrimitive>
        </FileUploadItemContext.Provider>
    );
};

interface FileUploadItemPreviewProps extends React.ComponentProps<'div'> {
    render?: (file: File, fallback: () => React.ReactNode) => React.ReactNode;
    asChild?: boolean;
}

const FileUploadItemPreview = (props: FileUploadItemPreviewProps) => {
    const { render, asChild, children, className, ...previewProps } = props;

    const itemContext = useFileUploadItemContext(ITEM_PREVIEW_NAME);
    const context = useFileUploadContext(ITEM_PREVIEW_NAME);

    const getDefaultRender = React.useCallback(
        (file: File) => {
            if (itemContext.fileState?.file.type.startsWith('image/')) {
                let url = context.urlCache.get(file);
                if (!url) {
                    url = URL.createObjectURL(file);
                    context.urlCache.set(file, url);
                }

                return (
                    // eslint-disable-next-line @next/next/no-img-element -- Object URLs from local file previews cannot be optimized by next/image.
                    <img
                        src={url}
                        alt={file.name}
                        className="size-full object-cover"
                    />
                );
            }

            // Unreachable: the accept list is images only, and validation
            // rejects anything else before a file state exists.
            return null;
        },
        [itemContext.fileState?.file.type, context.urlCache],
    );

    const onPreviewRender = React.useCallback(
        (file: File) => {
            if (render) {
                return render(file, () => getDefaultRender(file));
            }

            return getDefaultRender(file);
        },
        [render, getDefaultRender],
    );

    if (!itemContext.fileState) return null;

    const ItemPreviewPrimitive = asChild ? SlotPrimitive.Slot : 'div';

    return (
        <ItemPreviewPrimitive
            aria-labelledby={itemContext.nameId}
            data-slot="file-upload-preview"
            {...previewProps}
            className={cn(
                'bg-accent/50 relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md border [&>svg]:size-10',
                className,
            )}
        >
            {onPreviewRender(itemContext.fileState.file)}
            {children}
        </ItemPreviewPrimitive>
    );
};

interface FileUploadItemMetadataProps extends React.ComponentProps<'div'> {
    asChild?: boolean;
    size?: 'default' | 'sm';
}

const FileUploadItemMetadata = (props: FileUploadItemMetadataProps) => {
    const {
        asChild,
        size = 'default',
        children,
        className,
        ...metadataProps
    } = props;

    const itemContext = useFileUploadItemContext(ITEM_METADATA_NAME);

    if (!itemContext.fileState) return null;

    const ItemMetadataPrimitive = asChild ? SlotPrimitive.Slot : 'div';

    return (
        <ItemMetadataPrimitive
            data-slot="file-upload-metadata"
            {...metadataProps}
            className={cn('flex min-w-0 flex-1 flex-col', className)}
        >
            {children ?? (
                <>
                    <span
                        id={itemContext.nameId}
                        className={cn(
                            'truncate text-sm font-normal',
                            size === 'sm' &&
                                'text-[13px] leading-snug font-normal',
                        )}
                    >
                        {itemContext.fileState.file.name}
                    </span>
                    <span
                        id={itemContext.sizeId}
                        className={cn(
                            'text-muted-foreground truncate text-xs',
                            size === 'sm' && 'text-[11px] leading-snug',
                        )}
                    >
                        {formatBytes(itemContext.fileState.file.size)}
                    </span>
                </>
            )}
        </ItemMetadataPrimitive>
    );
};
interface FileUploadItemDeleteProps extends React.ComponentProps<'button'> {
    asChild?: boolean;
}

const FileUploadItemDelete = (props: FileUploadItemDeleteProps) => {
    const { asChild, onClick: onClickProp, ...deleteProps } = props;

    const store = useStoreContext(ITEM_DELETE_NAME);
    const itemContext = useFileUploadItemContext(ITEM_DELETE_NAME);

    const onClick = React.useCallback(
        (event: React.MouseEvent<HTMLButtonElement>) => {
            onClickProp?.(event);

            if (!itemContext.fileState || event.defaultPrevented) return;

            store.dispatch({
                type: 'REMOVE_FILE',
                file: itemContext.fileState.file,
            });
        },
        [store, itemContext.fileState, onClickProp],
    );

    if (!itemContext.fileState) return null;

    const ItemDeletePrimitive = asChild ? SlotPrimitive.Slot : 'button';

    return (
        <ItemDeletePrimitive
            type="button"
            aria-controls={itemContext.id}
            aria-describedby={itemContext.nameId}
            data-slot="file-upload-item-delete"
            {...deleteProps}
            onClick={onClick}
        />
    );
};

export {
    FileUpload,
    FileUploadDropzone,
    FileUploadItem,
    FileUploadItemDelete,
    FileUploadItemMetadata,
    FileUploadItemPreview,
    FileUploadList,
};
