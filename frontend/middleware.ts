import { NextResponse, type NextRequest } from 'next/server';

/**
 * Lightweight edge guard: bounces visitors without an auth cookie away from
 * app/admin routes. Fine-grained role checks still happen in AuthGuard.
 */
export function middleware(request: NextRequest) {
  const hasSession =
    request.cookies.has('token') || request.cookies.has('user');

  const { pathname } = request.nextUrl;

  const protectedPrefixes = ['/home', '/tutors', '/post', '/create-post', '/meeting', '/chats', '/payment-history', '/profile', '/create-meeting'];
  const isAdminRoute = pathname.startsWith('/dashboard');

  if (!hasSession && (protectedPrefixes.some((p) => pathname.startsWith(p)) || isAdminRoute)) {
    const loginPath = isAdminRoute ? '/admin/login' : '/student/signin';
    const url = request.nextUrl.clone();
    url.pathname = loginPath;
    url.search = '';
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/home/:path*',
    '/tutors/:path*',
    '/post/:path*',
    '/create-post/:path*',
    '/meeting/:path*',
    '/chats/:path*',
    '/payment-history/:path*',
    '/profile/:path*',
    '/create-meeting/:path*',
    '/dashboard/:path*',
  ],
};
