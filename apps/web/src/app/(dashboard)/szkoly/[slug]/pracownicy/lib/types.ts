export type StaffListParams = {
    search?: string;
    scope?: string;
    sortBy?: string;
    status?: string;
    access?: string;
    /** Narrows the list to people posted at one branch. */
    branch?: string;
    limit: number;
    offset: number;
};

/** Resolved by the backend: a client carrying its own grouping is a second statement of policy. */
type PermissionPair = {
    key: string;
    label: string;
    viewKey: string;
    manageKey: string;
};

type PermissionFlag = { key: string; label: string };

export type PermissionGroup = {
    key: string;
    label: string;
    pairs: PermissionPair[];
    flags: PermissionFlag[];
};

type PermissionImplication = {
    when: string;
    group: string;
    label: string;
    via: string;
};

export type PermissionCatalog = {
    groups: PermissionGroup[];
    implications: PermissionImplication[];
    branches: { uuid: string; name: string }[];
};
