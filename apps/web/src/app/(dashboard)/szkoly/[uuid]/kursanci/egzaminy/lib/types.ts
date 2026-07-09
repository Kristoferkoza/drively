export interface SchoolCourseExamsParams {
    search?: string;
    category?: string;
    examKind?: string;
    examType?: string;
    status?: string;
    scheduledFrom?: string;
    scheduledTo?: string;
    sortBy?: string;
    limit: number;
    offset: number;
}
