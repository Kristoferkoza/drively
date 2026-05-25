export interface StaffListParams {
    search?: string;
    role?: string;
    sortBy?: string;
    status?: string;
    access?: string;
    limit: number;
    offset: number;
}
