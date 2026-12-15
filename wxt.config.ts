import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'wxt';
import tailwindcss from '@tailwindcss/vite';
import type { Plugin } from 'vite';

const storeFlavor = process.env.VITE_STORE_FLAVOR || 'full';
const devProfileDir = path.resolve('.wxt/chrome-data');
fs.mkdirSync(devProfileDir, { recursive: true });

// Google Chrome Extension OAuth client IDs are bound 1:1 to an Extension ID:
// - `full` / dev builds stay pinned to local ID `dbeoakphcefjmbhkjdhdchjmhjbniiif`
// - `chrome-store` builds target Chrome Web Store ID `lmopjnllmnefkenbajoelhjjaflbkodc`
const DEV_GOOGLE_CHROME_CLIENT_ID =
  '169248673292-mrnvn5dke058sl1lf3askav5hcalpfk1.apps.googleusercontent.com';
const STORE_GOOGLE_CHROME_CLIENT_ID =
  '169248673292-v90a0cksp557odkqmvl375t2pdqv1qi0.apps.googleusercontent.com';
const activeGoogleChromeClientId =
  storeFlavor === 'chrome-store' ? STORE_GOOGLE_CHROME_CLIENT_ID : DEV_GOOGLE_CHROME_CLIENT_ID;

// Fixed public key for local dev & unpacked `full` builds so Extension ID stays
// permanently locked to `dbeoakphcefjmbhkjdhdchjmhjbniiif` across folders/machines.
// Automatically stripped for `chrome-store` builds (Chrome Web Store rejects manifest.key).
const FIXED_DEV_MANIFEST_KEY =
  'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAp72rJB4HAraSgJ9NnkRv6fja8UWLN5DE524efiwvzR4vNTF/aWRmLzWmgJ4VClavrhRLdFRYPu/A6GHBQFJ/EzjNPP29gWXT0anZmrWh8/wzlOSAnAnUiK4y5GF5zlK+yZwS5ODp6XYW16FFnTiWCZD9uwBjqp4ca6Xk/ic4PNJ24hYThEZ4Qpg0qbAu3dyxyErXFCBRHzzMncUUyV4Hy4T4yfnCFqLbe8uOPzB6YW/7SCDOWSJLjZVX3opb9W8Mk32CYg6TyP7H837Vgb8h5xJf4llu08yx+KI/gCARDU/ZngEdLY01HWq60bCpmVhjY7HSUTDF7S6HP/IMwKgG6wIDAQAB';

const disableWatchOnBuildPlugin: Plugin = {
  name: 'savu-no-watch-on-build',
  config(c) {
    c.server = { ...c.server, watch: null, hmr: false };
  },
};

export default defineConfig({
  srcDir: 'src',
  modules: ['@wxt-dev/module-react'],
  webExt: {
    chromiumProfile: devProfileDir,
    keepProfileChanges: true,
  },
  vite: (env) => ({
    plugins: [
      tailwindcss(),
      ...(env.command === 'build' ? [disableWatchOnBuildPlugin] : []),
    ],
    define: {
      __SAVU_FLAVOR__: JSON.stringify(storeFlavor),
    },
  }),
  manifest: {
    name: '__MSG_extName__',
    short_name: 'Savu',
    ...(storeFlavor !== 'chrome-store' ? { key: FIXED_DEV_MANIFEST_KEY } : {}),
    description: '__MSG_extDescription__',
    default_locale: 'en',
    permissions: [
      'storage',
      'downloads',
      'sidePanel',
      'contextMenus',
      'offscreen',
      'activeTab',
      'tabs',
      'scripting',
      'webRequest',
      'clipboardWrite',
      'identity',
      'declarativeNetRequestWithHostAccess',
    ],
    host_permissions: ['<all_urls>'],
    oauth2: {
      client_id: activeGoogleChromeClientId,
      scopes: ['https://www.googleapis.com/auth/drive.file'],
    },
    action: {
      default_title: '__MSG_actionTitle__',
    },
    content_security_policy: {
      extension_pages: "script-src 'self' 'wasm-unsafe-eval'; object-src 'self'",
    },
    commands: {
      'capture-region': {
        description: '__MSG_captureRegionDesc__',
      },
      'capture-visible': {
        description: '__MSG_captureVisibleDesc__',
      },
      'capture-fullpage': {
        description: '__MSG_captureFullpageDesc__',
      },
      'toggle-blacklist': {
        suggested_key: {
          default: 'Ctrl+Shift+8',
          mac: 'Command+Shift+8',
        },
        description: '__MSG_toggleBlacklistDesc__',
      },
    },
    icons: {
      16: 'icon/16.png',
      32: 'icon/32.png',
      48: 'icon/48.png',
      128: 'icon/128.png',
    },
  },
});
