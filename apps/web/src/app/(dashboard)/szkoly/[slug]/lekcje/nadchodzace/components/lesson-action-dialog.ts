// A dialog opened from the lesson actions menu rather than its own trigger: the
// menu closes on the choice, and closing the dialog hands focus back to "Akcje".
export interface MenuOpenedDialog {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onCloseAutoFocus: (event: Event) => void;
}
