/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

// fork(opencode): hides settings tabs this build does not offer — see docs/fork/opencode-overlay.md

import type React from 'react';

/**
 * Builtin settings tabs that are not listed in the settings navigation:
 * Agents (`agent`), Remote connection (`webui`) and Desktop pet (`pet`).
 */
const HIDDEN_SETTINGS_TAB_IDS: ReadonlySet<string> = new Set(['agent', 'webui', 'pet']);

/** Where the settings entry points land; upstream lands on the hidden Agents tab. */
export const DEFAULT_SETTINGS_PATH = '/settings/model';

/** True when a builtin settings tab should be listed in the settings navigation. */
export function isVisibleSettingsTab(id: string): boolean {
  return !HIDDEN_SETTINGS_TAB_IDS.has(id);
}

/** Drops hidden tabs from a navigation list in place. */
export function removeHiddenSettingsTabs(items: Array<{ id: string }>): void {
  for (let i = items.length - 1; i >= 0; i--) {
    if (!isVisibleSettingsTab(items[i].id)) items.splice(i, 1);
  }
}

/**
 * A group header is keyed by the first tab of its group. When that tab is hidden, the
 * header is re-keyed to the next visible tab so the group keeps its title.
 */
export function visibleGroupHeaders(
  headers: Record<string, string>,
  orderedIds: readonly string[]
): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [id, headerKey] of Object.entries(headers)) {
    if (isVisibleSettingsTab(id)) {
      result[id] = headerKey;
      continue;
    }
    const next = orderedIds.slice(orderedIds.indexOf(id) + 1).find(isVisibleSettingsTab);
    // Never take over a tab that starts its own group.
    if (next && !(next in headers)) result[next] = headerKey;
  }
  return result;
}

/**
 * Style for a shortcut that opens a settings tab from outside the settings page:
 * unchanged when the tab is visible, not displayed when the tab is hidden.
 */
export function settingsShortcutStyle(id: string, style: React.CSSProperties): React.CSSProperties {
  return isVisibleSettingsTab(id) ? style : { ...style, display: 'none' };
}
