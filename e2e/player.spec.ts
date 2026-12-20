import type { Page } from '@playwright/test';
import { expect, silentWav, test } from './fixtures';

// The tracks are answered with twenty seconds of silence (see fixtures.ts).

async function openPlayer(page: Page, isMobile: boolean) {
  await page.goto('/');
  if (isMobile) {
    await page.getByRole('button', { name: 'Open menu' }).click();
    await page.getByRole('dialog', { name: 'Menu' }).getByRole('button', { name: 'Music produced by me' }).click();
    await expect(page.getByRole('dialog', { name: 'Menu' })).toBeHidden();
  } else {
    await page.getByRole('button', { name: 'Open audio player' }).click();
  }
  const player = page.getByRole('region', { name: 'Music player' });
  await expect(player).toBeVisible();
  return player;
}

test.describe('music player', () => {
  test('opens with the track list and the first track current', async ({ page, isMobile }) => {
    const player = await openPlayer(page, isMobile);
    await expect(player.getByText('4 tracks')).toBeVisible();
    await expect(player.getByRole('listitem')).toHaveText([/01\s*Sentient/, /02\s*Neocortex/, /03\s*Terminal/, /04\s*Death's End/]);
    await expect(player.getByRole('button', { name: /Sentient/ })).toHaveAttribute('aria-current', 'true');
    await expect(player.getByRole('slider', { name: 'Position in track' })).toBeAttached();
  });

  test('plays, pauses and shows the length of the track', async ({ page, isMobile }) => {
    const player = await openPlayer(page, isMobile);
    await player.getByRole('button', { name: 'Play', exact: true }).click();
    await expect(player.getByRole('button', { name: 'Pause', exact: true })).toBeVisible();
    await expect(player.getByText('playing')).toBeVisible();
    await expect(player.getByText('0:20')).toBeVisible();
    await player.getByRole('button', { name: 'Pause', exact: true }).click();
    await expect(player.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  });

  test('goes back to Play when a track finishes', async ({ page, isMobile }) => {
    await page.route('**/audio/*', (route) => route.fulfill({ status: 200, contentType: 'audio/wav', body: silentWav(1) }));
    const player = await openPlayer(page, isMobile);
    await player.getByRole('button', { name: 'Play', exact: true }).click();
    await expect(player.getByRole('button', { name: 'Pause', exact: true })).toBeVisible();
    // This stand-in track is one second long.
    await expect(player.getByRole('button', { name: 'Play', exact: true })).toBeVisible({ timeout: 10_000 });
  });

  test('next, previous and the list change the track, wrapping at the ends', async ({ page, isMobile }) => {
    const player = await openPlayer(page, isMobile);
    const current = player.locator('[aria-current="true"]');
    await player.getByRole('button', { name: 'Next track' }).click();
    await expect(current).toContainText('Neocortex');
    await expect(page.locator('audio')).toHaveAttribute('src', '/audio/track1.m4a');
    await player.getByRole('button', { name: 'Previous track' }).click();
    await player.getByRole('button', { name: 'Previous track' }).click();
    await expect(current).toContainText("Death's End");
    await player.getByRole('button', { name: /Terminal/ }).click();
    await expect(current).toContainText('Terminal');
    await expect(player.getByRole('button', { name: 'Pause', exact: true })).toBeVisible();
    await expect(page.locator('audio')).toHaveCount(1);
  });

  test('closes, and on desktop the button to open it comes back', async ({ page, isMobile }) => {
    const player = await openPlayer(page, isMobile);
    await player.getByRole('button', { name: 'Close the music player' }).click();
    await expect(player).toBeHidden();
    if (!isMobile) await expect(page.getByRole('button', { name: 'Open audio player' })).toBeVisible();
  });
});

test.describe('music visualizer', () => {
  async function openVisualizer(page: Page, isMobile: boolean) {
    const player = await openPlayer(page, isMobile);
    await player.getByRole('button', { name: 'Open visualizer' }).click();
    const viz = page.getByRole('dialog', { name: /Music visualizer, playing/ });
    await expect(viz).toBeVisible();
    return { player, viz };
  }

  test('opens over the page for the current song and draws on its canvas', async ({ page, isMobile }) => {
    const { viz } = await openVisualizer(page, isMobile);
    await expect(viz).toHaveAccessibleName('Music visualizer, playing Sentient');
    await expect(viz.getByRole('heading', { name: 'Sentient' })).toBeVisible();
    await expect(viz.getByText('Track 1 of 4')).toBeVisible();
    await expect(viz).toBeFocused();
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden');
    const canvas = viz.locator('canvas');
    await expect(canvas).toBeVisible();
    // Something other than the background has been drawn.
    await expect
      .poll(() =>
        canvas.evaluate((el) => {
          const c = el as HTMLCanvasElement;
          const g = c.getContext('2d')!;
          const { data } = g.getImageData(0, 0, c.width, c.height);
          for (let i = 0; i < data.length; i += 4) if (data[i] > 20 || data[i + 1] > 20 || data[i + 2] > 20) return true;
          return false;
        })
      )
      .toBe(true);
    const box = await viz.boundingBox();
    const view = page.viewportSize()!;
    expect(box?.width).toBe(view.width);
    expect(box?.height).toBe(view.height);
  });

  test('closes with Escape and gives the page its scroll back', async ({ page, isMobile }) => {
    const { viz } = await openVisualizer(page, isMobile);
    await page.keyboard.press('Escape');
    await expect(viz).toBeHidden();
    expect(await page.evaluate(() => document.body.style.overflow)).not.toBe('hidden');
  });

  test('closes with its Close button', async ({ page, isMobile }) => {
    const { viz } = await openVisualizer(page, isMobile);
    await viz.getByRole('button', { name: /Close/ }).click();
    await expect(viz).toBeHidden();
  });

  test('changes song with its own buttons and the arrow keys', async ({ page, isMobile }) => {
    const { viz } = await openVisualizer(page, isMobile);
    await viz.getByRole('button', { name: 'Next track' }).click();
    await expect(viz.getByRole('heading', { level: 2 })).toHaveText('Neocortex');
    await expect(viz.getByText('Track 2 of 4')).toBeVisible();
    await viz.focus();
    await page.keyboard.press('ArrowRight');
    await expect(viz.getByRole('heading', { level: 2 })).toHaveText('Terminal');
    await page.keyboard.press('ArrowLeft');
    await expect(viz.getByRole('heading', { level: 2 })).toHaveText('Neocortex');
    await viz.getByRole('button', { name: 'Previous track' }).click();
    await expect(viz.getByRole('heading', { level: 2 })).toHaveText('Sentient');
  });

  test('plays and pauses with Space and its play button', async ({ page, isMobile }) => {
    const { viz } = await openVisualizer(page, isMobile);
    await viz.focus();
    await page.keyboard.press(' ');
    await expect(viz.getByRole('button', { name: 'Pause', exact: true })).toBeVisible();
    await viz.getByRole('button', { name: 'Pause', exact: true }).click();
    await expect(viz.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  });

  test('keeps keyboard focus inside while it is open', async ({ page, isMobile }) => {
    test.skip(isMobile, 'keyboard focus is a desktop concern');
    const { viz } = await openVisualizer(page, isMobile);
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab');
      expect(await viz.evaluate((el) => el.contains(document.activeElement))).toBe(true);
    }
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('Shift+Tab');
      expect(await viz.evaluate((el) => el.contains(document.activeElement))).toBe(true);
    }
  });

  test('opens with reduced motion too, drawing a still picture', async ({ page, isMobile }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const { viz } = await openVisualizer(page, isMobile);
    await expect(viz.locator('canvas')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(viz).toBeHidden();
  });
});
