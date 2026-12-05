import { NextResponse, type NextRequest } from 'next/server';
import { COMING_SOON } from '@/lib/comingSoon';

/**
 * While COMING_SOON is on:
 *   /            shows the coming-soon page (the address stays "/")
 *   /api/*       answers 404, so the contact form endpoint is closed
 *   anything else is sent back to "/" with a temporary redirect (307),
 *                so old links recover on their own when the site returns
 */
export function middleware(request: NextRequest) {
  if (!COMING_SOON) return NextResponse.next();

  const { pathname } = request.nextUrl;

  if (pathname === '/') {
    return NextResponse.rewrite(new URL('/coming-soon', request.url));
  }
  if (pathname.startsWith('/api/')) {
    return new NextResponse(null, { status: 404 });
  }
  return NextResponse.redirect(new URL('/', request.url), 307);
}

export const config = {
  // Skip build assets, favicons, robots, the sitemap, the share image and the
  // coming-soon page itself. Everything else goes through the function above.
  matcher: ['/((?!_next/|images/|favicon.ico|robots.txt|sitemap.xml|opengraph-image|coming-soon).*)'],
};
