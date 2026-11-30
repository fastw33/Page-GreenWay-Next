import createMiddleware from "next-intl/middleware";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  localizedMaterialSlugs,
  materialRoutePrefix,
} from "./config/localizedMaterialSlugs";
import { localizedPath } from "./i18n/localizedPaths";
import { routing } from "./i18n/routing";

const intlMiddleware = createMiddleware(routing);
const materialPaths = new Set(
  localizedMaterialSlugs.flatMap(({ esSlug, enSlug }) => [
    `/${esSlug}`,
    `/en/${enSlug}`,
  ]),
);

export default function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // The material renderer is reached only through rewrites of published URLs.
  if (/^(?:\/[^/]+)?\/materiales\/[^/]+$/.test(pathname)) {
    return NextResponse.rewrite(new URL("/_not-found", request.url), {
      status: 404,
    });
  }

  const locale = pathname === "/en" || pathname.startsWith("/en/") ? "en" : "es";
  const unprefixedPath = pathname.replace(/^\/(?:es|en)(?=\/|$)/, "");
  const canonicalPath = localizedPath(locale, unprefixedPath);

  if (pathname !== canonicalPath) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = canonicalPath;

    return NextResponse.redirect(redirectUrl, 308);
  }

  const response = intlMiddleware(request);
  if (!response.ok) {
    return response;
  }

  let decodedPath: string;
  try {
    decodedPath = decodeURI(pathname);
  } catch {
    return response;
  }

  if (!materialPaths.has(decodedPath)) {
    return response;
  }

  const destination = request.nextUrl.clone();
  const material = decodedPath.slice(decodedPath.lastIndexOf("/") + 1);
  destination.pathname = `/${locale}${materialRoutePrefix}/${material}`;
  return NextResponse.rewrite(destination, { headers: response.headers });
}

export const config = {
  matcher: [
    "/((?!api|trpc|_next|_vercel|.*\\..*).*)",
    "/:locale/materiales/:material",
  ],
};
