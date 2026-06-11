import type { DriverZonePostsParams } from '../../lib/api';
import type { DriverZonePostKind } from '../../lib/schemas';

export interface DriverZoneListSearchParams {
    szukaj: string;
    kategoria: string;
    aktualnoscTresci: string;
    tag: string;
    miasto: string;
    typMaterialu: string;
    tematNauki: string;
    etapKursu: string;
    typCeny: string;
    poziomMaterialu: string;
    czasMaterialu: string;
    zakres: string;
    poziomWplywu: string;
    alerty: string;
    statusFirmy: string;
    typPracy: string;
    typUmowy: string;
    trybPracy: string;
    doswiadczenie: string;
    wynagrodzenie: string;
    sortowanie: string;
    limit: number;
    offset: number;
}

export const hasActiveDriverZoneListFilters = ({
    szukaj,
    kategoria,
    aktualnoscTresci,
    tag,
    miasto,
    typMaterialu,
    tematNauki,
    etapKursu,
    typCeny,
    poziomMaterialu,
    czasMaterialu,
    zakres,
    poziomWplywu,
    alerty,
    statusFirmy,
    typPracy,
    typUmowy,
    trybPracy,
    doswiadczenie,
    wynagrodzenie,
    sortowanie,
}: DriverZoneListSearchParams) => {
    return Boolean(
        szukaj ||
            kategoria ||
            aktualnoscTresci ||
            tag ||
            miasto ||
            typMaterialu ||
            tematNauki ||
            etapKursu ||
            typCeny ||
            poziomMaterialu ||
            czasMaterialu ||
            zakres ||
            poziomWplywu ||
            alerty ||
            statusFirmy ||
            typPracy ||
            typUmowy ||
            trybPracy ||
            doswiadczenie ||
            wynagrodzenie ||
            sortowanie !== 'NEWEST',
    );
};

export const buildDriverZoneListRequestParams = (
    kind: DriverZonePostKind,
    {
        szukaj,
        kategoria,
        aktualnoscTresci,
        tag,
        miasto,
        typMaterialu,
        tematNauki,
        etapKursu,
        typCeny,
        poziomMaterialu,
        czasMaterialu,
        zakres,
        poziomWplywu,
        alerty,
        statusFirmy,
        typPracy,
        typUmowy,
        trybPracy,
        doswiadczenie,
        wynagrodzenie,
        sortowanie,
        limit,
        offset,
    }: DriverZoneListSearchParams,
): DriverZonePostsParams => ({
    kind,
    search: szukaj,
    licenseCategory: kategoria,
    contentFreshnessStatus: aktualnoscTresci,
    tag,
    city: miasto,
    materialType: typMaterialu,
    learningCategory: tematNauki,
    courseStage: etapKursu,
    priceType: typCeny,
    materialDifficultyLevel: poziomMaterialu,
    materialDurationRange: czasMaterialu,
    legalScope: zakres,
    legalImpactLevel: poziomWplywu,
    legalAlertOnly: alerty === 'true',
    employerVerificationStatus: statusFirmy,
    jobOfferType: typPracy,
    jobContractType: typUmowy,
    jobWorkMode: trybPracy,
    jobExperienceLevel: doswiadczenie,
    jobSalaryRange: wynagrodzenie,
    sort: sortowanie,
    limit,
    offset,
});
