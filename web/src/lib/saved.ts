/** Text kept in this browser between visits, in the shape useSyncExternalStore needs. */
export function savedText(key: string, fallback: string) {
  const listeners = new Set<() => void>();

  return {
    read() {
      try {
        return localStorage.getItem(key) ?? fallback;
      } catch {
        return fallback;
      }
    },
    write(text: string) {
      try {
        localStorage.setItem(key, text);
      } catch {
        // Private windows can refuse storage. The game still plays.
      }
      listeners.forEach((notify) => notify());
    },
    subscribe(notify: () => void) {
      listeners.add(notify);
      window.addEventListener("storage", notify);
      return () => {
        listeners.delete(notify);
        window.removeEventListener("storage", notify);
      };
    },
    fallback: () => fallback,
  };
}
