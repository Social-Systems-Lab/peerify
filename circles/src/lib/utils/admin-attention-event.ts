// Fired in the browser after a superadmin acts on something the Admin-icon count includes (e.g. decides a
// report), so the sidebar fetches the count again at once.
export const ADMIN_ATTENTION_CHANGED_EVENT = "peerify:admin-attention-changed";

export const notifyAdminAttentionChanged = () => {
    if (typeof window !== "undefined") window.dispatchEvent(new Event(ADMIN_ATTENTION_CHANGED_EVENT));
};
