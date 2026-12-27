import { useEffect, useRef } from 'react';

interface StackEntry {
  key: string;
  layerId: number;
  close: () => void;
  closedByPop: boolean;
}

const layerStack: StackEntry[] = [];
const pendingCleanups = new Map<string, { timer: number; entry: StackEntry }>();
let nextLayerId = 1;
let ignorePopCount = 0;
let initialized = false;
let tabChangeListener: ((tab: string | null) => void) | null = null;

function readCurrentLayerId(state: unknown): number {
  if (state && typeof state === 'object' && 'rumlyLayer' in state) {
    const val = (state as { rumlyLayer?: unknown }).rumlyLayer;
    if (typeof val === 'number' && Number.isFinite(val)) return val;
  }
  return 0;
}

function readCurrentTab(state: unknown): string | null {
  if (state && typeof state === 'object' && 'rumlyTab' in state) {
    const val = (state as { rumlyTab?: unknown }).rumlyTab;
    if (typeof val === 'string') return val;
  }
  return null;
}

function safeHistoryCall(fn: () => void): void {
  try {
    fn();
  } catch {
    // Ignore history API restrictions in sandboxed environments
  }
}

function handlePopState(event: PopStateEvent): void {
  if (ignorePopCount > 0) {
    ignorePopCount -= 1;
    return;
  }

  const currentLayer = readCurrentLayerId(event.state);

  // Close all overlays above the popped history layer in LIFO order
  while (layerStack.length > 0 && layerStack[layerStack.length - 1].layerId > currentLayer) {
    const top = layerStack.pop()!;
    top.closedByPop = true;
    top.close();
  }

  // Always sync active tab from popped state (or URL fallback)
  tabChangeListener?.(readCurrentTab(event.state));
}

export function initBackNavigation(
  initialTab: string,
  onTabChange: (tab: string | null) => void
): () => void {
  tabChangeListener = onTabChange;

  if (!initialized) {
    initialized = true;
    window.addEventListener('popstate', handlePopState);
    safeHistoryCall(() => {
      const existing = window.history.state;
      const layer = readCurrentLayerId(existing);
      if (!existing || typeof existing !== 'object' || !('rumlyTab' in existing)) {
        window.history.replaceState(
          { rumlyTab: initialTab, rumlyLayer: layer },
          '',
          window.location.href
        );
      }
    });
  }

  return () => {
    if (tabChangeListener === onTabChange) {
      tabChangeListener = null;
    }
  };
}

export function clearOverlayPendingBacks(): number {
  let cleared = 0;
  pendingCleanups.forEach(({ timer }) => {
    window.clearTimeout(timer);
    cleared += 1;
  });
  pendingCleanups.clear();
  return cleared;
}

export function navigateHistoryTab(tab: string, path: string): void {
  const hadPendingBack = clearOverlayPendingBacks() > 0;
  const hadOpenOverlay = layerStack.length > 0;

  if (hadOpenOverlay) {
    // Mark current overlays as consumed so their unmount cleanup won't call history.back()
    while (layerStack.length > 0) {
      const entry = layerStack.pop()!;
      entry.closedByPop = true;
    }
  }

  safeHistoryCall(() => {
    const currentTab = readCurrentTab(window.history.state);
    if (hadOpenOverlay || hadPendingBack) {
      window.history.replaceState({ rumlyTab: tab, rumlyLayer: 0 }, '', path);
    } else if (currentTab !== tab || window.location.pathname !== path) {
      window.history.pushState({ rumlyTab: tab, rumlyLayer: 0 }, '', path);
    }
  });
}

export function useBackButton(open: boolean, onClose: () => void, keyPrefix: string): void {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  const keyRef = useRef<string>(`${keyPrefix}_${Math.random().toString(36).slice(2, 9)}`);

  useEffect(() => {
    if (!open) return;

    const key = keyRef.current;
    const pending = pendingCleanups.get(key);

    let entry: StackEntry;
    if (pending) {
      // Cancel deferred back (handles React StrictMode remount cleanly)
      window.clearTimeout(pending.timer);
      pendingCleanups.delete(key);
      entry = pending.entry;
      entry.close = () => closeRef.current();
      entry.closedByPop = false;
      layerStack.push(entry);
    } else {
      const replacingClosingOverlay = clearOverlayPendingBacks() > 0;
      const layerId = nextLayerId++;
      entry = {
        key,
        layerId,
        close: () => closeRef.current(),
        closedByPop: false,
      };
      layerStack.push(entry);

      safeHistoryCall(() => {
        const baseTab = readCurrentTab(window.history.state);
        if (replacingClosingOverlay) {
          window.history.replaceState(
            { rumlyTab: baseTab, rumlyLayer: layerId },
            '',
            window.location.href
          );
        } else {
          window.history.pushState(
            { rumlyTab: baseTab, rumlyLayer: layerId },
            '',
            window.location.href
          );
        }
      });
    }

    return () => {
      const idx = layerStack.indexOf(entry);
      if (idx !== -1) {
        layerStack.splice(idx, 1);
      }

      if (entry.closedByPop) {
        return;
      }

      // Defer history.back() by a tick so StrictMode remounts or same-tick tab/overlay
      // transitions can cancel it cleanly without popping the wrong history entry.
      const timer = window.setTimeout(() => {
        pendingCleanups.delete(key);
        const currentLayer = readCurrentLayerId(window.history.state);
        if (currentLayer === entry.layerId) {
          ignorePopCount += 1;
          safeHistoryCall(() => {
            window.history.back();
          });
          // Safety reset in case the browser blocks history.back()
          window.setTimeout(() => {
            if (ignorePopCount > 0) ignorePopCount -= 1;
          }, 150);
        }
      }, 0);

      pendingCleanups.set(key, { timer, entry });
    };
  }, [open]);
}
