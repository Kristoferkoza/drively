import type {
    DriverZoneFilterValues,
    DriverZoneFilterVisibility,
} from './types';

export const getActiveSheetFiltersCount = (
    values: DriverZoneFilterValues,
    visibility: DriverZoneFilterVisibility,
) => {
    const commonFilters = [values.aktualnoscTresci, values.tag];

    if (visibility.showMaterialFilters) {
        return [
            ...commonFilters,
            values.miasto,
            values.tematNauki,
            values.etapKursu,
            values.typCeny,
            values.poziomMaterialu,
            values.czasMaterialu,
        ].filter(Boolean).length;
    }

    if (visibility.showLegalUpdateFilters) {
        return [
            ...commonFilters,
            values.miasto,
            values.poziomWplywu,
            values.alerty,
        ].filter(Boolean).length;
    }

    return [
        values.kategoria,
        ...commonFilters,
        values.statusFirmy,
        values.typUmowy,
        values.trybPracy,
        values.doswiadczenie,
        values.wynagrodzenie,
    ].filter(Boolean).length;
};
