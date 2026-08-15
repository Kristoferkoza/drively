'use client';

import * as React from 'react';

import { cva } from 'class-variance-authority';

import { useAsRef } from '@/hooks/use-as-ref';
import { useIsomorphicLayoutEffect } from '@/hooks/use-isomorphic-layout-effect';
import { useLazyRef } from '@/hooks/use-lazy-ref';
import { cn } from '@/lib/cn';

const ROOT_NAME = 'Cropper';
const ROOT_IMPL_NAME = 'CropperImpl';
const IMAGE_NAME = 'CropperImage';
const AREA_NAME = 'CropperArea';

interface Point {
    x: number;
    y: number;
}

interface GestureEvent extends UIEvent {
    scale: number;
    clientX: number;
    clientY: number;
}

interface Size {
    width: number;
    height: number;
}

interface Area {
    width: number;
    height: number;
    x: number;
    y: number;
}

interface MediaSize {
    width: number;
    height: number;
    naturalWidth: number;
    naturalHeight: number;
}

type Shape = 'rectangle' | 'circle';
type ObjectFit = 'contain' | 'cover' | 'horizontal-cover' | 'vertical-cover';

type DivProps = Omit<React.ComponentProps<'div'>, 'ref'>;

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const KEYBOARD_STEP = 1;

function clamp(value: number, min: number, max: number): number {
    return Math.min(Math.max(value, min), max);
}

function getDistanceBetweenPoints(pointA: Point, pointB: Point): number {
    return Math.sqrt((pointA.y - pointB.y) ** 2 + (pointA.x - pointB.x) ** 2);
}

function getCenter(a: Point, b: Point): Point {
    return {
        x: (b.x + a.x) * 0.5,
        y: (b.y + a.y) * 0.5,
    };
}

function getCropSize(
    mediaWidth: number,
    mediaHeight: number,
    contentWidth: number,
    contentHeight: number,
    aspect: number,
): Size {
    const fittingWidth = Math.min(mediaWidth, contentWidth);
    const fittingHeight = Math.min(mediaHeight, contentHeight);

    return fittingWidth > fittingHeight * aspect
        ? { width: fittingHeight * aspect, height: fittingHeight }
        : { width: fittingWidth, height: fittingWidth / aspect };
}

function onPositionClamp(
    position: Point,
    mediaSize: Size,
    cropSize: Size,
    zoom: number,
): Point {
    const maxPositionX = mediaSize.width * zoom * 0.5 - cropSize.width * 0.5;
    const maxPositionY = mediaSize.height * zoom * 0.5 - cropSize.height * 0.5;

    return {
        x: clamp(position.x, -maxPositionX, maxPositionX),
        y: clamp(position.y, -maxPositionY, maxPositionY),
    };
}

function getCroppedArea(
    crop: Point,
    mediaSize: MediaSize,
    cropSize: Size,
    aspect: number,
    zoom: number,
): { croppedAreaPercentages: Area; croppedAreaPixels: Area } {
    const { width, height, naturalWidth, naturalHeight } = mediaSize;

    const croppedAreaPercentages: Area = {
        x: clamp(
            (((width - cropSize.width / zoom) / 2 - crop.x / zoom) / width) *
                100,
            0,
            100,
        ),
        y: clamp(
            (((height - cropSize.height / zoom) / 2 - crop.y / zoom) / height) *
                100,
            0,
            100,
        ),
        width: clamp(((cropSize.width / width) * 100) / zoom, 0, 100),
        height: clamp(((cropSize.height / height) * 100) / zoom, 0, 100),
    };

    const widthInPixels = Math.round(
        clamp(
            (croppedAreaPercentages.width * naturalWidth) / 100,
            0,
            naturalWidth,
        ),
    );
    const heightInPixels = Math.round(
        clamp(
            (croppedAreaPercentages.height * naturalHeight) / 100,
            0,
            naturalHeight,
        ),
    );
    const isImageWiderThanHigh = naturalWidth >= naturalHeight * aspect;

    const sizePixels: Size = isImageWiderThanHigh
        ? {
              width: Math.round(heightInPixels * aspect),
              height: heightInPixels,
          }
        : {
              width: widthInPixels,
              height: Math.round(widthInPixels / aspect),
          };

    const croppedAreaPixels: Area = {
        ...sizePixels,
        x: Math.round(
            clamp(
                (croppedAreaPercentages.x * naturalWidth) / 100,
                0,
                naturalWidth - sizePixels.width,
            ),
        ),
        y: Math.round(
            clamp(
                (croppedAreaPercentages.y * naturalHeight) / 100,
                0,
                naturalHeight - sizePixels.height,
            ),
        ),
    };

    return { croppedAreaPercentages, croppedAreaPixels };
}

