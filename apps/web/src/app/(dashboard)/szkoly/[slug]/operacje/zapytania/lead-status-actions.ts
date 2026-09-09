// Both buttons are round trips: the one that marks a row as contacted undoes it
// too. Only the closed state had a way back, so a row marked by mistake had no
// button returning it to new, though the backend clears the stamp already.
export interface LeadStatusButton {
    targetStatus: 'NEW' | 'CONTACTED' | 'CLOSED';
    label: string;
}

export const resolveContactedButton = (status: string): LeadStatusButton =>
    status === 'CONTACTED'
        ? { targetStatus: 'NEW', label: 'Cofnij' }
        : { targetStatus: 'CONTACTED', label: 'Skontaktowano się' };

export const resolveClosedButton = (status: string): LeadStatusButton =>
    status === 'CLOSED'
        ? { targetStatus: 'NEW', label: 'Przywróć' }
        : { targetStatus: 'CLOSED', label: 'Zamknij' };
