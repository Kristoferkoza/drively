export const MapEmptyCoordinatesOverlay = () => (
    <div className="absolute inset-0 z-20 flex items-center justify-center p-6 text-center">
        <div className="bg-background/95 max-w-sm rounded-xl border p-5 shadow-sm">
            <p className="text-sm font-bold">Brak współrzędnych miast</p>
            <p className="text-muted-foreground mt-1 text-sm">
                Miasta są nadal dostępne w widoku listy.
            </p>
        </div>
    </div>
);
