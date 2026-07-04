import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';
import { CONFIG_DIR } from './account-manager.js';

const SETTINGS_FILE = join(CONFIG_DIR, 'settings.json');

export const DEFAULT_MODEL_MAP = {
    sonnet: 'gpt-5.5',
    opus: 'gpt-5.5',
    haiku: 'gpt-5.4-mini'
};

export const DEFAULT_SETTINGS = {
    haikuKiloModel: 'kilo-auto/free',
    accountStrategy: 'sticky',
    defaultCodexModel: 'gpt-5.5',
    logRawProxyPayloads: false,
    modelMap: DEFAULT_MODEL_MAP
};

function ensureConfigDir() {
    if (!existsSync(CONFIG_DIR)) {
        mkdirSync(CONFIG_DIR, { recursive: true, mode: 0o700 });
    }
}

function mergeSettings(data = {}) {
    return {
        ...DEFAULT_SETTINGS,
        ...data,
        modelMap: {
            ...DEFAULT_MODEL_MAP,
            ...(data.modelMap || {})
        }
    };
}

export function getServerSettings() {
    ensureConfigDir();

    if (!existsSync(SETTINGS_FILE)) {
        return mergeSettings();
    }

    try {
        const data = JSON.parse(readFileSync(SETTINGS_FILE, 'utf8'));
        return mergeSettings(data);
    } catch (error) {
        console.error('[ServerSettings] Failed to read settings:', error.message);
        return mergeSettings();
    }
}

export function setServerSettings(patch = {}) {
    const current = getServerSettings();
    const next = mergeSettings({ ...current, ...patch });

    ensureConfigDir();
    writeFileSync(SETTINGS_FILE, JSON.stringify(next, null, 2), { mode: 0o600 });
    return next;
}

export { SETTINGS_FILE };

export default {
    getServerSettings,
    setServerSettings,
    SETTINGS_FILE,
    DEFAULT_SETTINGS,
    DEFAULT_MODEL_MAP
};
