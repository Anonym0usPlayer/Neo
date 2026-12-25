import NeoPlusPlugin from '../plugin/src/index.ts';
import zhCN from '../plugin/i18n/zh-CN.json';
import zhTW from '../plugin/i18n/zh-TW.json';
import en from '../plugin/i18n/en.json';
import { Plugin as HostPlugin } from './siyuan';
import { installMenuInjection } from './menu-injector';

type LocaleKey = 'zh-CN' | 'zh-TW' | 'en';

function getLocale(): LocaleKey {
  const configured = String((window as any).siyuan?.config?.appearance?.lang ?? '').toLowerCase();
  if (configured.startsWith('zh-tw') || configured.startsWith('zh-hk') || configured.startsWith('zh-hant')) {
    return 'zh-TW';
  }
  if (configured.startsWith('zh')) return 'zh-CN';
  return 'en';
}

function getI18n(locale: LocaleKey): Record<string, string> {
  if (locale === 'zh-TW') return zhTW as Record<string, string>;
  if (locale === 'zh-CN') return zhCN as Record<string, string>;
  return en as Record<string, string>;
}

type IntegrationHandle = {
  version: number;
  plugin: HostPlugin;
  destroy: () => void;
};

const hostWindow = window as any;
const previous = hostWindow.__neoPlusIntegration as IntegrationHandle | undefined;
if (previous && typeof previous.destroy === 'function') {
  try {
    previous.destroy();
  } catch (error) {
    console.warn('[Neo+] Failed to clean up the previous integration instance:', error);
  }
}

const locale = getLocale();
const plugin = new NeoPlusPlugin() as unknown as HostPlugin;
plugin.name = 'Neo-Plus';
plugin.i18n = getI18n(locale);

let active = true;
let unloadMenu: (() => void) | null = null;

function destroy(): void {
  if (!active) return;
  active = false;
  try {
    unloadMenu?.();
  } catch (error) {
    console.warn('[Neo+] Failed to restore the native appearance menu:', error);
  }
  unloadMenu = null;
  try {
    plugin.onunload();
  } catch (error) {
    console.error('[Neo+] Failed to unload the integrated Neo+ plugin:', error);
  }
  document.querySelectorAll('svg[data-name="Neo-Plus"]').forEach(element => element.remove());
  document.querySelectorAll('.neo-integration-snackbar').forEach(element => element.remove());
  document.getElementById('neo-integration-snackbar-style')?.remove();
  if (hostWindow.__neoPlusIntegration === handle) delete hostWindow.__neoPlusIntegration;
  if (hostWindow.destroyTheme === destroy) delete hostWindow.destroyTheme;
}

const handle: IntegrationHandle = { version: 1, plugin, destroy };

try {
  plugin.onload();
  unloadMenu = installMenuInjection();
  hostWindow.__neoPlusIntegration = handle;
  hostWindow.destroyTheme = destroy;
} catch (error) {
  console.error('[Neo+] Failed to integrate the Neo+ extension:', error);
  destroy();
}
