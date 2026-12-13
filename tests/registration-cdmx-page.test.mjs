import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import test from "node:test";
import registrationPolicy from "../shared/registration-policy.json" with { type: "json" };
import { getAcademyRegistrationOptions } from "../src/components/admin/academyRegistration.ts";

const source = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("CDMX publishes the confirmed Nuevo Teatro Silvia Pinal venue and open academy registration", async () => {
  const [app, sede, home, footer, header, events, imageCredits] = await Promise.all([
    source("../src/App.tsx"),
    source("../src/components/sedes/SedesPage.tsx"),
    source("../src/components/home/HomePage.tsx"),
    source("../src/components/home/LevitateFooter.tsx"),
    source("../src/components/home/LevitateHeader.tsx"),
    source("../src/data/homeContent.ts"),
    source("../public/creditos-de-imagen.html"),
  ]);

  assert.match(app, /venueSlug === "cdmx"/);
  assert.match(app, /<SedesPage venueKey="cdmx" \/>/);
  assert.match(sede, /cdmx: \{\s*heroTitle: "CDMX"/);
  assert.match(sede, /eventName: "Nuevo Teatro Silvia Pinal"/);
  assert.match(sede, /location: "Nuevo Teatro Silvia Pinal"/);
  assert.match(sede, /mapsUrl: "https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=Nuevo%20Teatro%20Silvia%20Pinal%20Ciudad%20de%20Mexico"/);
  assert.match(sede, /date: "16, 17 y 18 de\\nabril 2027"/);
  assert.match(sede, /metaValue: "Inscripciones abiertas"/);
  assert.match(sede, /registrationVenueKey: "cdmx-2027"/);
  assert.match(sede, /heroImage: "\/assets\/sedes-cdmx-angel-independencia\.jpg"/);
  assert.match(sede, /\{venue\.mapsUrl \? \(/);
  assert.doesNotMatch(home, /Teatro Gran Recinto/);
  assert.match(home, /title: "Nuevo Teatro Silvia Pinal",\s*city: "Ciudad de México"/);
  assert.match(home, /href: "\/sedes\/cdmx"/);
  assert.match(home, /image: "\/assets\/sedes-cdmx-angel-independencia\.jpg"/);
  assert.match(home, /value: "2", label: "sedes actuales"/);
  assert.match(header, /label: "CDMX", href: "\/sedes\/cdmx"/);
  assert.match(events, /slug: "cdmx"/);
  assert.match(events, /image: "\/assets\/sedes-cdmx-angel-independencia\.jpg"/);
  assert.doesNotMatch(footer, /creditos-de-imagen\.html/);
  assert.match(sede, /venueKey === "cdmx" \? \(\s*<a href="\/creditos-de-imagen\.html">[^<]*Carl Campbell/);
  assert.match(imageCredits, /Carl Campbell/);
  assert.match(imageCredits, /creativecommons\.org\/licenses\/by-sa\/2\.0/);
  assert.match(imageCredits, /File:Monumental_Reforma_\(1\)_\(10225717804\)\.jpg/);
  const image = await stat(new URL("../public/assets/sedes-cdmx-angel-independencia.jpg", import.meta.url));
  assert.ok(image.size <= 1_500_000, `CDMX hero image exceeds the 1.5 MB budget: ${image.size}`);
  assert.doesNotMatch(events, /slug: "estado-de-mexico"/);
  assert.match(sede, /const registrationVenueKey = venue\.registrationVenueKey \?\? venueKey/);
  assert.match(sede, /isVenueAcquisitionClosed\(registrationVenueKey\)/);
});

test("CDMX 2027 is a separate registration edition without relabeling CDMX 2026 history", async () => {
  const [inscription, participantAdmin, shop, worker] = await Promise.all([
    source("../src/components/inscripciones/InscripcionesPage.tsx"),
    source("../src/components/participant-admin/ParticipantAdminPage.tsx"),
    source("../src/components/shop/ShopPage.tsx"),
    source("../worker/index.js"),
  ]);

  const options = getAcademyRegistrationOptions(registrationPolicy);
  assert.deepEqual(options.find((option) => option.value === "cdmx-2027"), {
    value: "cdmx-2027",
    eventId: "cdmx-2027",
    city: "CDMX",
    dates: "16, 17 y 18 de abril de 2027",
    startDate: "2027-04-16",
    label: "CDMX · Nuevo Teatro Silvia Pinal - 16, 17 y 18 de abril 2027",
    disabled: false,
    closure: "",
  });
  for (const content of [inscription, shop, worker]) {
    assert.match(content, /cdmx: "CDMX - 29 \/31 mayo 2026"/);
    assert.match(content, /"cdmx-2027": "CDMX · Nuevo Teatro Silvia Pinal - 16, 17 y 18 de abril 2027"/);
  }
  assert.match(participantAdmin, /\{ value: "cdmx", label: "CDMX" \}/);
  assert.doesNotMatch(participantAdmin, /\{ value: "cdmx-2027"/);
  assert.match(inscription, /Para Orizaba, la preventa general es aplicable/);
  assert.match(inscription, /Para CDMX, la preventa general es aplicable hasta el <strong>10 de marzo de 2027<\/strong>/);
  assert.match(inscription, /A partir del <strong>11 de marzo de 2027<\/strong> se aplica el precio normal/);
  assert.match(worker, /registrationCdmx2027InscriptionPresaleEndsAt = Date\.parse\("2027-03-11T06:00:00\.000Z"\)/);
  assert.match(worker, /eventId === "cdmx-2027"/);
  assert.match(worker, /cdmx-2027/);
});

test("a pause or a final closure affects only its own academy registration option", () => {
  const [orizaba, cdmx] = getAcademyRegistrationOptions(registrationPolicy);
  const pausedCdmx = {
    ...cdmx,
    disabled: true,
    closure: "Registro de coreografías pausado",
    label: "CDMX · Registro de coreografías pausado",
  };
  const closedOrizaba = {
    ...orizaba,
    disabled: true,
    closure: "Inscripciones cerradas",
    label: "Orizaba · Inscripciones cerradas",
  };
  const pausedVenues = [...registrationPolicy.pausedVenues, "cdmx-2027"];
  const acquisitionsClosedVenues = [...registrationPolicy.acquisitionsClosedVenues, "veracruz"];
  assert.deepEqual(getAcademyRegistrationOptions({ ...registrationPolicy, pausedVenues }), [orizaba, pausedCdmx]);
  assert.deepEqual(getAcademyRegistrationOptions({ ...registrationPolicy, acquisitionsClosedVenues }), [closedOrizaba, cdmx]);
  assert.deepEqual(
    getAcademyRegistrationOptions({ pausedVenues: [...pausedVenues, "veracruz"], acquisitionsClosedVenues }),
    [closedOrizaba, pausedCdmx],
    "a final closure overrides a simultaneous pause, even when both venues are unavailable",
  );
  assert.deepEqual(getAcademyRegistrationOptions(registrationPolicy), [orizaba, cdmx]);
});
