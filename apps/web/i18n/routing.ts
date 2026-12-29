import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["es", "en"],
  defaultLocale: "es",
  localePrefix: "always",
  // next-intl 4 usa por defecto una cookie de sesión: sin esto, el idioma elegido se olvida al cerrar el navegador.
  localeCookie: { maxAge: 60 * 60 * 24 * 365 },
  pathnames: {
    "/": "/",
    "/personajes": {
      es: "/personajes",
      en: "/characters",
    },
    "/personajes/[slug]": {
      es: "/personajes/[slug]",
      en: "/characters/[slug]",
    },
    "/pases": {
      es: "/pases",
      en: "/celebrations",
    },
    "/sobre": {
      es: "/sobre",
      en: "/about",
    },
    "/privacidad": {
      es: "/privacidad",
      en: "/privacy",
    },
    "/mis-personajes": {
      es: "/mis-personajes",
      en: "/my-characters",
    },
    "/mis-personajes/pase-final": {
      es: "/mis-personajes/pase-final",
      en: "/my-characters/final-pase",
    },
    // Panel del autor (solo en español, sin enlaces públicos).
    "/gestion": "/gestion",
    "/login": {
      es: "/login",
      en: "/login",
    },
  },
});
