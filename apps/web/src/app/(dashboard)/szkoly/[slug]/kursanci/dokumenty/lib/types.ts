export type SchoolDocumentsParams = {
    search?: string;
    category?: string;
    type?: string;
    status?: string;
    /** One of the four read states a tile counts. */
    state?: string;
    limit: number;
    offset: number;
};