interface StoreState {
    crop: Point;
    zoom: number;
    mediaSize: MediaSize | null;
    cropSize: Size | null;
    isDragging: boolean;
    isWheelZooming: boolean;
}

interface Store {
    subscribe: (callback: () => void) => () => void;
    getState: () => StoreState;
    setState: <K extends keyof StoreState>(
        key: K,
        value: StoreState[K],
    ) => void;
    notify: () => void;
    batch: (fn: () => void) => void;
}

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

    const getSnapshot = React.useCallback(
        () => selector(store.getState()),
        [store, selector],
    );

    return React.useSyncExternalStore(
        store.subscribe,
        getSnapshot,
        getSnapshot,
    );
}

type RootElement = HTMLDivElement;

interface CropperContextValue {
    aspectRatio: number;
    zoomSpeed: number;
    shape: Shape;
    objectFit: ObjectFit;
    rootRef: React.RefObject<RootElement | null>;
    withGrid: boolean;
}

const CropperContext = React.createContext<CropperContextValue | null>(null);

function useCropperContext(consumerName: string) {
    const context = React.useContext(CropperContext);
    if (!context) {
        throw new Error(
            `\`${consumerName}\` must be used within \`${ROOT_NAME}\``,
        );
    }
    return context;
}

interface CropperProps extends DivProps {
    crop?: Point;
    zoom?: number;
    zoomSpeed?: number;
    aspectRatio?: number;
    shape?: Shape;
    objectFit?: ObjectFit;
    withGrid?: boolean;
    onCropChange?: (crop: Point) => void;
    onCropAreaChange?: (croppedArea: Area, croppedAreaPixels: Area) => void;
    onCropComplete?: (croppedArea: Area, croppedAreaPixels: Area) => void;
    onZoomChange?: (zoom: number) => void;
}

