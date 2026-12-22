const ORDER_UNREAD_KEY = "urbanmart_has_unread_order_update";
const EVENT_NAME = "urbanmart_order_badge_updated";

export const orderBadgeManager = {
  setHasUnread: () => {
    if (typeof window === "undefined") return;
    localStorage.setItem(ORDER_UNREAD_KEY, "true");
    window.dispatchEvent(new Event(EVENT_NAME));
  },

  clearUnread: () => {
    if (typeof window === "undefined") return;
    localStorage.removeItem(ORDER_UNREAD_KEY);
    window.dispatchEvent(new Event(EVENT_NAME));
  },

  getHasUnread: (): boolean => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem(ORDER_UNREAD_KEY) === "true";
  },

  subscribe: (callback: () => void) => {
    if (typeof window === "undefined") return () => {};
    window.addEventListener(EVENT_NAME, callback);
    return () => window.removeEventListener(EVENT_NAME, callback);
  },
};
