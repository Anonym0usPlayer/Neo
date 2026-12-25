import { captureMenu, getTopBarCallback } from './siyuan';

type NativeMenu = {
  element?: HTMLElement;
  popup?: (...args: any[]) => any;
  addItem: (item: any) => any;
  remove?: () => void;
};

type InstalledMenuHook = {
  root: NativeMenu;
  originalPopup: (...args: any[]) => any;
  wrappedPopup: (...args: any[]) => any;
};

const MENU_MARKER_ID = 'neo-plus-extension-menu';

function isNeoThemeActive(): boolean {
  return document.documentElement.classList.contains('neo-enabled');
}

function injectItems(
  menu: NativeMenu,
  originalAddItem: (item: any) => any,
): void {
  const element = menu.element;
  if (!element || element.getAttribute('data-name') !== 'barmode') return;
  if (!isNeoThemeActive()) return;
  if (element.querySelector(`[data-id="${MENU_MARKER_ID}"]`)) return;

  const callback = getTopBarCallback('Topbar');
  if (!callback) return;

  const captured = captureMenu(() => callback());
  if (!captured || captured.items.length === 0) return;

  captured.menu.__bindRoot(menu);
  const added: HTMLElement[] = [];
  try {
    // The first item marks the injected block for duplicate detection. The
    // remaining items are appended as siblings, not wrapped in a parent menu.
    const marker = originalAddItem.call(menu, { type: 'separator', id: MENU_MARKER_ID });
    if (marker) added.push(marker);
    for (const item of captured.items) {
      const appended = originalAddItem.call(menu, item);
      if (appended) added.push(appended);
    }
  } catch (error) {
    for (const node of added) node.remove();
    throw error;
  }
}

/**
 * Append the Neo+ extension-settings items directly to SiYuan's native appearance menu.
 *
 * The theme can be installed without patching SiYuan: we wrap the single native
 * menu instance's popup method and only touch menus tagged `barmode` by SiYuan.
 */
export function installMenuInjection(): () => void {
  let hook: InstalledMenuHook | null = null;
  let retryTimer: number | undefined;
  let disposed = false;

  const install = (): boolean => {
    if (disposed) return true;
    const root = (window as any).siyuan?.menus?.menu as NativeMenu | undefined;
    if (!root || typeof root.popup !== 'function' || typeof root.addItem !== 'function') {
      return false;
    }

    const originalPopup = root.popup;
    const originalAddItem = root.addItem;
    const wrappedPopup = function (this: NativeMenu, ...args: any[]) {
      try {
        injectItems(this, originalAddItem);
      } catch (error) {
        console.error('[Neo+] Failed to inject extension settings into the appearance menu:', error);
      }
      return originalPopup.apply(this, args);
    };

    root.popup = wrappedPopup;
    hook = { root, originalPopup, wrappedPopup };
    return true;
  };

  const retry = () => {
    if (install()) return;
    if (disposed) return;
    retryTimer = window.setTimeout(retry, 100);
  };
  retry();

  return () => {
    disposed = true;
    if (retryTimer !== undefined) window.clearTimeout(retryTimer);
    if (hook && hook.root.popup === hook.wrappedPopup) {
      hook.root.popup = hook.originalPopup;
    }
    hook = null;
  };
}
