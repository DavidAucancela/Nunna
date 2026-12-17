import { describe, expect, it } from "vitest";
import { esRutaDeEscaner } from "./escaneres";

describe("esRutaDeEscaner", () => {
  it.each([
    "/wp-admin/setup-config.php",
    "/wp-login.php",
    "/xmlrpc.php",
    "/wp-includes/wlwmanifest.xml",
    "/phpmyadmin/index.php",
    "/.env",
    "/.git/config",
    "/cgi-bin/luci",
    "/vendor/phpunit/src/Util/PHP/eval-stdin.php",
    "/actuator/health",
    "/index.php",
  ])("bloquea %s", (ruta) => {
    expect(esRutaDeEscaner(ruta)).toBe(true);
  });

  it.each([
    "/",
    "/es",
    "/es/personajes/aya-uma",
    "/es/mis-personajes/pase-final",
    "/en/characters/danzante-yaruquies",
    "/es/pases",
    "/es/sobre",
    "/es/privacidad",
  ])("deja pasar %s", (ruta) => {
    expect(esRutaDeEscaner(ruta)).toBe(false);
  });
});
