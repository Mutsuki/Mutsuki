import './index.css';
import { StrictMode, type CSSProperties } from 'react';
import { createRoot } from 'react-dom/client';
import { ContributionGraph, type ContributionDay } from '@/components/ui/contribution-graph';

const RICUI_THEME: CSSProperties = {
  ['--brand' as string]: '#9c27b0',
  ['--surface' as string]: '#111111',
  ['--surface-subtle' as string]: '#0a0a0a',
  ['--foreground' as string]: '#dddddd',
  ['--foreground-muted' as string]: '#888888',
  ['--border' as string]: '#333333',
  ['--font-mono' as string]: "'JetBrains Mono', ui-monospace, monospace",
  ['--font-sans' as string]: 'system-ui, sans-serif',
  width: '100%',
  maxWidth: '100%',
};

export function mountContributionGraph(
  root: HTMLElement,
  data: ContributionDay[],
  endDate?: string,
) {
  createRoot(root).render(
    <StrictMode>
      <ContributionGraph
        data={data}
        endDate={endDate}
        title="Contribution activity"
        animation="always"
        className="mutsuki-contrib-graph"
        style={RICUI_THEME}
      />
    </StrictMode>,
  );
}

function isLocalPreview() {
  const host = globalThis.location?.hostname ?? '';
  return host === 'localhost' || host === '127.0.0.1';
}

/** 本地无 GraphQL 数据时展示组件效果（仅 dev host） */
function mockContributionDays(): ContributionDay[] {
  const end = new Date();
  const days: ContributionDay[] = [];
  for (let i = 364; i >= 0; i--) {
    const d = new Date(end);
    d.setUTCDate(d.getUTCDate() - i);
    const date = d.toISOString().slice(0, 10);
    const roll = Math.random();
    const count = roll > 0.55 ? Math.floor(Math.random() * 12) : roll > 0.35 ? 1 : 0;
    days.push({ date, count });
  }
  return days;
}

async function loadContributionDays(): Promise<{ days: ContributionDay[]; endDate?: string }> {
  try {
    const res = await fetch('./data.json', { cache: 'no-store' });
    if (!res.ok) return { days: [] };
    const json = await res.json();
    let days = Array.isArray(json.cg) ? json.cg : [];
    const endDate =
      typeof json.updated_at === 'string' ? json.updated_at.slice(0, 10) : undefined;
    if (!days.length && isLocalPreview()) {
      days = mockContributionDays();
      return { days, endDate: endDate ?? new Date().toISOString().slice(0, 10) };
    }
    return { days, endDate };
  } catch {
    if (isLocalPreview()) {
      return { days: mockContributionDays(), endDate: new Date().toISOString().slice(0, 10) };
    }
    return { days: [] };
  }
}

function showFallback() {
  const img = document.getElementById('gh-chart');
  const root = document.getElementById('contrib-ricoui-root');
  if (root) root.hidden = true;
  if (img instanceof HTMLImageElement) {
    img.hidden = false;
    if (!img.src) img.src = 'https://ghchart.rshah.org/Mutsuki';
  }
}

function revealRicoui(root: HTMLElement) {
  const img = document.getElementById('gh-chart');
  root.hidden = false;
  if (img instanceof HTMLImageElement) img.hidden = true;
}

async function boot() {
  const root = document.getElementById('contrib-ricoui-root');
  if (!root) return;

  const { days, endDate } = await loadContributionDays();
  if (!days.length) {
    showFallback();
    return;
  }

  root.setAttribute('aria-busy', 'false');
  revealRicoui(root);

  try {
    mountContributionGraph(root, days, endDate);
  } catch (err) {
    console.error('Ricoui contribution graph failed to mount', err);
    showFallback();
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => void boot());
} else {
  void boot();
}