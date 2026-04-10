/**
 * Auth resolution for Apify API access.
 *
 * Resolution order:
 * 1. ~/.gstack/apify.json → { "api_key": "apify_api_..." }
 * 2. APIFY_API_KEY environment variable
 * 3. null (caller handles guided setup or fallback)
 */

import fs from "fs";
import path from "path";

const CONFIG_PATH = path.join(process.env.HOME || "~", ".gstack", "apify.json");

export function resolveApiKey(): string | null {
  // 1. Check ~/.gstack/apify.json
  try {
    if (fs.existsSync(CONFIG_PATH)) {
      const content = fs.readFileSync(CONFIG_PATH, "utf-8");
      const config = JSON.parse(content);
      if (config.api_key && typeof config.api_key === "string") {
        return config.api_key;
      }
    }
  } catch {
    // Fall through to env var
  }

  // 2. Check environment variable
  if (process.env.APIFY_API_KEY) {
    return process.env.APIFY_API_KEY;
  }

  return null;
}

/**
 * Save an API key to ~/.gstack/apify.json with 0600 permissions.
 */
export function saveApiKey(key: string): void {
  const dir = path.dirname(CONFIG_PATH);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  fs.writeFileSync(CONFIG_PATH, JSON.stringify({ api_key: key }, null, 2));
  fs.chmodSync(CONFIG_PATH, 0o600);
}

/**
 * Get API key or exit with setup instructions.
 */
export function requireApiKey(): string {
  const key = resolveApiKey();
  if (!key) {
    console.error("No Apify API key found.");
    console.error("");
    console.error('Save to ~/.gstack/apify.json: { "api_key": "apify_api_..." }');
    console.error("  or set APIFY_API_KEY environment variable");
    console.error("");
    console.error("Get a key at: https://console.apify.com/account/integrations");
    process.exit(1);
  }
  return key;
}
