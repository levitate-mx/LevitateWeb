import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import registrationPolicy from "../shared/registration-policy.json" with { type: "json" };
import { getAcademyRegistrationOptions } from "../src/components/admin/academyRegistration.ts";

const source = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("Orizaba is the open public venue while the Veracruz route remains an alias", async () => {
  const [app, home, header, events, sede] = await Promise.all([
    source("../src/App.tsx"),
    source("../src/components/home/HomePage.tsx"),
    source("../src/components/home/LevitateHeader.tsx"),
    source("../src/data/homeContent.ts"),
    source("../src/components/sedes/SedesPage.tsx"),
  ]);

  assert.match(app, /venueSlug === "orizaba" \|\| venueSlug === "veracruz"/);
  assert.match(sede, /heroTitle: "Orizaba"/);
  assert.match(sede, /eventName: "Teatro Ignacio de la Llave"/);
  assert.match(sede, /date: "6 y 7 de\\nmarzo de 2027"/);
  assert.match(sede, /metaValue: "Inscripciones abiertas"/);
  assert.match(sede, /acquisitionClosedLabel: "Finalizada"/);
  assert.match(sede, /acquisitionClosedMessage: "¡Gracias por ser parte de Levitate! Nos vemos en tu sede favorita de Primavera 2027\."/);
  assert.match(sede, /venue\.acquisitionClosedLabel \?\? "Edición concluida"/);
  assert.match(sede, /venue\.acquisitionClosedMessage \?\? policy\.acquisitionsMessage/);
  assert.match(sede, /SedesPage\(\{ venueKey = "veracruz" \}/);
  assert.match(sede, /hasRegistrationAction = venueKey === "edomex" \|\| venueKey === "veracruz" \|\| venueKey === "cdmx"/);
  assert.doesNotMatch(sede, /Descargar convocatoria/);
  assert.match(home, /6 y 7 de marzo de 2027/);
  assert.match(home, /href="\/sedes\/orizaba"/);
  assert.match(header, /label: "Orizaba", href: "\/sedes\/orizaba"/);
  assert.match(events, /slug: "orizaba",\s*date: "6 MAR"/);
  assert.doesNotMatch(events, /slug: "veracruz",\s*date: "Próximamente"/);
  for (const content of [home, events, sede]) {
    assert.match(content, /\/assets\/sedes-orizaba-teatro-ignacio-de-la-llave\.webp/);
    assert.doesNotMatch(content, /\/assets\/sedes-veracruz-primavera-2027\.png/);
  }
});

test("Orizaba keeps the established Veracruz storage key without renaming the Mexican state", async () => {
  const [admin, inscription, participantAdmin, shop, worker] = await Promise.all([
    source("../src/components/admin/RegistrationScreens.tsx"),
    source("../src/components/inscripciones/InscripcionesPage.tsx"),
    source("../src/components/participant-admin/ParticipantAdminPage.tsx"),
    source("../src/components/shop/ShopPage.tsx"),
    source("../worker/index.js"),
  ]);

  for (const content of [inscription, shop, worker]) {
    assert.match(content, /veracruz: "Orizaba - 6 y 7 de marzo de 2027"/);
  }
  const options = getAcademyRegistrationOptions(registrationPolicy);
  assert.deepEqual(options.map((option) => option.value), ["veracruz", "cdmx-2027"]);
  assert.deepEqual(options[0], {
    value: "veracruz",
    eventId: "orizaba-2027",
    city: "Orizaba",
    dates: "6 y 7 de marzo de 2027",
    startDate: "2027-03-06",
    label: "Orizaba - 6 y 7 de marzo de 2027",
    disabled: false,
    closure: "",
  });
  assert.match(worker, /"orizaba-2027": \{ date: "2027-03-06", endsOn: "2027-03-07"/);
  assert.match(admin, /\{ value: "veracruz", label: "Veracruz" \}/);
  assert.match(participantAdmin, /\{ value: "veracruz", label: "Orizaba" \}/);
  assert.match(worker, /registrationVenues = new Set\(\["cdmx", "cdmx-2027", "puebla", "edomex", "veracruz"\]\)/);
});

test("Primavera 2027 guide stays compact and sends music through academy registration", async () => {
  const sede = await source("../src/components/sedes/SedesPage.tsx");
  const guideStart = sede.indexOf("const primavera2027GuideItems");
  const guideEnd = sede.indexOf("\n];", guideStart);
  const guide = sede.slice(guideStart, guideEnd);

  assert.ok(guideStart >= 0 && guideEnd > guideStart);
  assert.deepEqual(
    Array.from(guide.matchAll(/eyebrow: "([^"]+)"/g), (match) => match[1]),
    ["Inscripción", "Premiación", "Música"],
  );
  assert.deepEqual(
    Array.from(guide.matchAll(/href: "([^"]+)"/g), (match) => match[1]),
    ["/inscripciones#costos", "/premiacion", "/registro/academias"],
  );
  assert.match(guide, /eyebrow: "Música",\s*title: "Entrega de pista",\s*icon: Music2,\s*href: "\/registro\/academias"/);
  assert.doesNotMatch(guide, /mailto:/);
  assert.doesNotMatch(guide, /text:/);
  assert.match(sede, /const Icon = item\.icon/);
  assert.match(sede, /<Icon aria-hidden="true" size=\{28\} strokeWidth=\{1\.8\} \/>/);
  assert.doesNotMatch(sede, /<p>\{item\.text\}<\/p>/);
  const guideSection = sede.match(/<section[^>]*aria-labelledby="sedes-guide-title"[\s\S]*?<\/section>/)?.[0] ?? "";
  assert.match(guideSection, /3 boletos obligatorios por participante/);
  assert.doesNotMatch(guideSection, /Contacto|mailto:/);
});

test("both academy choreography forms guard submissions and use the selected venue's event ID", async () => {
  const admin = await source("../src/components/admin/RegistrationScreens.tsx");
  const releveStart = admin.indexOf("function ReleveRegistrationPanel");
  const releveEnd = admin.indexOf("function RelevePaymentsPanel", releveStart);
  const danceStart = admin.indexOf("function DanceRegistrationPanel");
  const danceEnd = admin.indexOf("function ProgramPanel", danceStart);

  assert.ok(releveStart >= 0 && releveEnd > releveStart);
  assert.ok(danceStart >= 0 && danceEnd > danceStart);

  assert.match(admin, /getAcademyRegistrationOptions\(policy\)/);
  for (const form of [
    admin.slice(releveStart, releveEnd),
    admin.slice(danceStart, danceEnd),
  ]) {
    assert.match(form, /<AdminSelect[^>]*name="venue"[\s\S]*?options=\{options\}/);
    assert.match(form, /const cannotSave = [^;]*!selected \|\| selected\.disabled/);
    assert.match(form, /<SaveButton disabled=\{cannotSave\}/);
    const submit = form.slice(form.indexOf("const handleSubmit"), form.indexOf("await requestRegistrationApi"));
    assert.match(submit, /if \(!selected \|\| selected\.disabled\) \{\s*setErrorMessage\([^;]+\);\s*return;/);
    assert.match(form, /venue: selected\.value,\s*eventId: selected\.eventId,/);
    assert.match(form, /<AdminStatusMessage message=\{notice\} tone="warning"/);
  }
});

test("Orizaba hides only the Relevé academy tab and advertises the correct general presale dates", async () => {
  const [admin, inscription, worker] = await Promise.all([
    source("../src/components/admin/RegistrationScreens.tsx"),
    source("../src/components/inscripciones/InscripcionesPage.tsx"),
    source("../worker/index.js"),
  ]);
  const sidebarStart = admin.indexOf("function AdminSidebar");
  const sidebarEnd = admin.indexOf("function RegistrationDashboardMetricCard", sidebarStart);

  assert.ok(sidebarStart >= 0 && sidebarEnd > sidebarStart);
  assert.match(admin.slice(sidebarStart, sidebarEnd), /adminMenuItems\.filter\(\(item\) => item\.screen !== "releve"\)/);
  assert.match(admin, /if \(screen === "releve"\)/, "the historical Relevé screen remains available outside the menu");
  assert.match(inscription, /10 de enero de 2027/);
  assert.match(inscription, /11 de enero de 2027/);
  assert.doesNotMatch(inscription, /25 de octubre de 2026/);
  assert.doesNotMatch(inscription, /Relevé: preventa/);
  assert.match(inscription, /Precio vigente aplicado/);
  assert.doesNotMatch(inscription, /Precio preventa respetado/);
  assert.match(worker, /registrationOrizabaInscriptionPresaleEndsAt = Date\.parse\("2027-01-11T06:00:00\.000Z"\)/);
  assert.match(worker, /eventId === "orizaba-2027"/);
});
