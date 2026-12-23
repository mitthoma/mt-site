import { PAGES, expect, scrollsSideways, test } from './fixtures';

test.describe('every page', () => {
  for (const { path, h1 } of PAGES) {
    test(`${path} loads, has one h1, a main landmark and no sideways scroll`, async ({ page }) => {
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(h1);
      await expect(page.locator('main#content')).toHaveCount(1);
      await expect(page).toHaveTitle(/Mitchell Thomas|Coming soon/);
      expect(await scrollsSideways(page)).toBe(false);
    });

    test(`${path} gives every link and button a name, and every image alt text`, async ({ page }) => {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      const unnamed = await page.evaluate(() => {
        const out: string[] = [];
        document.querySelectorAll<HTMLElement>('a[href], button').forEach((el) => {
          if (el.closest('[aria-hidden="true"]')) return;
          const name = (el.getAttribute('aria-label') ?? el.textContent ?? '').trim();
          if (!name) out.push(el.outerHTML.slice(0, 120));
        });
        document.querySelectorAll('img').forEach((img) => {
          if (!img.hasAttribute('alt')) out.push(img.outerHTML.slice(0, 120));
        });
        return out;
      });
      expect(unnamed).toEqual([]);
    });

    test(`${path} opens external links in a new tab without an opener`, async ({ page }) => {
      await page.goto(path);
      const bad = await page.evaluate(() =>
        Array.from(document.querySelectorAll<HTMLAnchorElement>('a[href^="http"]'))
          .filter((a) => new URL(a.href).origin !== location.origin)
          .filter((a) => a.target !== '_blank' || !/noopener/.test(a.rel))
          .map((a) => a.href)
      );
      expect(bad).toEqual([]);
    });
  }
});

test.describe('metadata', () => {
  test('home has its description, canonical, share image and Person schema', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle('Mitchell Thomas — Senior Full-Stack & AI Engineer');
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /Senior full-stack and AI engineer/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /^https:\/\/mitchell-codes\.com\/?$/);
    await expect(page.locator('meta[property="og:image"]').first()).toHaveAttribute('content', /\/opengraph-image/);
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', '/images/site.webmanifest');
    const person = await page.locator('script[type="application/ld+json"]').first().textContent();
    expect(JSON.parse(person ?? '{}')).toMatchObject({ '@type': 'Person', name: 'Mitchell Thomas' });
  });

  for (const path of ['/work', '/now', '/blog']) {
    test(`${path} keeps the site share image while setting its own title`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator('meta[property="og:image"]').first()).toHaveAttribute('content', /\/opengraph-image/);
      await expect(page.locator('meta[name="twitter:image"]').first()).toHaveAttribute('content', /\/opengraph-image/);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://mitchell-codes.com${path}`);
    });
  }

  test('a project page has its own share image and SoftwareSourceCode schema', async ({ page }) => {
    await page.goto('/work/grounded');
    await expect(page).toHaveTitle('Grounded · Mitchell Thomas');
    await expect(page.locator('meta[property="og:image"]').first()).toHaveAttribute('content', /\/work\/grounded\/opengraph-image/);
    const schemas = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(schemas.map((s) => JSON.parse(s)['@type'])).toContain('SoftwareSourceCode');
  });

  test('the blog advertises its RSS feed', async ({ page }) => {
    await page.goto('/blog');
    await expect(page.locator('link[type="application/rss+xml"]')).toHaveAttribute('href', 'https://mitchell-codes.com/blog/rss.xml');
  });

  test('the 404 page asks not to be indexed', async ({ page, problems }) => {
    await page.goto('/no-such-page');
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute('content', /noindex/);
    problems.list = problems.list.filter((p) => !/status of 404/.test(p));
  });
});

