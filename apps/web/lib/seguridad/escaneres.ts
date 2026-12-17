// Firmas de escáneres automatizados de vulnerabilidades. Ninguna coincide con una ruta real de este sitio, así que se
// cortan en el middleware con un 404 directo, antes de next-intl, para no gastar RAM/CPU de Railway en tráfico de
// escaneo puro (revisión de costo 2026-07-21: un bot pegaba cada ~250 ms desde una sola IP).
const FIRMAS = [
  "wp-(?:admin|login|content|includes|json|config)",
  "xmlrpc\\.php",
  "wlwmanifest\\.xml",
  "phpmyadmin",
  "(?:^|/)\\.(?:env|git|svn|aws|ssh|DS_Store)(?:/|$|\\.)",
  "(?:^|/)(?:cgi-bin|vendor/phpunit|boaform|actuator|solr|hudson|jenkins)(?:/|$)",
  "\\.(?:php\\d?|asp|aspx|jsp|cgi)$",
];

export const PATRON_ESCANER = new RegExp(FIRMAS.join("|"), "i");

/** ¿La ruta pide algo que solo busca un escáner de vulnerabilidades? */
export function esRutaDeEscaner(pathname: string): boolean {
  return PATRON_ESCANER.test(pathname);
}
