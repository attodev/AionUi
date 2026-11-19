// fork(opencode): tests for the hidden settings tabs — see docs/fork/opencode-overlay.md
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SETTINGS_PATH,
  isVisibleSettingsTab,
  removeHiddenSettingsTabs,
  settingsShortcutStyle,
  visibleGroupHeaders,
} from '@renderer/pages/code-start/settingsTabs';
import { BUILTIN_TAB_IDS } from '@renderer/pages/settings/components/SettingsSider';
import { getBuiltinSettingsNavItems } from '@renderer/pages/settings/components/SettingsPageWrapper';

describe('settingsTabs', () => {
  it('hides the agent, remote connection and desktop pet tabs', () => {
    expect(BUILTIN_TAB_IDS.filter((id) => !isVisibleSettingsTab(id))).toEqual(['agent', 'webui', 'pet']);
  });

  it('lands on a visible tab', () => {
    const tab = DEFAULT_SETTINGS_PATH.replace('/settings/', '');
    expect((BUILTIN_TAB_IDS as readonly string[]).includes(tab)).toBe(true);
    expect(isVisibleSettingsTab(tab)).toBe(true);
  });

  it('removes hidden tabs in place and keeps the order', () => {
    const items = [{ id: 'agent' }, { id: 'model' }, { id: 'agent' }, { id: 'about' }];
    removeHiddenSettingsTabs(items);
    expect(items.map((i) => i.id)).toEqual(['model', 'about']);
  });

  it('moves the group header of a hidden tab to the next visible tab', () => {
    const headers = visibleGroupHeaders({ agent: 'core', appearance: 'app' }, ['agent', 'model', 'appearance']);
    expect(headers).toEqual({ model: 'core', appearance: 'app' });
  });

  it('drops the header when the next visible tab starts its own group', () => {
    expect(visibleGroupHeaders({ agent: 'core', appearance: 'app' }, ['agent', 'appearance'])).toEqual({
      appearance: 'app',
    });
  });

  it('does not display a shortcut to a hidden tab and keeps the others as they are', () => {
    const style = { borderWidth: '1px' };
    expect(settingsShortcutStyle('webui', style)).toEqual({ borderWidth: '1px', display: 'none' });
    expect(settingsShortcutStyle('model', style)).toBe(style);
  });

  it('leaves the hidden tabs out of the settings page navigation', () => {
    const ids = getBuiltinSettingsNavItems(true, (key) => key).map((item) => item.id);
    expect(ids).not.toContain('agent');
    expect(ids).not.toContain('webui');
    expect(ids).not.toContain('pet');
    expect(ids).toContain('model');
  });
});
