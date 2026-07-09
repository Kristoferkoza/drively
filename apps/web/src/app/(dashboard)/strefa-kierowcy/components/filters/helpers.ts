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
            values.kategoria,
            values.typMaterialu,
            ...commonFilters,
            values.miasto,
            values.tematNauki,
            values.etapKursu,
            values.typCeny,
            values.poziomMaterialu,
            values.czasMaterialu,
            values.statusAutora,
        ].filter(Boolean).length;
    }

    if (visibility.showLegalUpdateFilters) {
        return [
            values.kategoria,
            values.zakres,
            ...commonFilters,
            values.miasto,
            values.poziomWplywu,
            values.alerty,
            values.dataPublikacji,
            values.dataObowiazywania,
            values.dataWeryfikacji,
        ].filter(Boolean).length;
    }

    return [
        values.kategoria,
        ...commonFilters,
        values.miasto,
        values.typPracy,
        values.statusFirmy,
        values.typUmowy,
        values.trybPracy,
        values.doswiadczenie,
        values.wynagrodzenie,
    ].filter(Boolean).length;
};
