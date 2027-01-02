/**
 * The runtime surface of SiYuan that Neo+ talks to.
 *
 * The plugin is built independently against `siyuan`. When it is bundled into
 * the theme, esbuild aliases `siyuan` to this module, so upstream plugin code
 * stays untouched and can still be updated on its own cadence.
 */

type MenuPosition = { x: number; y: number; h?: number; isLeft?: boolean };

const SVG_NS = 'http://www.w3.org/2000/svg';
const PLUGIN_NAME = 'Neo-Plus';
const SNIPPETS_DIR = '/data/snippets';

function getSiyuan(): any {
  return (window as any).siyuan ?? {};
}

function authHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const token = getSiyuan().config?.api?.token;
  return token ? { Authorization: `Token ${token}`, ...extra } : extra;
}

function isDataApiResponse(value: unknown): value is { code: number; msg: string; data?: unknown } {
  return Boolean(value)
    && typeof value === 'object'
    && !Array.isArray(value)
    && typeof (value as any).code === 'number'
    && typeof (value as any).msg === 'string';
}

/**
 * Neo+ data lives under /data/snippets so users can inspect, back up and edit
 * it like any other SiYuan snippet. Keep the historical petal path only as a
 * read-once migration source.
 */
function snippetDataPath(pluginName: string, key: string): string {
  const safeKey = key.replace(/[^A-Za-z0-9._-]/g, '_') || 'data';
  const filename = key === 'config'
    ? `${pluginName}.config.json`
    : `${pluginName}.${safeKey}.json`;
  return `${SNIPPETS_DIR}/${filename}`;
}

function legacyDataPath(pluginName: string, key: string): string {
  return `/data/storage/petal/${pluginName}/${key}`;
}

const LEGACY_GLASS_CONFIG_KEYS = [
  'frostedglass',
  'frostedglass-luminous',
  'frostedglass-scope',
] as const;

/**
 * Neo+ v2 renamed the frosted-glass settings to the generalized glass
 * settings. Keep old user configs effective when the integrated plugin is
 * upgraded, without teaching upstream plugin code about this theme bridge.
 */
function migrateLegacyGlassConfig(key: string, value: unknown): { value: unknown; migrated: boolean } {
  if (key !== 'config' || !value || typeof value !== 'object' || Array.isArray(value)) {
    return { value, migrated: false };
  }
  const source = value as Record<string, unknown>;
  if (!LEGACY_GLASS_CONFIG_KEYS.some(legacyKey => Object.prototype.hasOwnProperty.call(source, legacyKey))) {
    return { value, migrated: false };
  }

  const migrated: Record<string, unknown> = { ...source };
  const hasOwn = (target: Record<string, unknown>, targetKey: string) =>
    Object.prototype.hasOwnProperty.call(target, targetKey);
  if (!hasOwn(migrated, 'glass') && typeof source.frostedglass === 'boolean') {
    migrated.glass = source.frostedglass;
  }
  if (!hasOwn(migrated, 'glass-luminous') && typeof source['frostedglass-luminous'] === 'boolean') {
    migrated['glass-luminous'] = source['frostedglass-luminous'];
  }
  if (
    !hasOwn(migrated, 'glass-scope')
    && (source['frostedglass-scope'] === 'light' || source['frostedglass-scope'] === 'global')
  ) {
    migrated['glass-scope'] = source['frostedglass-scope'];
  }
  for (const legacyKey of LEGACY_GLASS_CONFIG_KEYS) delete migrated[legacyKey];
  return { value: migrated, migrated: true };
}

