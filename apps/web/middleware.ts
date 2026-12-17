import { NextResponse, type NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";
import { esRutaDeEscaner } from "./lib/seguridad/escaneres";

const intlMiddleware = createMiddleware(routing);

export default function middleware(request: NextRequest) {
  if (esRutaDeEscaner(request.nextUrl.pathname)) {
    return new NextResponse(null, { status: 404 });
  }
  return intlMiddleware(request);
}

export const config = {
  matcher: [
    "/((?!_next|_vercel|api|.*\\..*).*)",
    // Rutas con punto que el matcher anterior deja pasar de largo y que solo buscan los escáneres.
    "/(.*(?:wp-admin|wp-login|wp-content|wp-includes|wp-json|xmlrpc\\.php|wlwmanifest\\.xml|phpmyadmin|\\.env|\\.git|\\.php).*)",
  ],
};
