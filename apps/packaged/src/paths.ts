import { homedir } from "node:os";
import { isAbsolute, join, win32 } from "node:path";

import { APP_KEYS } from "@open-design/sidecar-proto";

import type { PackagedConfig } from "./config.js";

export type PackagedNamespacePaths = {
  cacheRoot: string;
  desktopIdentityPath: string;
  desktopLogPath: string;
  dataRoot: string;
  desktopLogsRoot: string;
  electronSessionDataRoot: string;
  electronUserDataRoot: string;
  headlessIdentityPath: string;
  logsRoot: string;
  namespaceRoot: string;
  resourceRoot: string;
  runtimeRoot: string;
  updateRoot: string;
  webIdentityPath: string;
};

const HOME_BARE_TOKENS = new Set(["~", "$HOME", "${HOME}"]);
const HOME_PREFIX_RE = /^(~|\$\{HOME\}|\$HOME)[/\\](.*)$/;

function expandHomePrefix(raw: string): string {
  if (HOME_BARE_TOKENS.has(raw)) return homedir();
  const match = HOME_PREFIX_RE.exec(raw);
  if (match) return join(homedir(), match[2] ?? "");
  return raw;
}

function isAlreadyScopedPackagedDataRoot(raw: string, namespace: string): boolean {
  const parts = raw.replace(/[\\/]+$/g, "").split(/[\\/]+/);
  const last = parts.length - 1;
  return parts[last - 2] === "namespaces" && parts[last - 1] === namespace && parts[last] === "data";
}

function resolvePackagedDataRoot(
  config: Pick<PackagedConfig, "namespaceBaseRoot">,
  namespace: string,
  env: NodeJS.ProcessEnv = {},
): string {
  const odDataDir = env.OD_DATA_DIR?.trim();
  if (odDataDir) {
    const expanded = expandHomePrefix(odDataDir);
    if (!isAbsolute(expanded) && !win32.isAbsolute(expanded)) {
      throw new Error("OD_DATA_DIR must be an absolute path in packaged mode.");
    }
    if (isAlreadyScopedPackagedDataRoot(expanded, namespace)) {
      return expanded;
    }
    return join(expanded, "namespaces", namespace, "data");
  }
  return join(config.namespaceBaseRoot, namespace, "data");
}

export function resolvePackagedNamespacePaths(
  config: PackagedConfig,
  namespace = config.namespace,
  env: NodeJS.ProcessEnv = {},
): PackagedNamespacePaths {
  const namespaceRoot = join(config.namespaceBaseRoot, namespace);

  return {
    cacheRoot: join(namespaceRoot, "cache"),
    desktopIdentityPath: join(namespaceRoot, "runtime", "desktop-root.json"),
    desktopLogPath: join(namespaceRoot, "logs", APP_KEYS.DESKTOP, "latest.log"),
    dataRoot: resolvePackagedDataRoot(config, namespace, env),
    desktopLogsRoot: join(namespaceRoot, "logs", APP_KEYS.DESKTOP),
    electronSessionDataRoot: join(namespaceRoot, "user-data", "session"),
    electronUserDataRoot: join(namespaceRoot, "user-data"),
    headlessIdentityPath: join(namespaceRoot, "runtime", "headless-root.json"),
    logsRoot: join(namespaceRoot, "logs"),
    namespaceRoot,
    resourceRoot: config.resourceRoot,
    runtimeRoot: join(namespaceRoot, "runtime"),
    updateRoot: join(namespaceRoot, "updates"),
    webIdentityPath: join(namespaceRoot, "runtime", "web-root.json"),
  };
}
