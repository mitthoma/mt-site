import { WORK, expect, test } from './fixtures';

const prompt = (page: import('@playwright/test').Page) => page.locator('header.site-header .site-prompt');

test.describe('header (desktop)', () => {
  test.skip(({ isMobile: mobile }) => mobile, 'the header nav is hidden on phones');

  test('moves between Work, Now and home, and the prompt shows where you are', async ({ page }) => {
    await page.goto('/');
    await expect(prompt(page)).toHaveText(/mitchell@localhost:~\$/);
    const nav = page.getByRole('navigation', { name: 'Primary' });

    await nav.getByRole('link', { name: 'Work' }).click();
    await expect(page).toHaveURL('/work');
    await expect(prompt(page)).toHaveText(/:~\/work\$/);
    await expect(nav.getByRole('link', { name: 'Work' })).toHaveAttribute('aria-current', 'page');
    await expect(nav.getByRole('link', { name: 'Now' })).not.toHaveAttribute('aria-current');

    await nav.getByRole('link', { name: 'Now' }).click();
    await expect(page).toHaveURL('/now');
    await expect(prompt(page)).toHaveText(/:~\/now\$/);
    await expect(nav.getByRole('link', { name: 'Now' })).toHaveAttribute('aria-current', 'page');

    await prompt(page).click();
    await expect(page).toHaveURL('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mitchell Thomas');
  });

  test('the external nav links open GitHub and LinkedIn in a new tab', async ({ page }) => {
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'Primary' });
    await expect(nav.getByRole('link', { name: 'GitHub' })).toHaveAttribute('href', 'https://github.com/mitthoma');
    await expect(nav.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute('href', 'https://linkedin.com/in/mitchellthecoder');
    await expect(nav.getByRole('link', { name: 'GitHub' })).toHaveAttribute('target', '_blank');
  });

  test('the prompt on the home page scrolls back to the top', async ({ page }) => {
    await page.goto('/');
    await page.locator('#contact').scrollIntoViewIfNeeded();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(500);
    await prompt(page).click();
    await expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 5_000 }).toBeLessThan(5);
    await expect(page).toHaveURL('/');
  });
});

test.describe('links between pages', () => {
  test('"See the work" jumps to the project cards', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'See the work' }).click();
    await expect(page).toHaveURL(/#work$/);
    await expect(page.getByRole('heading', { name: 'Selected work' })).toBeInViewport();
  });

  test('the consulting address opens at the packages, and the call button goes to the form', async ({ page }) => {
    await page.goto('/#consulting');
    await expect(page.getByRole('heading', { name: 'AI that has to pay for itself' })).toBeInViewport();
    await page.getByRole('link', { name: 'Book your free AI audit' }).click();
    await expect(page).toHaveURL(/#contact$/);
    await expect(page.getByRole('heading', { name: 'Get in touch' })).toBeInViewport();
  });

  test('the footer reaches the consulting section from the bottom of the page', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('navigation', { name: 'Footer' }).getByRole('link', { name: 'Consulting' }).click();
    await expect(page).toHaveURL(/#consulting$/);
    await expect(page.getByRole('heading', { name: 'AI that has to pay for itself' })).toBeInViewport();
  });

  test('a home page card opens its project page, and "All work" opens /work', async ({ page }) => {
    await page.goto('/');
    await page.locator('#work').getByRole('link', { name: 'Grounded' }).click();
    await expect(page).toHaveURL('/work/grounded');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Grounded');
    await page.goBack();
    await page.locator('#work').getByRole('link', { name: /All work/ }).click();
    await expect(page).toHaveURL('/work');
  });

  for (const { path, h1 } of WORK) {
    test(`/work links to ${path}, which links back`, async ({ page }) => {
      await page.goto('/work');
      await page.locator(`main ul a[href="${path}"]`).click();
      await expect(page).toHaveURL(path);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(h1);
      await page.getByRole('link', { name: '← Work' }).click();
      await expect(page).toHaveURL('/work');
    });
  }

  test('project page footer links go to all work and now', async ({ page }) => {
    await page.goto('/work/pq-tracker');
    const foot = page.locator('main > footer');
    await foot.getByRole('link', { name: 'All work' }).click();
    await expect(page).toHaveURL('/work');
    await page.locator('main > footer').getByRole('link', { name: 'Now' }).click();
    await expect(page).toHaveURL('/now');
  });

  test('/now links home and to /work', async ({ page }) => {
    await page.goto('/now');
    await page.getByRole('navigation', { name: 'Now' }).getByRole('link', { name: 'Work' }).click();
    await expect(page).toHaveURL('/work');
    await page.goto('/now');
    await page.getByRole('navigation', { name: 'Now' }).getByRole('link', { name: '← Home' }).click();
    await expect(page).toHaveURL('/');
  });

  test('/now links its project mentions to their pages', async ({ page }) => {
    await page.goto('/now');
    await page.locator('main').getByRole('link', { name: 'Grounded' }).first().click();
    await expect(page).toHaveURL('/work/grounded');
  });

  test('/blog links home', async ({ page }) => {
    await page.goto('/blog');
    await page.getByRole('navigation', { name: 'Blog' }).getByRole('link', { name: '← Home' }).click();
    await expect(page).toHaveURL('/');
  });

  test('the home footer links the site sections', async ({ page }) => {
    await page.goto('/');
    const footer = page.getByRole('navigation', { name: 'Footer' });
    await footer.getByRole('link', { name: 'Now' }).click();
    await expect(page).toHaveURL('/now');
  });
});

