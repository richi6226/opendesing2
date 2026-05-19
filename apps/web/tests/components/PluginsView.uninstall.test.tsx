// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { InstalledPluginRecord } from '@open-design/contracts';

import { PluginsView } from '../../src/components/PluginsView';

function makePlugin(id: string, title: string): InstalledPluginRecord {
  return {
    id,
    title,
    version: '1.0.0',
    sourceKind: 'user',
    source: `/tmp/${id}`,
    trust: 'trusted',
    capabilitiesGranted: ['prompt:inject'],
    fsPath: `/tmp/${id}`,
    installedAt: 0,
    updatedAt: 0,
    manifest: {
      name: id,
      title,
      version: '1.0.0',
      description: `${title} fixture`,
      tags: ['fixture'],
      od: {
        kind: 'scenario',
        taskKind: 'new-generation',
        useCase: {
          query: `Hydrated query from ${title}`,
        },
      },
    },
  };
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('PluginsView uninstall', () => {
  it('confirms before uninstalling an installed user plugin and refreshes the list', async () => {
    const plugin = makePlugin('fixture-plugin', 'Fixture Plugin');
    let uninstalled = false;
    const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
      const url = input.toString();

      if (url === '/api/plugins' && (!init || init.method === undefined)) {
        return new Response(JSON.stringify({ plugins: uninstalled ? [] : [plugin] }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }

      if (url === '/api/plugins/fixture-plugin/uninstall' && init?.method === 'POST') {
        uninstalled = true;
        return new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }

      if (url === '/api/marketplaces' && (!init || init.method === undefined)) {
        return new Response(JSON.stringify({ marketplaces: [] }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }

      throw new Error(`unexpected fetch ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('IntersectionObserver', class {
      observe() {}
      disconnect() {}
      unobserve() {}
    });

    render(<PluginsView />);

    const uninstallButton = await screen.findByRole('button', {
      name: 'Uninstall Fixture Plugin',
    });

    fireEvent.click(uninstallButton);

    const dialog = await screen.findByRole('dialog', {
      name: 'Uninstall Fixture Plugin',
    });
    expect(dialog.textContent).toContain('Fixture Plugin');

    fireEvent.click(screen.getByRole('button', { name: 'Uninstall plugin' }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/plugins/fixture-plugin/uninstall',
        { method: 'POST' },
      );
    });
    const uninstallCallIndex = fetchMock.mock.calls.findIndex(([input, init]) => (
      input.toString() === '/api/plugins/fixture-plugin/uninstall' && init?.method === 'POST'
    ));
    await waitFor(() => {
      expect(fetchMock.mock.calls.some(([input, init], index) => (
        index > uninstallCallIndex
        && input.toString() === '/api/marketplaces'
        && (!init || init.method === undefined)
      ))).toBe(true);
    });
    await waitFor(() => {
      expect(screen.queryByText('Fixture Plugin')).toBeNull();
    });
    expect(screen.getByText('Uninstalled Fixture Plugin.')).toBeTruthy();
  });
});
