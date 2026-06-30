import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';
import { CONFIG_DIR } from './account-manager.js';

const SETTINGS_FILE = join(CONFIG_DIR, 'settings.json');

export const DEFAULT_MODEL_MAP = {
    'claude-opus-4-6': 'gpt-5.3-codex',
    'claude-opus-4-6-20250219': 'gpt-5.3-codex',
    'claude-sonnet-4-6': 'gpt-5.2',
    'claude-sonnet-4-6-20250219': 'gpt-5.2',
    'claude-haiku-4-5': 'kilo',
    'claude-haiku-4-5-20250219': 'kilo',

    'claude-opus-4-6-1m': 'gpt-5.3-codex',
    'claude-sonnet-4-6-1m': 'gpt-5.2',

    'claude-opus-4-5': 'gpt-5.3-codex',
    'claude-opus-4-5-20250514': 'gpt-5.3-codex',
    'claude-sonnet-4-5': 'gpt-5.2',
    'claude-sonnet-4-5-20250514': 'gpt-5.2',
    'claude-sonnet-4-20250514': 'gpt-5.2',
    'claude-haiku-4-20250514': 'kilo',
    'claude-haiku-3-5-20250514': 'kilo',

    'claude-3-5-sonnet-20240620': 'gpt-5.2',
    'claude-3-opus-20240229': 'gpt-5.3-codex',
    'claude-3-sonnet-20240229': 'gpt-5.2',
    'claude-3-haiku-20240307': 'kilo',

    sonnet: 'gpt-5.2',
    opus: 'gpt-5.3-codex',
    haiku: 'kilo'
};

export const DEFAULT_SETTINGS = {
    haikuKiloModel: 'minimax/minimax-m2.5:free',
    accountStrategy: 'sticky',
    defaultCodexModel: 'gpt-5.2',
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