async function readJsonFile(path: string): Promise<{ found: boolean; value: unknown }> {
  const response = await fetch('/api/file/getFile', {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ path }),
  });
  // SiYuan answers a missing file with HTTP 202 + {code:404}; an HTTP 404 is
  // also treated as "missing" for compatibility with older server builds.
  if (response.status === 404) return { found: false, value: null };
  if (!response.ok) throw new Error(`Neo+ loadData failed: ${response.status}`);
  const text = await response.text();
  if (!text.trim()) return { found: false, value: null };
  let data: any;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('Neo+ loadData returned invalid JSON');
  }
  if (isDataApiResponse(data)) {
    if (data.code === 404) return { found: false, value: null };
    if (data.code !== 0) throw new Error(data.msg || `Neo+ loadData failed: ${data.code}`);
    const keys = Object.keys(data);
    if ('data' in data && keys.every(key => key === 'code' || key === 'msg' || key === 'data')) {
      return { found: true, value: data.data };
    }
  }
  return { found: true, value: data };
}

function nextZIndex(): number {
  const siyuan = getSiyuan();
  const current = Number(siyuan.zIndex) || 100;
  siyuan.zIndex = current + 1;
  return siyuan.zIndex;
}

function isTopmostDialog(element: HTMLElement): boolean {
  const ownDialog = element.querySelector<HTMLElement>('.b3-dialog');
  const own = Number(ownDialog?.style.zIndex) || 0;
  return !Array.from(document.querySelectorAll<HTMLElement>('.b3-dialog')).some(other =>
    other !== ownDialog
    && other.getClientRects().length > 0
    && Number(other.style.zIndex) > own,
  );
}

/* -------------------------------------------------------------------------- */
/* Dialog                                                                     */
/* -------------------------------------------------------------------------- */

export class Dialog {
  element: HTMLElement;
  private destroyed = false;
  private readonly destroyCallback?: () => void;
  private readonly onKeydown: (event: KeyboardEvent) => void;