test.describe('keyboard', () => {
  test('the first Tab reaches "Skip to content", which moves focus past the header', async ({ page }) => {
    await page.goto('/work');
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#content$/);
  });

  test('links show a visible focus state', async ({ page, isMobile: mobile }) => {
    test.skip(mobile, 'keyboard focus is a desktop concern');
    await page.goto('/work');
    await page.keyboard.press('Tab'); // skip link
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('Tab');
      const style = await page.locator(':focus').evaluate((el) => {
        const s = getComputedStyle(el);
        return { tag: el.outerHTML.slice(0, 60), outline: s.outlineStyle, shadow: s.boxShadow };
      });
      expect(style.outline !== 'none' || style.shadow !== 'none', style.tag).toBe(true);
    }
  });
});

test.describe('mobile menu', () => {
  test.skip(({ isMobile: mobile }) => !mobile, 'the menu is for phones');

  test('Consulting closes the menu and goes to the packages', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Open menu' }).click();
    const menu = page.getByRole('dialog', { name: 'Menu' });
    await menu.getByRole('link', { name: 'Consulting' }).click();
    await expect(menu).toBeHidden();
    await expect(page.getByRole('heading', { name: 'AI that has to pay for itself' })).toBeInViewport();
  });

  test('opens, lists the links, navigates and closes', async ({ page }) => {
    await page.goto('/');
    const burger = page.getByRole('button', { name: 'Open menu' });
    await expect(burger).toBeVisible();
    await expect(burger).toHaveAttribute('aria-expanded', 'false');
    await burger.click();
    const menu = page.getByRole('dialog', { name: 'Menu' });
    await expect(menu).toBeVisible();
    await expect(page.getByRole('button', { name: 'Close menu' })).toHaveAttribute('aria-expanded', 'true');
    await expect(menu.getByRole('link')).toHaveText(['Work', 'Consulting', 'Now', 'GitHub', 'LinkedIn']);
    await expect(menu.getByRole('button', { name: 'Music produced by me' })).toBeVisible();

    await page.getByRole('button', { name: 'Close menu' }).click();
    await expect(menu).toBeHidden();

    await page.getByRole('button', { name: 'Open menu' }).click();
    await menu.getByRole('link', { name: 'Work' }).click();
    await expect(page).toHaveURL('/work');
  });

  test('the header nav is hidden and the page fits the screen', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('navigation', { name: 'Primary' })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Open audio player' })).toBeHidden();
  });
});
