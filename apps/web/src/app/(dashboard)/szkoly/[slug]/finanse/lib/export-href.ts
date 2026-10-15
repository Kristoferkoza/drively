import { appendQueryString, schoolRoutes } from '@/lib/routes';

export interface FinanceExportParams {
    szukaj: string;
    kategoria: string;
    status: string;
    od: string;
    do: string;
    sortowanie: string;
}

export const buildFinanceExportHref = (
    schoolSlug: string,
    params: FinanceExportParams,
) => {
    const searchParams = new URLSearchParams();

    if (params.szukaj) searchParams.set('szukaj', params.szukaj);
    if (params.kategoria) searchParams.set('kategoria', params.kategoria);
    if (params.status) searchParams.set('status', params.status);
    if (params.od) searchParams.set('od', params.od);
    if (params.do) searchParams.set('do', params.do);
    if (params.sortowanie) searchParams.set('sortowanie', params.sortowanie);

    return appendQueryString(
        schoolRoutes.financesExport.format({ schoolSlug }),
        searchParams.toString(),
    );
};