const Cropper = (props: CropperProps) => {
    const {
        crop = { x: 0, y: 0 },
        zoom = 1,
        zoomSpeed = 1,
        aspectRatio = 4 / 3,
        shape = 'rectangle',
        objectFit = 'contain',
        withGrid = false,
        onCropChange,
        onCropAreaChange,
        onCropComplete,
        onZoomChange,
        className,
        ...rootProps
    } = props;

    const listenersRef = useLazyRef(() => new Set<() => void>());
    const stateRef = useLazyRef<StoreState>(() => ({
        crop,
        zoom,
        mediaSize: null,
        cropSize: null,
        isDragging: false,
        isWheelZooming: false,
    }));

    const propsRef = useAsRef({
        onCropChange,
        onCropAreaChange,
        onCropComplete,
        onZoomChange,
    });

    const rootRef = React.useRef<RootElement | null>(null);
    const isBatchingRef = React.useRef(false);
    const cropAreaChangeRafRef = React.useRef<number | null>(null);

    const store = React.useMemo<Store>(() => {
        function notifyCropAreaChange() {
            if (cropAreaChangeRafRef.current != null) return;
            cropAreaChangeRafRef.current = requestAnimationFrame(() => {
                cropAreaChangeRafRef.current = null;
                const s = stateRef.current;
                if (
                    s?.mediaSize &&
                    s.cropSize &&
                    propsRef.current.onCropAreaChange
                ) {
                    const { croppedAreaPercentages, croppedAreaPixels } =
                        getCroppedArea(
                            s.crop,
                            s.mediaSize,
                            s.cropSize,
                            aspectRatio,
                            s.zoom,
                        );
                    propsRef.current.onCropAreaChange(
                        croppedAreaPercentages,
                        croppedAreaPixels,
                    );
                }
            });
        }

        return {
            subscribe: (cb) => {
                listenersRef.current.add(cb);
                return () => listenersRef.current.delete(cb);
            },
            getState: () => stateRef.current,
            setState: (key, value) => {
                let shouldNotifyCropAreaChange = false;

                switch (key) {
                    case 'crop': {
                        const nextValue = value as Point;
                        if (Object.is(stateRef.current.crop, nextValue)) return;

                        stateRef.current.crop = nextValue;
                        propsRef.current.onCropChange?.(nextValue);
                        shouldNotifyCropAreaChange = true;
                        break;
                    }

                    case 'zoom': {
                        const nextValue = value as number;
                        if (Object.is(stateRef.current.zoom, nextValue)) return;

                        stateRef.current.zoom = nextValue;
                        propsRef.current.onZoomChange?.(nextValue);
                        shouldNotifyCropAreaChange = true;
                        break;
                    }

                    case 'cropSize': {
                        const nextValue = value as Size | null;
                        if (Object.is(stateRef.current.cropSize, nextValue)) {
                            return;
                        }

                        stateRef.current.cropSize = nextValue;
                        shouldNotifyCropAreaChange = true;
                        break;
                    }

                    case 'mediaSize': {
                        const nextValue = value as MediaSize | null;
                        if (Object.is(stateRef.current.mediaSize, nextValue)) {
                            return;
                        }

                        stateRef.current.mediaSize = nextValue;
                        shouldNotifyCropAreaChange = true;
                        break;
                    }

                    case 'isDragging': {
                        const nextValue = value as boolean;
                        if (Object.is(stateRef.current.isDragging, nextValue)) {
                            return;
                        }

                        stateRef.current.isDragging = nextValue;
                        if (!nextValue) {
                            const currentState = stateRef.current;
                            if (
                                currentState.mediaSize &&
                                currentState.cropSize &&
                                propsRef.current.onCropComplete
                            ) {
                                const {
                                    croppedAreaPercentages,
                                    croppedAreaPixels,
                                } = getCroppedArea(
                                    currentState.crop,
                                    currentState.mediaSize,
                                    currentState.cropSize,
                                    aspectRatio,
                                    currentState.zoom,
                                );
                                propsRef.current.onCropComplete(
                                    croppedAreaPercentages,
                                    croppedAreaPixels,
                                );
                            }
                        }
                        break;
                    }

                    case 'isWheelZooming': {
                        const nextValue = value as boolean;
                        if (
                            Object.is(
                                stateRef.current.isWheelZooming,
                                nextValue,
                            )
                        ) {
                            return;
                        }

                        stateRef.current.isWheelZooming = nextValue;
                        break;
                    }
                }

                if (
                    shouldNotifyCropAreaChange &&
                    propsRef.current.onCropAreaChange
                ) {
                    notifyCropAreaChange();
                }

                if (!isBatchingRef.current) {
                    store.notify();
                }
            },
            notify: () => {
                for (const cb of listenersRef.current) {
                    cb();
                }
            },
            batch: (fn: () => void) => {
                if (isBatchingRef.current) {
                    fn();
                    return;
                }
                isBatchingRef.current = true;
                try {
                    fn();
                } finally {
                    isBatchingRef.current = false;
                    store.notify();
                }
            },
        };
    }, [
        listenersRef,
        stateRef,
        propsRef,
        aspectRatio,
        isBatchingRef,
        cropAreaChangeRafRef,
    ]);

    useIsomorphicLayoutEffect(() => {
        const updates: Partial<StoreState> = {};
        let hasUpdates = false;
        let shouldRecompute = false;

        if (crop !== undefined) {
            const currentState = store.getState();
            if (!Object.is(currentState.crop, crop)) {
                updates.crop = crop;
                hasUpdates = true;
            }
        }

        if (zoom !== undefined) {
            const currentState = store.getState();
            if (currentState.zoom !== zoom) {
                updates.zoom = zoom;
                hasUpdates = true;
                shouldRecompute = true;
            }
        }

        if (hasUpdates) {
            store.batch(() => {
                Object.entries(updates).forEach(([key, value]) => {
                    store.setState(key as keyof StoreState, value);
                });
            });

            if (shouldRecompute && rootRef.current) {
                requestAnimationFrame(() => {
                    const currentState = store.getState();
                    if (currentState.cropSize && currentState.mediaSize) {
                        const newPosition = onPositionClamp(
                            currentState.crop,
                            currentState.mediaSize,
                            currentState.cropSize,
                            currentState.zoom,
                        );

                        if (
                            Math.abs(newPosition.x - currentState.crop.x) >
                                0.001 ||
                            Math.abs(newPosition.y - currentState.crop.y) >
                                0.001
                        ) {
                            store.setState('crop', newPosition);
                        }
                    }
                });
            }
        }
    }, [crop, zoom, store]);

    const contextValue = React.useMemo<CropperContextValue>(
        () => ({
            zoomSpeed,
            aspectRatio,
            shape,
            objectFit,
            withGrid,
            rootRef,
        }),
        [zoomSpeed, aspectRatio, shape, objectFit, withGrid],
    );

    return (
        <StoreContext.Provider value={store}>
            <CropperContext.Provider value={contextValue}>
                <div
                    data-slot="cropper-wrapper"
                    className={cn(
                        'relative size-full overflow-hidden',
                        className,
                    )}
                >
                    <CropperImpl {...rootProps} />
                </div>
            </CropperContext.Provider>
        </StoreContext.Provider>
    );
};

