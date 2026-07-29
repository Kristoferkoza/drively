export interface StaffListParams {
    search?: string;
    role?: string;
    sortBy?: string;
    status?: string;
    access?: string;
    /** Narrows the list to people posted at one branch (AUD-03). */
    branch?: string;
    limit: number;
    offset: number;
}
