export interface SchoolStudentsParams {
    search?: string;
    category?: string;
    status?: string;
    instructor?: string;
    paymentStatus?: string;
    progress?: string;
    sortBy?: string;
    limit: number;
    offset: number;
}