const CropperImpl = (props: DivProps) => {
    const {
        onKeyUp: onKeyUpProp,
        onKeyDown: onKeyDownProp,
        onMouseDown: onMouseDownProp,
        onTouchStart: onTouchStartProp,
        className,
        ...rootImplProps
    } = props;

    const context = useCropperContext(ROOT_IMPL_NAME);
    const store = useStoreContext(ROOT_IMPL_NAME);
    const crop = useStore((state) => state.crop);
    const zoom = useStore((state) => state.zoom);
    const mediaSize = useStore((state) => state.mediaSize);
    const cropSize = useStore((state) => state.cropSize);

    const propsRef = useAsRef({
        onKeyUp: onKeyUpProp,
        onKeyDown: onKeyDownProp,
        onMouseDown: onMouseDownProp,
        onTouchStart: onTouchStartProp,
    });

    const dragStartPositionRef = React.useRef<Point>({ x: 0, y: 0 });
    const dragStartCropRef = React.useRef<Point>({ x: 0, y: 0 });
    const contentPositionRef = React.useRef<Point>({ x: 0, y: 0 });
    const lastPinchDistanceRef = React.useRef(0);
    const rafDragTimeoutRef = React.useRef<number | null>(null);
    const rafPinchTimeoutRef = React.useRef<number | null>(null);
    const wheelTimerRef = React.useRef<number | null>(null);
    const isTouchingRef = React.useRef(false);
    const gestureZoomStartRef = React.useRef(0);

    const onRefsCleanup = React.useCallback(() => {
        if (rafDragTimeoutRef.current) {
            cancelAnimationFrame(rafDragTimeoutRef.current);
            rafDragTimeoutRef.current = null;
        }
        if (rafPinchTimeoutRef.current) {
            cancelAnimationFrame(rafPinchTimeoutRef.current);
            rafPinchTimeoutRef.current = null;
        }
        if (wheelTimerRef.current) {
            clearTimeout(wheelTimerRef.current);
            wheelTimerRef.current = null;
        }
        isTouchingRef.current = false;
    }, []);

    const getMousePoint = React.useCallback(
        (event: MouseEvent | React.MouseEvent) => ({
            x: Number(event.clientX),
            y: Number(event.clientY),
        }),
        [],
    );

    const getTouchPoint = React.useCallback(
        (touch: Touch | React.Touch) => ({
            x: Number(touch.clientX),
            y: Number(touch.clientY),
        }),
        [],
    );

    const onContentPositionChange = React.useCallback(() => {
        if (context.rootRef?.current) {
            const bounds = context.rootRef.current.getBoundingClientRect();
            contentPositionRef.current = { x: bounds.left, y: bounds.top };
        }
    }, [context.rootRef]);

    const getPointOnContent = React.useCallback(
        ({ x, y }: Point, contentTopLeft: Point): Point => {
            if (!context.rootRef?.current) {
                return { x: 0, y: 0 };
            }
            const contentRect = context.rootRef.current.getBoundingClientRect();
            return {
                x: contentRect.width / 2 - (x - contentTopLeft.x),
                y: contentRect.height / 2 - (y - contentTopLeft.y),
            };
        },
        [context.rootRef],
    );

    const getPointOnMedia = React.useCallback(
        ({ x, y }: Point) => {
            return {
                x: (x + crop.x) / zoom,
                y: (y + crop.y) / zoom,
            };
        },
        [crop, zoom],
    );

    const recomputeCropPosition = React.useCallback(() => {
        if (!cropSize || !mediaSize) return;

        const newPosition = onPositionClamp(crop, mediaSize, cropSize, zoom);

        if (
            Math.abs(newPosition.x - crop.x) > 0.001 ||
            Math.abs(newPosition.y - crop.y) > 0.001
        ) {
            store.setState('crop', newPosition);
        }
    }, [cropSize, mediaSize, crop, zoom, store]);

    const onZoomChange = React.useCallback(
        (newZoom: number, point: Point, shouldUpdatePosition = true) => {
            if (!cropSize || !mediaSize) return;

            const clampedZoom = clamp(newZoom, MIN_ZOOM, MAX_ZOOM);

            store.batch(() => {
                if (shouldUpdatePosition) {
                    const zoomPoint = getPointOnContent(
                        point,
                        contentPositionRef.current,
                    );
                    const zoomTarget = getPointOnMedia(zoomPoint);
                    const requestedPosition = {
                        x: zoomTarget.x * clampedZoom - zoomPoint.x,
                        y: zoomTarget.y * clampedZoom - zoomPoint.y,
                    };

                    const newPosition = onPositionClamp(
                        requestedPosition,
                        mediaSize,
                        cropSize,
                        clampedZoom,
                    );

                    store.setState('crop', newPosition);
                }
                store.setState('zoom', clampedZoom);
            });

            requestAnimationFrame(() => {
                recomputeCropPosition();
            });
        },
        [
            cropSize,
            mediaSize,
            getPointOnContent,
            getPointOnMedia,
            store,
            recomputeCropPosition,
        ],
    );

    const onDragStart = React.useCallback(
        ({ x, y }: Point) => {
            dragStartPositionRef.current = { x, y };
            dragStartCropRef.current = { ...crop };
            store.setState('isDragging', true);
        },
        [crop, store],
    );

    const onDrag = React.useCallback(
        ({ x, y }: Point) => {
            if (rafDragTimeoutRef.current) {
                cancelAnimationFrame(rafDragTimeoutRef.current);
            }

            rafDragTimeoutRef.current = requestAnimationFrame(() => {
                if (!cropSize || !mediaSize) return;
                if (x === undefined || y === undefined) return;

                const offsetX = x - dragStartPositionRef.current.x;
                const offsetY = y - dragStartPositionRef.current.y;

                if (Math.abs(offsetX) < 2 && Math.abs(offsetY) < 2) {
                    return;
                }

                const requestedPosition = {
                    x: dragStartCropRef.current.x + offsetX,
                    y: dragStartCropRef.current.y + offsetY,
                };

                const newPosition = onPositionClamp(
                    requestedPosition,
                    mediaSize,
                    cropSize,
                    zoom,
                );

                const currentCrop = store.getState().crop;
                if (
                    Math.abs(newPosition.x - currentCrop.x) > 1 ||
                    Math.abs(newPosition.y - currentCrop.y) > 1
                ) {
                    store.setState('crop', newPosition);
                }
            });
        },
        [cropSize, mediaSize, zoom, store],
    );

    const onMouseMove = React.useCallback(
        (event: MouseEvent) => onDrag(getMousePoint(event)),
        [getMousePoint, onDrag],
    );

    const onTouchMove = React.useCallback(
        (event: TouchEvent) => {
            event.preventDefault();
            if (event.touches.length === 2) {
                const [firstTouch, secondTouch] = event.touches ?? [];
                if (firstTouch && secondTouch) {
                    const pointA = getTouchPoint(firstTouch);
                    const pointB = getTouchPoint(secondTouch);
                    const center = getCenter(pointA, pointB);
                    onDrag(center);

                    if (rafPinchTimeoutRef.current) {
                        cancelAnimationFrame(rafPinchTimeoutRef.current);
                    }

                    rafPinchTimeoutRef.current = requestAnimationFrame(() => {
                        const distance = getDistanceBetweenPoints(
                            pointA,
                            pointB,
                        );
                        const distanceRatio =
                            distance / lastPinchDistanceRef.current;

                        if (Math.abs(distanceRatio - 1) > 0.01) {
                            const newZoom = zoom * distanceRatio;
                            onZoomChange(newZoom, center, false);
                            lastPinchDistanceRef.current = distance;
                        }
                    });
                }
            } else if (event.touches.length === 1) {
                const firstTouch = event.touches[0];
                if (firstTouch) {
                    onDrag(getTouchPoint(firstTouch));
                }
            }
        },
        [getTouchPoint, onDrag, zoom, onZoomChange],
    );

    const onGestureEndRef = React.useRef<EventListener | null>(null);
    const onDragStoppedRef = React.useRef<(() => void) | null>(null);

    const onGestureChange = React.useCallback(
        (event: GestureEvent) => {
            event.preventDefault();
            if (isTouchingRef.current) {
                return;
            }

            const point = {
                x: Number(event.clientX),
                y: Number(event.clientY),
            };
            const newZoom = gestureZoomStartRef.current - 1 + event.scale;
            onZoomChange(newZoom, point, true);
        },
        [onZoomChange],
    );

    const onGestureEnd = React.useCallback(() => {
        document.removeEventListener(
            'gesturechange',
            onGestureChange as EventListener,
        );
        if (onGestureEndRef.current) {
            document.removeEventListener('gestureend', onGestureEndRef.current);
        }
    }, [onGestureChange]);

    useIsomorphicLayoutEffect(() => {
        onGestureEndRef.current = onGestureEnd;
    }, [onGestureEnd]);

    const onGestureStart = React.useCallback(
        (event: GestureEvent) => {
            event.preventDefault();
            document.addEventListener(
                'gesturechange',
                onGestureChange as EventListener,
            );
            document.addEventListener('gestureend', onGestureEnd);
            gestureZoomStartRef.current = zoom;
        },
        [zoom, onGestureChange, onGestureEnd],
    );

    const onSafariZoomPrevent = React.useCallback(
        (event: Event) => event.preventDefault(),
        [],
    );

    const onEventsCleanup = React.useCallback(() => {
        document.removeEventListener('mousemove', onMouseMove);
        document.removeEventListener('touchmove', onTouchMove);
        document.removeEventListener(
            'gesturechange',
            onGestureChange as EventListener,
        );
        document.removeEventListener('gestureend', onGestureEnd);
    }, [onMouseMove, onTouchMove, onGestureChange, onGestureEnd]);

    const onDragStopped = React.useCallback(() => {
        isTouchingRef.current = false;
        store.setState('isDragging', false);
        onRefsCleanup();
        if (onDragStoppedRef.current) {
            document.removeEventListener('mouseup', onDragStoppedRef.current);
            document.removeEventListener('touchend', onDragStoppedRef.current);
        }
        onEventsCleanup();
    }, [store, onEventsCleanup, onRefsCleanup]);

    useIsomorphicLayoutEffect(() => {
        onDragStoppedRef.current = onDragStopped;
    }, [onDragStopped]);

    // A wheel event reports lines or pages on some devices, so the vertical
    // delta is scaled to pixels before it becomes a zoom step.
    const getWheelDeltaY = React.useCallback((event: WheelEvent) => {
        if (event.deltaMode === 1) return event.deltaY * 16;
        if (event.deltaMode === 2) return event.deltaY * 400;
        return event.deltaY;
    }, []);

    const onWheelZoom = React.useCallback(
        (event: WheelEvent) => {
            event.preventDefault();
            const point = getMousePoint(event);
            const deltaY = getWheelDeltaY(event);
            const newZoom = zoom - (deltaY * context.zoomSpeed) / 200;
            onZoomChange(newZoom, point, true);

            store.batch(() => {
                const currentState = store.getState();
                if (!currentState.isWheelZooming) {
                    store.setState('isWheelZooming', true);
                }
                if (!currentState.isDragging) {
                    store.setState('isDragging', true);
                }
            });

            if (wheelTimerRef.current) {
                clearTimeout(wheelTimerRef.current);
            }
            wheelTimerRef.current = window.setTimeout(() => {
                store.batch(() => {
                    store.setState('isWheelZooming', false);
                    store.setState('isDragging', false);
                });
            }, 250);
        },
        [
            getMousePoint,
            zoom,
            context.zoomSpeed,
            onZoomChange,
            getWheelDeltaY,
            store,
        ],
    );

    const onKeyUp = React.useCallback(
        (event: React.KeyboardEvent<RootElement>) => {
            propsRef.current.onKeyUp?.(event);
            if (event.defaultPrevented) return;

            const arrowKeys = new Set([
                'ArrowUp',
                'ArrowDown',
                'ArrowLeft',
                'ArrowRight',
            ]);

            if (arrowKeys.has(event.key)) {
                event.preventDefault();
                store.setState('isDragging', false);
            }
        },
        [propsRef, store],
    );

    const onKeyDown = React.useCallback(
        (event: React.KeyboardEvent<RootElement>) => {
            propsRef.current.onKeyDown?.(event);
            if (event.defaultPrevented || !cropSize || !mediaSize) return;

            let step = KEYBOARD_STEP;
            if (event.shiftKey) {
                step *= 0.2;
            }

            const keyCallbacks: Record<string, () => Point> = {
                ArrowUp: () => ({ ...crop, y: crop.y - step }),
                ArrowDown: () => ({ ...crop, y: crop.y + step }),
                ArrowLeft: () => ({ ...crop, x: crop.x - step }),
                ArrowRight: () => ({ ...crop, x: crop.x + step }),
            } as const;

            const callback = keyCallbacks[event.key];
            if (!callback) return;

            event.preventDefault();

            const newCrop = onPositionClamp(
                callback(),
                mediaSize,
                cropSize,
                zoom,
            );

            if (!event.repeat) {
                store.setState('isDragging', true);
            }

            store.setState('crop', newCrop);
        },
        [propsRef, cropSize, mediaSize, crop, zoom, store],
    );

    const onMouseDown = React.useCallback(
        (event: React.MouseEvent<RootElement>) => {
            propsRef.current.onMouseDown?.(event);
            if (event.defaultPrevented) return;

            event.preventDefault();
            document.addEventListener('mousemove', onMouseMove);
            document.addEventListener('mouseup', onDragStopped);
            onContentPositionChange();
            onDragStart(getMousePoint(event));
        },
        [
            propsRef,
            getMousePoint,
            onDragStart,
            onDragStopped,
            onMouseMove,
            onContentPositionChange,
        ],
    );

    const onTouchStart = React.useCallback(
        (event: React.TouchEvent<RootElement>) => {
            propsRef.current.onTouchStart?.(event);
            if (event.defaultPrevented) return;

            isTouchingRef.current = true;
            document.addEventListener('touchmove', onTouchMove, {
                passive: false,
            });
            document.addEventListener('touchend', onDragStopped);
            onContentPositionChange();

            if (event.touches.length === 2) {
                const [firstTouch, secondTouch] = event.touches
                    ? Array.from(event.touches)
                    : [];
                if (firstTouch && secondTouch) {
                    const pointA = getTouchPoint(firstTouch);
                    const pointB = getTouchPoint(secondTouch);
                    lastPinchDistanceRef.current = getDistanceBetweenPoints(
                        pointA,
                        pointB,
                    );
                    onDragStart(getCenter(pointA, pointB));
                }
            } else if (event.touches.length === 1) {
                const firstTouch = event.touches[0];
                if (firstTouch) {
                    onDragStart(getTouchPoint(firstTouch));
                }
            }
        },
        [
            propsRef,
            onDragStopped,
            onTouchMove,
            onContentPositionChange,
            getTouchPoint,
            onDragStart,
        ],
    );

    React.useEffect(() => {
        const content = context.rootRef?.current;
        if (!content) return;

        content.addEventListener('wheel', onWheelZoom, { passive: false });

        content.addEventListener('gesturestart', onSafariZoomPrevent);
        content.addEventListener(
            'gesturestart',
            onGestureStart as EventListener,
        );

        return () => {
            content.removeEventListener('wheel', onWheelZoom);
            content.removeEventListener('gesturestart', onSafariZoomPrevent);
            content.removeEventListener(
                'gesturestart',
                onGestureStart as EventListener,
            );
            onRefsCleanup();
        };
    }, [
        context,
        onWheelZoom,
        onRefsCleanup,
        onSafariZoomPrevent,
        onGestureStart,
    ]);

    React.useEffect(() => onRefsCleanup, [onRefsCleanup]);

    return (
        <div
            data-slot="cropper"
            tabIndex={0}
            {...rootImplProps}
            // eslint-disable-next-line react-hooks/refs -- the container element is shared through context so the image can measure it; nothing reads `.current` while rendering.
            ref={context.rootRef}
            className={cn(
                'absolute inset-0 flex cursor-move touch-none items-center justify-center overflow-hidden outline-none select-none',
                className,
            )}
            onKeyUp={onKeyUp}
            onKeyDown={onKeyDown}
            onMouseDown={onMouseDown}
            onTouchStart={onTouchStart}
        />
    );
};

