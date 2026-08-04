export interface SchoolStudentsParams {
    search?: string;
    category?: string;
    status?: string;
    instructor?: string;
    paymentStatus?: string;
    progress?: string;
    stage?: string;
    receivables?: string;
    sortBy?: string;
    limit: number;
    offset: number;
}
