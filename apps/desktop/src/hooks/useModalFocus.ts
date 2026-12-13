import { useEffect, useRef } from 'react';

const FOCUSABLE = 'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

/** Keep keyboard navigation in the topmost modal and return to its opener. */
export function useModalFocus(onClose: () => void, open = true) {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const modal = ref.current;
    if (!modal) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const controls = () => [...modal.querySelectorAll<HTMLElement>(FOCUSABLE)]
      .filter((element) => element.tabIndex >= 0 && element.getClientRects().length > 0 && !element.closest('[inert]'));
    const isTopmost = () => {
      const modals = [...document.querySelectorAll('[aria-modal="true"]')];
      return modals.at(-1) === modal;
    };
    if (!modal.contains(document.activeElement)) (controls()[0] ?? modal).focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isTopmost()) return;
      if (event.key === 'Escape' && !event.defaultPrevented) {
        event.preventDefault();
        event.stopPropagation();
        closeRef.current();
      }
      if (event.key !== 'Tab') return;
      const items = controls();
      const first = items[0] ?? modal;
      const last = items.at(-1) ?? modal;
      if (!modal.contains(document.activeElement) || (event.shiftKey ? document.activeElement === first : document.activeElement === last)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      const active = document.activeElement;
      if (previousFocus?.isConnected && (active === document.body || active === modal || modal.contains(active))) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, [open]);

  return ref;
}