const cropperMediaVariants = cva('will-change-transform', {
    variants: {
        objectFit: {
            contain: 'absolute inset-0 m-auto max-h-full max-w-full',
            cover: 'h-auto w-full',
            'horizontal-cover': 'h-auto w-full',
            'vertical-cover': 'h-full w-auto',
        },
    },
    defaultVariants: {
        objectFit: 'contain',
    },
});

interface UseImageComputationProps {
    imageRef: React.RefObject<HTMLImageElement | null>;
    context: CropperContextValue;
    store: Store;
}

function useImageComputation({
    imageRef,
    context,
    store,
}: UseImageComputationProps) {
    const computeSizes = () => {
        const media = imageRef.current;
        const content = context.rootRef?.current;
        if (!media || !content) return;

        const contentRect = content.getBoundingClientRect();
        const containerAspect = contentRect.width / contentRect.height;
        const { naturalWidth, naturalHeight } = media;
        const isScaledDown =
            media.offsetWidth < naturalWidth ||
            media.offsetHeight < naturalHeight;
        const mediaAspect = naturalWidth / naturalHeight;

        let renderedMediaSize: Size;

        if (isScaledDown) {
            const objectFitCallbacks = {
                contain: () =>
                    containerAspect > mediaAspect
                        ? {
                              width: contentRect.height * mediaAspect,
                              height: contentRect.height,
                          }
                        : {
                              width: contentRect.width,
                              height: contentRect.width / mediaAspect,
                          },
                'horizontal-cover': () => ({
                    width: contentRect.width,
                    height: contentRect.width / mediaAspect,
                }),
                'vertical-cover': () => ({
                    width: contentRect.height * mediaAspect,
                    height: contentRect.height,
                }),
                cover: () =>
                    containerAspect < mediaAspect
                        ? {
                              width: contentRect.width,
                              height: contentRect.width / mediaAspect,
                          }
                        : {
                              width: contentRect.height * mediaAspect,
                              height: contentRect.height,
                          },
            } as const;

            const callback = objectFitCallbacks[context.objectFit];
            renderedMediaSize = callback
                ? callback()
                : containerAspect > mediaAspect
                  ? {
                        width: contentRect.height * mediaAspect,
                        height: contentRect.height,
                    }
                  : {
                        width: contentRect.width,
                        height: contentRect.width / mediaAspect,
                    };
        } else {
            renderedMediaSize = {
                width: media.offsetWidth,
                height: media.offsetHeight,
            };
        }

        const mediaSize: MediaSize = {
            ...renderedMediaSize,
            naturalWidth,
            naturalHeight,
        };

        store.setState('mediaSize', mediaSize);

        const cropSize = getCropSize(
            mediaSize.width,
            mediaSize.height,
            contentRect.width,
            contentRect.height,
            context.aspectRatio,
        );

        store.setState('cropSize', cropSize);

        requestAnimationFrame(() => {
            const currentState = store.getState();
            if (currentState.cropSize && currentState.mediaSize) {
                const newPosition = onPositionClamp(
                    currentState.crop,
                    currentState.mediaSize,
                    currentState.cropSize,
                    currentState.zoom,
                );

                if (
                    Math.abs(newPosition.x - currentState.crop.x) > 0.001 ||
                    Math.abs(newPosition.y - currentState.crop.y) > 0.001
                ) {
                    store.setState('crop', newPosition);
                }
            }
        });

        return { mediaSize, cropSize };
    };

    return { computeSizes };
}