  constructor(options: any = {}) {
    this.destroyCallback = typeof options.destroyCallback === 'function'
      ? options.destroyCallback
      : undefined;
    const titleId = `neo-integration-dialog-title-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    const zIndex = nextZIndex();
    this.element = document.createElement('div');
    this.element.innerHTML = `
      <div class="b3-dialog" role="presentation" style="z-index: ${zIndex};">
        <div class="b3-dialog__scrim"></div>
        <div role="dialog" aria-modal="true" ${options.title ? `aria-labelledby="${titleId}"` : ''} tabindex="-1"
          class="b3-dialog__container">
          <svg class="b3-dialog__close${options.hideCloseIcon ? ' fn__none' : ''}"><use xlink:href="#iconCloseRound"></use></svg>
          <div id="${titleId}" class="resize__move b3-dialog__header${options.title ? '' : ' fn__none'}">${options.title ?? ''}</div>
          <div class="b3-dialog__body">${options.content ?? ''}</div>
        </div>
      </div>`;
    const container = this.element.querySelector<HTMLElement>('.b3-dialog__container')!;
    container.style.width = options.width || 'auto';
    container.style.height = options.height || 'auto';

    const scrim = this.element.querySelector<HTMLElement>('.b3-dialog__scrim')!;
    const close = this.element.querySelector<HTMLElement>('.b3-dialog__close')!;
    scrim.addEventListener('click', event => {
      event.preventDefault();
      event.stopPropagation();
      if (!options.disableClose) this.destroy();
    });
    close.addEventListener('click', event => {
      event.preventDefault();
      event.stopPropagation();
      if (!options.disableClose) this.destroy();
    });

    this.onKeydown = event => {
      if (event.key !== 'Escape' || event.isComposing || this.destroyed) return;
      if (!this.element.isConnected || !isTopmostDialog(this.element)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      this.destroy();
    };
    document.addEventListener('keydown', this.onKeydown, true);
    document.body.append(this.element);
    requestAnimationFrame(() => this.element.classList.add('b3-dialog--open'));
    container.focus({ preventScroll: true });
    this.element.focus({ preventScroll: true });
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    document.removeEventListener('keydown', this.onKeydown, true);
    this.element.remove();
    this.destroyCallback?.();
  }

  destroyImmediately(): void {
    this.destroy();
  }
}

/* -------------------------------------------------------------------------- */
/* Menu                                                                       */
/* -------------------------------------------------------------------------- */

type MenuCapture = { menu: Menu | null; items: any[] };
let activeMenuCapture: MenuCapture | null = null;

/**
 * Collect a plugin-built menu without showing its standalone floating panel.
 * Used by the theme to transplant the menu items into SiYuan's native menu.
 */
export function captureMenu(open: () => void): { menu: Menu; items: any[] } | null {
  const previous = activeMenuCapture;
  const capture: MenuCapture = { menu: null, items: [] };
  activeMenuCapture = capture;
  try {
    open();
  } catch (error) {
    console.error('[Neo+] Failed to build extension menu while injecting it:', error);
  } finally {
    activeMenuCapture = previous;
  }
  if (!capture.menu || capture.items.length === 0) return null;
  return { menu: capture.menu, items: capture.items };
}

export class Menu {
  private items: any[] = [];
  private rootMenu: any = null;
  private standaloneElement: HTMLElement | null = null;
  private placeholder: HTMLElement | null = null;
  private readonly closeCallback?: () => void;
  private closeNotified = false;
  private readonly onOutsidePointerDown: (event: PointerEvent) => void;
  private readonly onStandaloneKeydown: (event: KeyboardEvent) => void;

  constructor(nameOrClose?: string | (() => void), closeCallback?: () => void) {
    this.closeCallback = typeof nameOrClose === 'function' ? nameOrClose : closeCallback;
    this.onOutsidePointerDown = event => {
      if (!this.standaloneElement) return;
      const target = event.target;
      if (target instanceof Node && !this.standaloneElement.contains(target)) this.close();
    };
    this.onStandaloneKeydown = event => {
      if (!this.standaloneElement || event.key !== 'Escape' || event.isComposing) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      this.close();
    };
  }

  get element(): HTMLElement {
    if (this.rootMenu?.element instanceof HTMLElement) return this.rootMenu.element;
    if (this.standaloneElement) return this.standaloneElement;
    if (!this.placeholder) this.placeholder = document.createElement('div');
    return this.placeholder;
  }

  addItem(item: any): this {
    this.items.push(item);
    return this;
  }

  addSeparator(id?: string): this {
    this.items.push(id ? { id, type: 'separator' } : { type: 'separator' });
    return this;
  }

  open(position?: MenuPosition): void {
    if (activeMenuCapture) {
      activeMenuCapture.menu = this;
      activeMenuCapture.items = this.items;
      return;
    }
    this.openStandalone(position ?? { x: 0, y: 0 });
  }

  __bindRoot(rootMenu: any): void {
    this.rootMenu = rootMenu;
  }

  close(): void {
    if (this.rootMenu) {
      try {
        if (typeof this.rootMenu.remove === 'function') this.rootMenu.remove();
        else this.rootMenu.element?.remove?.();
      } catch {
        // The native menu may already have closed itself.
      }
      this.rootMenu = null;
    }
    this.closeStandalone();
    this.notifyClose();
  }

  private openStandalone(position: MenuPosition): void {
    this.closeStandalone();
    const element = document.createElement('div');
    element.className = 'b3-menu neo-integration-menu';
    element.dataset.name = 'neo-integration-menu';
    element.style.zIndex = String(nextZIndex());
    element.style.maxWidth = 'calc(100vw - 16px)';
    const itemsElement = document.createElement('div');
    itemsElement.className = 'b3-menu__items';
    element.append(itemsElement);
    const bindings: Array<[any, HTMLElement]> = [];

    for (const item of this.items) {
      if (item.type === 'separator') {
        const separator = document.createElement('div');
        separator.className = 'b3-menu__separator';
        itemsElement.append(separator);
        continue;
      }
      const itemElement = document.createElement('div');
      itemElement.className = 'b3-menu__item';
      if (item.type === 'empty') itemElement.classList.add('b3-menu__item--empty');
      if (item.id) itemElement.dataset.id = String(item.id);
      itemElement.setAttribute('role', item.click ? 'menuitem' : 'presentation');
      itemElement.innerHTML = item.label ?? '';
      if (typeof item.click === 'function') {
        itemElement.addEventListener('click', event => {
          const result = item.click(event);
          if (result !== false) this.close();
        });
      }
      if (typeof item.bind === 'function') bindings.push([item, itemElement]);
      itemsElement.append(itemElement);
    }

    document.body.append(element);
    this.standaloneElement = element;
    const width = element.offsetWidth;
    const height = element.offsetHeight;
    const maxX = Math.max(8, window.innerWidth - width - 8);
    const maxY = Math.max(8, window.innerHeight - height - 8);
    const left = position.isLeft ? position.x - width : position.x;
    element.style.left = `${Math.min(Math.max(8, left), maxX)}px`;
    element.style.top = `${Math.min(Math.max(8, position.y), maxY)}px`;
    element.style.maxHeight = 'calc(100vh - 16px)';
    element.style.overflowY = 'auto';

    for (const [item, itemElement] of bindings) {
      try {
        item.bind(itemElement);
      } catch (error) {
        console.error('[Neo+] Menu item bind failed:', error);
      }
    }
    window.addEventListener('keydown', this.onStandaloneKeydown, true);
    document.addEventListener('pointerdown', this.onOutsidePointerDown, true);
  }

  private closeStandalone(): void {
    if (!this.standaloneElement) return;
    this.standaloneElement.remove();
    this.standaloneElement = null;
    window.removeEventListener('keydown', this.onStandaloneKeydown, true);
    document.removeEventListener('pointerdown', this.onOutsidePointerDown, true);
  }

  private notifyClose(): void {
    if (this.closeNotified) return;
    this.closeNotified = true;
    try {
      this.closeCallback?.();
    } catch (error) {
      console.error('[Neo+] Menu close callback failed:', error);
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Plugin base class                                                          */
/* -------------------------------------------------------------------------- */

let hostPlugin: Plugin | null = null;

export function getHostPlugin(): Plugin | null {
  return hostPlugin;
}

export function getTopBarCallback(id = 'Topbar'): (() => void) | null {
  return hostPlugin?.topbarCallbacks.get(id) ?? null;
}

type TopBarOptions = {
  id: string;
  icon?: string;
  title?: string;
  position?: 'left' | 'right';
  callback?: () => void;
};

export class Plugin {
  name = PLUGIN_NAME;
  app: any = getSiyuan().ws?.app ?? null;
  i18n: Record<string, string> = {};
  topbarCallbacks = new Map<string, () => void>();
  private commands: any[] = [];
  private iconHost: SVGSVGElement | null = null;

  constructor() {
    hostPlugin = this;
  }

  onload(): void {}

  onunload(): void {}

  async loadData<T = any>(key: string): Promise<T | null> {
    const current = await readJsonFile(snippetDataPath(this.name, key));
    if (current.found) {
      const upgraded = migrateLegacyGlassConfig(key, current.value);
      if (upgraded.migrated) {
        try {
          await this.writeDataValue(key, upgraded.value);
          console.info(`[Neo+] Migrated legacy glass settings in "${key}" (${snippetDataPath(this.name, key)})`);
        } catch (error) {
          console.warn(`[Neo+] Failed to persist legacy glass migration for "${key}"; using migrated settings in memory:`, error);
        }
      }
      return upgraded.value as T;
    }

    let legacy: { found: boolean; value: unknown } = { found: false, value: null };
    try {
      legacy = await readJsonFile(legacyDataPath(this.name, key));
    } catch (error) {
      console.warn(`[Neo+] Failed to read legacy data "${key}"; continuing with defaults:`, error);
    }
    if (legacy.found) {
      const upgradedLegacy = migrateLegacyGlassConfig(key, legacy.value);
      try {
        await this.writeDataValue(key, upgradedLegacy.value);
        console.info(`[Neo+] Migrated "${key}" from the legacy petal store to ${snippetDataPath(this.name, key)}`);
      } catch (error) {
        // The legacy value is still returned, so a failed migration never
        // loses the user's settings; the next load will retry the copy.
        console.warn(`[Neo+] Failed to migrate legacy data "${key}"; keeping the legacy copy:`, error);
      }
      return upgradedLegacy.value as T;
    }

    // Mirror Savor: create a clean, editable JSON file on first use. The write
    // is awaited before the load resolves, so a following save cannot race it.
    await this.writeDataValue(key, {});
    return null;
  }

  async saveData(key: string, value: any): Promise<void> {
    await this.writeDataValue(key, value);
  }

  private async writeDataValue(key: string, value: any): Promise<void> {
    const path = snippetDataPath(this.name, key);
    const filename = path.slice(path.lastIndexOf('/') + 1);
    const serialized = JSON.stringify(value, null, 4);
    if (serialized === undefined) throw new Error('Neo+ saveData received a non-JSON value');
    const formData = new FormData();
    formData.append('path', path);
    formData.append('isDir', 'false');
    formData.append('modTime', String(Date.now()));
    formData.append('file', new Blob([`${serialized}\n`], { type: 'application/json' }), filename);
    const response = await fetch('/api/file/putFile', {
      method: 'POST',
      headers: authHeaders(),
      body: formData,
    });
    let text = '';
    try {
      text = await response.text();
    } catch {
      // Some mocks/older responses only expose a status; the check below still applies.
    }
    let result: any = null;
    if (text) {
      try {
        result = JSON.parse(text);
      } catch {
        // Non-JSON success bodies are fine; rely on the HTTP status.
      }
    }
    if (!response.ok || (result && typeof result.code === 'number' && result.code !== 0)) {
      throw new Error(result?.msg || `Neo+ saveData failed: ${response.status}`);
    }
  }

  addTopBar(options: TopBarOptions): HTMLElement | null {
    if (options?.id && typeof options.callback === 'function') {
      this.topbarCallbacks.set(options.id, options.callback);
    }
    // The extension settings live inside the native appearance menu, so do not
    // create a second top-bar button. Returning the native appearance button as
    // the positioning anchor lets the plugin's own "open menu" callback work
    // when the theme captures and rebuilds its menu items.
    return (
      document.querySelector<HTMLElement>('#barMode') ??
      document.querySelector<HTMLElement>('#barMore') ??
      document.querySelector<HTMLElement>('#barPlugins')
    );
  }

  removeTopBar(id: string): void {
    this.topbarCallbacks.delete(id);
  }

  addCommand(command: any): void {
    this.commands.push(command);
  }

  addIcons(svg: string): void {
    if (this.iconHost && !this.iconHost.isConnected) this.iconHost = null;
    if (!this.iconHost) {
      const host = document.createElementNS(SVG_NS, 'svg');
      host.setAttribute('data-name', this.name);
      host.setAttribute('aria-hidden', 'true');
      host.setAttribute('width', '0');
      host.setAttribute('height', '0');
      host.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
      const defs = document.createElementNS(SVG_NS, 'defs');
      host.append(defs);
      document.body.append(host);
      this.iconHost = host;
    }
    const defs = this.iconHost.querySelector('defs')!;
    try {
      const documentNode = new DOMParser().parseFromString(
        `<svg xmlns="${SVG_NS}" xmlns:xlink="http://www.w3.org/1999/xlink">${svg}</svg>`,
        'image/svg+xml',
      );
      if (!documentNode.querySelector('parsererror')) {
        for (const child of Array.from(documentNode.documentElement.children)) {
          defs.append(document.importNode(child, true));
        }
        return;
      }
    } catch {
      // Fall back to the browser's HTML-in-SVG parser below.
    }
    const temp = document.createElementNS(SVG_NS, 'svg');
    temp.innerHTML = svg;
    while (temp.firstChild) defs.append(temp.firstChild);
  }

  destroyIcons(): void {
    if (this.iconHost?.isConnected) this.iconHost.remove();
    this.iconHost = null;
  }
}

/* -------------------------------------------------------------------------- */
/* Standalone SiYuan API functions used by the plugin                         */
/* -------------------------------------------------------------------------- */

export function getFrontend(): string {
  const container = getSiyuan().config?.system?.container;
  if (container === 'android' || container === 'ios') return 'mobile';
  if (/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '')) return 'mobile';
  return 'desktop';
}

export async function fetchSyncPost(url: string, data: any = {}): Promise<any> {
  const response = await fetch(url, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(data),
  });
  return response.json();
}

const SNACKBAR_STYLE_ID = 'neo-integration-snackbar-style';

function showFallbackMessage(message: string, timeout = 3000): void {
  if (!document.getElementById(SNACKBAR_STYLE_ID)) {
    const style = document.createElement('style');
    style.id = SNACKBAR_STYLE_ID;
    style.textContent = `
      .neo-integration-snackbar{position:fixed;left:50%;bottom:32px;transform:translateX(-50%);
        z-index:2147483647;max-width:min(520px,calc(100vw - 32px));box-sizing:border-box;
        padding:10px 16px;border-radius:6px;background:var(--b3-theme-on-background,#222);
        color:var(--b3-theme-background,#fff);box-shadow:var(--b3-dialog-shadow,0 4px 16px rgba(0,0,0,.25));
        font-size:14px;line-height:1.5;text-align:center;pointer-events:none}`;
    document.head.append(style);
  }
  document.querySelectorAll('.neo-integration-snackbar').forEach(item => item.remove());
  const element = document.createElement('div');
  element.className = 'neo-integration-snackbar';
  element.setAttribute('role', 'status');
  element.textContent = message.replace(/<[^>]*>/g, '');
  document.body.append(element);
  window.setTimeout(() => element.remove(), Math.max(1200, timeout));
}

export function showMessage(message: string, timeout = 3000): void {
  const nativeShowMessage = getSiyuan().showMessage;
  if (typeof nativeShowMessage === 'function') {
    nativeShowMessage.call(getSiyuan(), message, timeout);
    return;
  }
  showFallbackMessage(message, timeout);
}

async function uploadAsset(file: File): Promise<string> {
  const formData = new FormData();
  formData.append('file[]', file, file.name);
  formData.append('assetsDirPath', '/assets/');
  const response = await fetch('/api/asset/upload', {
    method: 'POST',
    headers: authHeaders(),
    body: formData,
  });
  let data: any = null;
  try {
    data = await response.json();
  } catch {
    // Report the HTTP error below.
  }
  if (!response.ok || !data || (typeof data.code === 'number' && data.code !== 0)) {
    throw new Error(data?.msg || `Neo+ asset upload failed: ${response.status}`);
  }
  const succMap = data.data?.succMap ?? data.succMap ?? {};
  const path = Object.values(succMap).find((value): value is string =>
    typeof value === 'string' && value.length > 0,
  );
  if (!path) throw new Error('Neo+ asset upload returned no asset path');
  return path;
}

export function openAssetPicker(options: { exts?: string[] } = {}): Promise<{ path: string } | null> {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.style.cssText = 'position:fixed;left:-9999px;top:-9999px;opacity:0';
    const extensions = (options.exts ?? []).map(ext => `.${ext.replace(/^\./, '')}`);
    if (extensions.length > 0) input.accept = extensions.join(',');

    let settled = false;
    let focusTimer: number | undefined;
    const cleanup = () => {
      input.removeEventListener('change', onChange);
      input.removeEventListener('cancel', onCancel);
      window.removeEventListener('focus', onFocus);
      if (focusTimer !== undefined) window.clearTimeout(focusTimer);
      input.remove();
    };
    const finish = (value: { path: string } | null) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(value);
    };
    const fail = (error: unknown) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(error);
    };
    const onChange = () => {
      const file = input.files?.[0];
      if (!file) {
        finish(null);
        return;
      }
      uploadAsset(file).then(path => finish({ path })).catch(fail);
    };
    const onCancel = () => finish(null);
    const onFocus = () => {
      window.clearTimeout(focusTimer);
      focusTimer = window.setTimeout(() => {
        if (!input.files || input.files.length === 0) finish(null);
      }, 300);
    };

    input.addEventListener('change', onChange);
    input.addEventListener('cancel', onCancel);
    window.addEventListener('focus', onFocus);
    document.body.append(input);
    input.click();
  });
}