test.describe('home page content', () => {
  test('has the hero, about, work, consulting, experience, contact and footer', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Senior Full-Stack & AI Engineer', { exact: false }).first()).toBeVisible();
    for (const name of ['Not without someone checking', 'Selected work', 'AI that has to pay for itself', 'Work and education', 'Get in touch']) {
      await expect(page.getByRole('heading', { level: 2, name })).toBeAttached();
    }
    await expect(page.locator('footer').last()).toContainText(`© ${new Date().getFullYear()} Mitchell Thomas`);
  });

  test('shows a card for each project with a typed terminal', async ({ page }) => {
    await page.goto('/');
    const cards = page.locator('#work article');
    await expect(cards).toHaveCount(4);
    for (const name of ['Post-Quantum Tracker', 'nightshift', 'Data Centers Near Me', 'Grounded']) {
      await expect(page.locator('#work').getByRole('link', { name })).toHaveAttribute('href', /^\/work\//);
    }
    // Typing starts once a card is on screen.
    await page.locator('#work').scrollIntoViewIfNeeded();
    await expect(cards.first()).toContainText('$ node scanner/scan.ts', { timeout: 10_000 });
  });

  test('lists the writing with links to Medium', async ({ page }) => {
    await page.goto('/');
    const rows = page.locator('#about ul li a');
    await expect(rows).toHaveCount(6);
    for (const href of await rows.evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).href))) {
      expect(href).toMatch(/^https:\/\/(becominghuman\.ai|mitchellthecoder\.medium\.com)\//);
    }
  });
});

test.describe('project pages', () => {
  test('the /work index lists every project and links to it', async ({ page }) => {
    await page.goto('/work');
    const links = page.locator('main ul li a');
    await expect(links).toHaveCount(4);
    await expect(links).toHaveText([/Post-Quantum Tracker/, /nightshift/, /Data Centers Near Me/, /Grounded/]);
  });

  test('a project page has every section, the numbers and the source link', async ({ page }) => {
    await page.goto('/work/pq-tracker');
    for (const name of ['Why', 'How it works', 'What went wrong', 'Shipped so far', 'Run it yourself']) {
      await expect(page.getByRole('heading', { level: 2, name })).toBeVisible();
    }
    await expect(page.getByRole('region', { name: 'Numbers' }).locator('dt').first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Source on GitHub' })).toHaveAttribute('href', 'https://github.com/mitthoma/pq-tracker');
    await expect(page.getByRole('link', { name: 'Open the live site' })).toHaveAttribute('href', 'https://pq.mitchell-codes.com');
    await expect(page.getByLabel('Commands to run it')).toBeVisible();
    await expect(page.getByText(/^Updated [A-Z][a-z]{2} \d{1,2}, \d{4}$/)).toBeVisible();
  });

  test('a project with no live site shows only the source link', async ({ page }) => {
    await page.goto('/work/nightshift');
    await expect(page.getByRole('link', { name: 'Open the live site' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Source on GitHub' })).toBeVisible();
  });
});

test.describe('now and blog', () => {
  test('/now shows when it was updated and the weekly paragraphs', async ({ page }) => {
    await page.goto('/now');
    await expect(page.locator('main time')).toHaveAttribute('datetime', /^\d{4}-\d{2}-\d{2}$/);
    await expect(page.getByText('Building:')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Source on GitHub' })).toHaveAttribute('href', /src\/content\/now\.mdx$/);
  });

  test('/blog shows its empty state while there are no posts, and the RSS link', async ({ page }) => {
    await page.goto('/blog');
    await expect(page.getByText('nothing here yet')).toBeVisible();
    await expect(page.getByRole('link', { name: 'RSS' })).toHaveAttribute('href', '/blog/rss.xml');
  });
});

test.describe('not found', () => {
  for (const path of ['/no-such-page', '/work/no-such-project', '/blog/no-such-post', '/work/pq-tracker/extra']) {
    test(`${path} answers 404 with the site's 404 page`, async ({ page, problems }) => {
      const res = await page.goto(path);
      expect(res?.status()).toBe(404);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('404');
      await expect(page.getByRole('status')).toContainText('No such file or directory');
      const nav = page.getByRole('navigation', { name: 'Where to go instead' });
      await expect(nav.getByRole('link')).toHaveText(['← Home', 'Work', 'Now', 'GitHub']);
      // The browser logs the 404 response itself; that is the point of this page.
      problems.list = problems.list.filter((p) => !/status of 404/.test(p));
    });
  }

  test('the 404 page links back home', async ({ page, problems }) => {
    await page.goto('/no-such-page');
    await page.getByRole('link', { name: '← Home' }).click();
    await expect(page).toHaveURL('/');
    problems.list = problems.list.filter((p) => !/status of 404/.test(p));
  });
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('home loads cleanly and the project terminals show their whole text at once', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.locator('#work').scrollIntoViewIfNeeded();
    await expect(page.locator('#work article').first()).toContainText('wrote latest.json, history.json, changes.json');
  });
});