type CropperImageProps = Omit<React.ComponentProps<'img'>, 'ref'>;

const CropperImage = (props: CropperImageProps) => {
    const { className, style, onLoad, ...imageProps } = props;

    const context = useCropperContext(IMAGE_NAME);
    const store = useStoreContext(IMAGE_NAME);
    const crop = useStore((state) => state.crop);
    const zoom = useStore((state) => state.zoom);

    const imageRef = React.useRef<HTMLImageElement>(null);

    const { computeSizes } = useImageComputation({ imageRef, context, store });

    const onMediaLoad = React.useCallback(() => {
        const image = imageRef.current;
        if (!image) return;

        computeSizes();

        onLoad?.(
            new Event(
                'load',
            ) as unknown as React.SyntheticEvent<HTMLImageElement>,
        );
    }, [computeSizes, onLoad]);

    React.useEffect(() => {
        const image = imageRef.current;
        if (image?.complete && image.naturalWidth > 0) {
            onMediaLoad();
        }
    }, [onMediaLoad]);

    React.useEffect(() => {
        const content = context.rootRef?.current;
        if (!content) return;

        if (typeof ResizeObserver !== 'undefined') {
            let isFirstResize = true;
            const resizeObserver = new ResizeObserver(() => {
                if (isFirstResize) {
                    isFirstResize = false;
                    return;
                }

                const callback = () => {
                    const image = imageRef.current;
                    if (image?.complete && image.naturalWidth > 0) {
                        computeSizes();
                    }
                };

                if ('requestIdleCallback' in window) {
                    requestIdleCallback(callback);
                } else {
                    setTimeout(callback, 16);
                }
            });

            resizeObserver.observe(content);

            return () => {
                resizeObserver.disconnect();
            };
        } else {
            const onWindowResize = () => {
                const image = imageRef.current;
                if (image?.complete && image.naturalWidth > 0) {
                    computeSizes();
                }
            };

            window.addEventListener('resize', onWindowResize);
            return () => {
                window.removeEventListener('resize', onWindowResize);
            };
        }
    }, [context.rootRef, computeSizes]);

    return (
        // eslint-disable-next-line @next/next/no-img-element -- Object URLs from local file previews cannot be optimized by next/image.
        <img
            data-slot="cropper-image"
            {...imageProps}
            ref={imageRef}
            className={cn(
                cropperMediaVariants({
                    objectFit: context.objectFit,
                    className,
                }),
            )}
            style={{
                transform: `translate(${crop.x}px, ${crop.y}px) scale(${zoom})`,
                ...style,
            }}
            onLoad={onMediaLoad}
        />
    );
};

