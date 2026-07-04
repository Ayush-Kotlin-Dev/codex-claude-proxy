/**
 * Settings Route
 * Handles server settings endpoints:
 *   GET  /settings/haiku-model
 *   POST /settings/haiku-model
 *   GET  /settings/account-strategy
 *   POST /settings/account-strategy
 *   GET  /settings/kilo-models
 *   GET  /settings/model-map
 *   POST /settings/model-map
 *   GET  /settings/raw-proxy-logs
 *   POST /settings/raw-proxy-logs
 */

import { getServerSettings, setServerSettings, DEFAULT_MODEL_MAP } from '../server-settings.js';
import { fetchFreeModels } from '../kilo-models.js';

const VALID_STRATEGIES = ['sticky', 'round-robin'];

/**
 * GET /settings/haiku-model
 * Returns the current Haiku/Kilo model selection.
 */
export function handleGetHaikuModel(req, res) {
  const settings = getServerSettings();
  res.json({ success: true, haikuKiloModel: settings.haikuKiloModel });
}

/**
 * POST /settings/haiku-model
 * Updates the Haiku/Kilo model selection.
 * Accepts any model ID string — the UI filters to only show free models.
 */
export async function handleSetHaikuModel(req, res) {
  const { haikuKiloModel } = req.body || {};

  if (!haikuKiloModel || typeof haikuKiloModel !== 'string') {
    return res.status(400).json({
      success: false,
      error: 'haikuKiloModel is required and must be a string'
    });
  }

  // Validate against live free models from Kilo API
  try {
    const freeModels = await fetchFreeModels();
    const validIds = freeModels.map(m => m.id);
    if (!validIds.includes(haikuKiloModel)) {
      return res.status(400).json({
        success: false,
        error: `Model "${haikuKiloModel}" is not a free model. Available: ${validIds.join(', ')}`
      });
    }
  } catch (err) {
    // If API is unreachable, allow any value (user may know what they're doing)
    console.warn(`[Settings] Could not validate model against Kilo API: ${err.message}`);
  }

  const settings = setServerSettings({ haikuKiloModel });
  res.json({ success: true, haikuKiloModel: settings.haikuKiloModel });
}

/**
 * GET /settings/kilo-models
 * Returns the list of free Kilo models from the API.
 */
export async function handleGetKiloModels(req, res) {
  try {
    const freeModels = await fetchFreeModels();
    const settings = getServerSettings();
    res.json({
      success: true,
      models: freeModels,
      current: settings.haikuKiloModel
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: `Failed to fetch models: ${error.message}`
    });
  }
}

/**
 * GET /settings/account-strategy
 * Returns the current account selection strategy.
 */
export function handleGetAccountStrategy(req, res) {
  const settings = getServerSettings();
  res.json({ success: true, accountStrategy: settings.accountStrategy });
}

/**
 * POST /settings/account-strategy
 * Updates the account selection strategy.
 */
export function handleSetAccountStrategy(req, res) {
  const { accountStrategy } = req.body || {};

  if (!VALID_STRATEGIES.includes(accountStrategy)) {
    return res.status(400).json({
      success: false,
      error: `Invalid accountStrategy. Use one of: ${VALID_STRATEGIES.join(', ')}`
    });
  }

  const settings = setServerSettings({ accountStrategy });
  res.json({ success: true, accountStrategy: settings.accountStrategy });
}

/**
 * GET /settings/model-map
 * Returns the current model mapping configuration.
 */
export function handleGetModelMap(req, res) {
  const settings = getServerSettings();

  res.json({
    success: true,
    modelMap: settings.modelMap,
    defaultCodexModel: settings.defaultCodexModel
  });
}

/**
 * POST /settings/model-map
 * Updates model mapping configuration.
 *
 * Body:
 * {
 *   "modelMap": { "sonnet": "gpt-5.5", "opus": "gpt-5.5" },
 *   "defaultCodexModel": "gpt-5.2",
 *   "reset": false
 * }
 *
 * By default, modelMap is merged into the existing map. Use reset=true to
 * reset to built-in defaults before applying the provided modelMap.
 */
export function handleSetModelMap(req, res) {
  const { modelMap, defaultCodexModel, reset = false } = req.body || {};
  const current = getServerSettings();
  const patch = {};

  if (defaultCodexModel !== undefined) {
    if (!defaultCodexModel || typeof defaultCodexModel !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'defaultCodexModel must be a non-empty string'
      });
    }
    patch.defaultCodexModel = defaultCodexModel;
  }

  if (modelMap !== undefined) {
    if (typeof modelMap !== 'object' || modelMap === null || Array.isArray(modelMap)) {
      return res.status(400).json({
        success: false,
        error: 'modelMap must be an object of { requestedModel: upstreamModel }'
      });
    }

    for (const [key, value] of Object.entries(modelMap)) {
      if (!key || typeof key !== 'string' || !value || typeof value !== 'string') {
        return res.status(400).json({
          success: false,
          error: 'modelMap keys and values must be non-empty strings'
        });
      }
    }

    patch.modelMap = {
      ...(reset ? DEFAULT_MODEL_MAP : current.modelMap),
      ...modelMap
    };
  } else if (reset) {
    patch.modelMap = DEFAULT_MODEL_MAP;
  }

  const settings = setServerSettings(patch);

  res.json({
    success: true,
    modelMap: settings.modelMap,
    defaultCodexModel: settings.defaultCodexModel
  });
}

/**
 * GET /settings/raw-proxy-logs
 * Returns whether raw proxy payload logging is enabled.
 */
export function handleGetRawProxyLogs(req, res) {
  const settings = getServerSettings();
  res.json({ success: true, logRawProxyPayloads: settings.logRawProxyPayloads === true });
}

/**
 * POST /settings/raw-proxy-logs
 * Enables or disables raw proxy payload logging.
 */
export function handleSetRawProxyLogs(req, res) {
  const { enabled } = req.body || {};

  if (typeof enabled !== 'boolean') {
    return res.status(400).json({
      success: false,
      error: 'enabled must be a boolean'
    });
  }

  const settings = setServerSettings({ logRawProxyPayloads: enabled });
  res.json({ success: true, logRawProxyPayloads: settings.logRawProxyPayloads === true });
}

export default {
  handleGetHaikuModel,
  handleSetHaikuModel,
  handleGetKiloModels,
  handleGetAccountStrategy,
  handleSetAccountStrategy,
  handleGetModelMap,
  handleSetModelMap,
  handleGetRawProxyLogs,
  handleSetRawProxyLogs
};
