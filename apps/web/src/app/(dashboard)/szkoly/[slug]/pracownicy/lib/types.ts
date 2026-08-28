export type StaffListParams = {
    search?: string;
    scope?: string;
    sortBy?: string;
    status?: string;
    access?: string;
    /** Narrows the list to people posted at one branch (AUD-03). */
    branch?: string;
    limit: number;
    offset: number;
};

/**
 * The access card's vocabulary, resolved by the backend.
 *
 * Not a constant in this app: a client carrying its own grouping is a second
 * statement of the policy, and a drifted copy draws a control that does not
 * match the gate behind it.
 */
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
