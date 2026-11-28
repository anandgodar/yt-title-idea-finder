import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const HEADER = 'Title,Pattern,Characters,Curiosity,Clarity,Length,Power Words,Keyword Match,Total';
const POLISH_HELP = 'AI polish needs an API key configured locally. Everything else works without it.';

test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

test('main flow works offline with no API key (smoke)', async ({ page, baseURL }) => {
  // Record every request: all must go to the preview server, none to api.anthropic.com (FR-031, SC-007).
  const requests: string[] = [];
  page.on('request', (req) => requests.push(req.url()));

  await page.goto('/');
  await expect(page).toHaveTitle('YouTube Title Idea Finder');

  // Before any generation, Export is disabled (FR-024).
  await expect(page.getByRole('button', { name: 'Export CSV' })).toBeDisabled();

  // Generate
  await page.getByRole('textbox', { name: 'Topic or niche' }).fill('home espresso for beginners');
  await page.getByRole('button', { name: 'Generate' }).click();
  const list = page.getByRole('list', { name: 'Title ideas' });
  const items = list.locator(':scope > li');
  await expect(items).toHaveCount(20);
  await expect(list.getByRole('listitem')).toHaveCount(20);

  // Expand one explanation and see the formula.
  const firstItem = items.first();
  const toggle = firstItem.getByRole('button', { name: 'Why this score' });
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  const firstTitle = (await firstItem.locator('.idea-title').textContent())!.trim();
  const panel = page.getByRole('region', { name: firstTitle });
  await expect(panel).toBeVisible();
  await expect(panel.locator('.formula')).toContainText(/\(\d+ \+ \d+ \+ \d+ \+ \d+ \+ \d+\) \/ 5 = \d+/);

  // Escape collapses and returns focus to the toggle.
  await panel.click();
  await page.keyboard.press('Escape');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(toggle).toBeFocused();
  await toggle.click();

  // Filter: Versus → 4 of 20
  await page.getByRole('combobox', { name: 'Pattern' }).selectOption({ label: 'Versus' });
  await expect(page.getByTestId('match-count')).toHaveText('Showing 4 of 20');
  await expect(items).toHaveCount(4);
  for (const badge of await items.locator('.badge-pattern').allTextContents()) expect(badge).toBe('Versus');

  // Sort high → low; filter stays applied.
  await page.getByRole('combobox', { name: 'Sort' }).selectOption({ label: 'Score: high to low' });
  await expect(page.getByTestId('match-count')).toHaveText('Showing 4 of 20');
  const totals = (await items.locator('.idea-total-value').allTextContents()).map(Number);
  expect(totals).toEqual([...totals].sort((a, b) => b - a));

  // Copy the first visible title.
  const copyItem = items.first();
  const copyTitle = (await copyItem.locator('.idea-title').textContent())!.trim();
  await copyItem.getByRole('button', { name: 'Copy title' }).click();
  await expect(copyItem.getByText('Copied', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(copyTitle);
  await expect(page.locator('[aria-live="polite"]')).toContainText(`Copied: ${copyTitle}`);

  // Export CSV: all 20 rows (ignoring the filter), BOM, CRLF, exact header.
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Export CSV' }).click(),
  ]);
  expect(download.suggestedFilename()).toBe('title-ideas-home-espresso-for-beginners.csv');
  const bytes = await readFile((await download.path())!);
  expect([...bytes.subarray(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
  const text = bytes.subarray(3).toString('utf8');
  const lines = text.split('\r\n');
  expect(lines).toHaveLength(22);
  expect(lines[21]).toBe('');
  expect(lines[0]).toBe(HEADER);
  expect(text.endsWith('\r\n')).toBe(true);

  // AI polish is disabled with its explanation.
  const polish = page.getByRole('switch', { name: 'AI polish' });
  await expect(polish).toBeDisabled();
  await expect(polish).not.toBeChecked();
  await expect(polish).toHaveAccessibleDescription(POLISH_HELP);
  await expect(page.getByText(POLISH_HELP)).toBeVisible();

  // Accessibility: 0 axe violations with results, toolbar and an open panel on screen (SC-008).
  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);

  // Network: only the preview origin was contacted.
  const origin = new URL(baseURL!).origin;
  expect(requests.length).toBeGreaterThan(0);
  for (const url of requests) {
    if (url.startsWith('data:') || url.startsWith('blob:')) continue;
    expect(new URL(url).origin, url).toBe(origin);
  }
  expect(requests.some((u) => u.includes('anthropic.com'))).toBe(false);
});