const cropperAreaVariants = cva(
    'absolute top-1/2 left-1/2 box-border -translate-x-1/2 -translate-y-1/2 overflow-hidden border-[2.5px] border-solid border-white/90 shadow-[0_0_0_9999em_rgba(0,0,0,0.5)]',
    {
        variants: {
            shape: {
                rectangle: '',
                circle: 'rounded-full',
            },
            withGrid: {
                true: "before:absolute before:top-0 before:right-1/3 before:bottom-0 before:left-1/3 before:box-border before:border before:border-white/50 before:border-t-0 before:border-b-0 before:content-[''] after:absolute after:top-1/3 after:right-0 after:bottom-1/3 after:left-0 after:box-border after:border after:border-white/50 after:border-r-0 after:border-l-0 after:content-['']",
                false: '',
            },
        },
        defaultVariants: {
            shape: 'rectangle',
            withGrid: false,
        },
    },
);

const CropperArea = (props: DivProps) => {
    const { className, style, ...areaProps } = props;

    const context = useCropperContext(AREA_NAME);
    const cropSize = useStore((state) => state.cropSize);

    if (!cropSize) return null;

    return (
        <div
            data-slot="cropper-area"
            {...areaProps}
            className={cn(
                cropperAreaVariants({
                    shape: context.shape,
                    withGrid: context.withGrid,
                    className,
                }),
            )}
            style={{
                width: cropSize.width,
                height: cropSize.height,
                ...style,
            }}
        />
    );
};

export {
    type Area as CropperAreaData,
    Cropper,
    CropperArea,
    CropperImage,
    type Point as CropperPoint,
};
