import { getAdminSectionFromPath } from "./components/admin/adminNavigation";
import {
  LevitateAuthRoute,
  LevitateAdminAccessBoundary,
  LevitateRegistrationAdminPaymentsRoute,
  LevitateRegistrationEntryRoute,
  LevitateRegistrationRoute,
  LevitateStudentRegistrationRoute,
} from "./components/admin";
import { DocumentsPage } from "./components/documents/DocumentsPage";
import { HallOfFamePage } from "./components/hall-of-fame/HallOfFamePage";
import { HomePage } from "./components/home/HomePage";
import { InscripcionesConsultaPage, InscripcionesPage } from "./components/inscripciones/InscripcionesPage";
import { MotionGenresPage } from "./components/modalities/MotionGenresPage";
import {
  PassportAdminPage,
  PassportCertificatePage,
  PassportClaimPage,
  PassportOverviewPage,
  PassportStationPage,
} from "./components/passport/PassportPages";
import { HospedajePage } from "./components/hospedaje/HospedajePage";
import { PremiationPage } from "./components/premiation/PremiationPage";
import { RelevePage } from "./components/releve/RelevePage";
import { RulesPage } from "./components/rules/RulesPage";
import { SedesPage } from "./components/sedes/SedesPage";
import { ShopPage } from "./components/shop/ShopPage";
import { WorkshopsPage } from "./components/workshops/WorkshopsPage";
import { ParticipantPage } from "./components/participant/ParticipantPage";
import { JudgeWorkspaceEntry } from "./components/judging/JudgeWorkspaceEntry";
import { JudgingReportEntry, JudgingReleveEntry } from "./components/judging/JudgingReportEntry";
import { lazy, Suspense } from "react";
import type { ReactNode } from "react";

const ParticipantAdminPage = lazy(() =>
  import("./components/participant-admin/ParticipantAdminPage").then(module => ({ default: module.ParticipantAdminPage })),
);
const JudgingReportViewer = lazy(() => import("./components/judging/JudgingReportViewer").then(module => ({ default: module.JudgingReportViewer })));
const JudgingAdminWorkspace = lazy(() => import("./components/judging/JudgingAdminWorkspace").then(module => ({ default: module.JudgingAdminWorkspace })));
const ReleveVotingPage = lazy(() => import("./components/releve/ReleveVotingPage").then(module => ({ default: module.ReleveVotingPage })));
const guardAdminRoute = (screen: ReactNode) => (
  <LevitateAdminAccessBoundary>{() => screen}</LevitateAdminAccessBoundary>
);

export default function App() {
  if (["/jueceo/dictamen", "/jueceo/dictamen/"].includes(window.location.pathname)) return <Suspense fallback={<main aria-busy="true" style={{ padding: 32 }}>Cargando dictamen...</main>}><JudgingReportViewer /></Suspense>;
  if (["/jueceo/admin", "/jueceo/admin/"].includes(window.location.pathname)) return <Suspense fallback={<main aria-busy="true" style={{ padding: 32 }}>Cargando jueceo...</main>}><JudgingAdminWorkspace /></Suspense>;
  if (/^\/votacion-releve\/?$/.test(window.location.pathname)) return <Suspense fallback={<main aria-busy="true" style={{ padding: 32 }}>Cargando Relevé...</main>}><ReleveVotingPage /></Suspense>;
  if (/^\/jueceo\/releve\/?$/.test(window.location.pathname)) return <JudgingReleveEntry />;
  if (/^\/jueceo\/?$/.test(window.location.pathname)) return <JudgeWorkspaceEntry />;
  const searchParams = new URLSearchParams(window.location.search);
  const participantMatch = window.location.pathname.match(/^\/mi-levitate(?:\/demo\.?)?\/?$/);
  const participantAdminMatch = window.location.pathname.match(/^\/admin\/mi-levitate\/?$/);
  const participantAdminPreviewMatch = window.location.pathname.match(/^\/admin\/mi-levitate\/resumen\/?$/);
  const evaluationsMatch = window.location.pathname.match(/^\/evaluaciones\/?$/);
  const aerialEvaluationsMatch = window.location.pathname.match(/^\/modalidades\/levitate-aerial\/evaluacion\/?$/);
  const adminMediaMatch = window.location.pathname.match(/^\/admin\/imagenes\/?$/);
  const documentsMatch = window.location.pathname.match(/^\/documentos\/?$/);
  const loginMatch = window.location.pathname.match(/^\/login\/?$/);
  const hallOfFameMvpsMatch = window.location.pathname.match(/^\/salon-de-la-fama\/mvps\/?$/);
  const hospedajeMatch = window.location.pathname.match(/^\/hospedaje\/?$/);
  const inscripcionesConsultaMatch = window.location.pathname.match(/^\/inscripciones\/consulta-curp\/?$/);
  const inscripcionesMatch = window.location.pathname.match(/^\/inscripciones\/?$/);
  const adminSection = getAdminSectionFromPath(window.location.pathname);
  const premiationMatch = window.location.pathname.match(/^\/premiacion\/?$/);
  const releveMatch = window.location.pathname.match(/^\/(?:releve|premio-releve|modalidades\/(?:releve|levitate-releve))\/?$/);
  const registrationMatch = window.location.pathname.match(/^\/registro\/?$/);
  const academyRegistrationMatch = window.location.pathname.match(/^\/registro\/academias\/?$/);
  const studentRegistrationMatch = window.location.pathname.match(/^\/registro\/alumnos\/?$/);
  const motionGenresMatch = window.location.pathname.match(/^\/modalidades\/levitate-motion\/generos\/?$/);
  const passportAdminMatch = window.location.pathname.match(/^\/admin\/(?:pasaporte-colibri|passports)\/?$/);
  const passportCertificateMatch = window.location.pathname.match(/^\/passport\/certificate\/?$/);
  const passportClaimMatch = window.location.pathname.match(/^\/passport\/claim\/?$/);
  const passportMatch = window.location.pathname.match(/^\/passport\/?$/);
  const passportStationMatch = window.location.pathname.match(/^\/e\/([^/]+)\/station\/([^/]+)\/?$/);
  const sedesMatch = window.location.pathname.match(/^\/sedes\/?$/);
  const shopTicketsMatch = window.location.pathname.match(/^\/(?:taquilla|tienda\/(?:boletos|taquilla))\/?$/);
  const shopMediaMatch = window.location.pathname.match(/^\/(?:foto-video|fotografia-video|fotografia-y-video|tienda\/(?:foto-video|fotografia-video|fotografia-y-video))\/?$/);
  const shopMatch = window.location.pathname.match(/^\/tienda\/?$/);
  const workshopsMatch = window.location.pathname.match(/^\/workshops\/?$/);
  const venueMatch = window.location.pathname.match(/^\/sedes\/([^/]+)\/?$/);
  const loginType = searchParams.get("tipo");

  if (participantMatch) {
    return <ParticipantPage />;
  }

  if (participantAdminPreviewMatch) {
    return guardAdminRoute(<ParticipantPage internalPreview />);
  }

  if (participantAdminMatch) {
    return guardAdminRoute(
      <Suspense fallback={<main aria-busy="true" style={{ padding: 32 }}>Cargando Mi Levitate...</main>}>
        <ParticipantAdminPage />
      </Suspense>,
    );
  }

  if (adminMediaMatch) {
    return guardAdminRoute(<LevitateRegistrationRoute />);
  }

  if (documentsMatch) {
    return <DocumentsPage />;
  }

  if (adminSection === "scores") {
    return <JudgingReportEntry />;
  }

  if (adminSection === "releveVoting") {
    return <JudgingReleveEntry />;
  }

  if (adminSection) {
    return <LevitateRegistrationAdminPaymentsRoute initialSection={adminSection} />;
  }

  if (registrationMatch) {
    return <LevitateRegistrationEntryRoute />;
  }

  if (academyRegistrationMatch) {
    return <LevitateRegistrationRoute initialScreen={searchParams.get("seccion") === "releve" ? "releve" : "home"} />;
  }

  if (studentRegistrationMatch) {
    return <LevitateStudentRegistrationRoute />;
  }

  if (loginMatch) {
    if (loginType === "alumno") {
      return <LevitateStudentRegistrationRoute />;
    }

    if (loginType === "academia") {
      return <LevitateRegistrationRoute />;
    }

    return <LevitateAuthRoute />;
  }

  if (hallOfFameMvpsMatch) {
    return <HallOfFamePage />;
  }

  if (hospedajeMatch) {
    return <HospedajePage />;
  }

  if (inscripcionesConsultaMatch) {
    return <InscripcionesConsultaPage />;
  }

  if (inscripcionesMatch) {
    return <InscripcionesPage />;
  }

  if (premiationMatch) {
    return <PremiationPage />;
  }

  if (releveMatch) {
    return <RelevePage />;
  }

  if (motionGenresMatch) {
    return <MotionGenresPage />;
  }

  if (passportAdminMatch) {
    return guardAdminRoute(<PassportAdminPage />);
  }

  if (passportClaimMatch) {
    return <PassportClaimPage token={new URLSearchParams(window.location.search).get("token")} />;
  }

  if (passportCertificateMatch) {
    return <PassportCertificatePage />;
  }

  if (passportMatch) {
    return <PassportOverviewPage />;
  }

  if (passportStationMatch) {
    return <PassportStationPage eventSlug={passportStationMatch[1]} stationSlug={passportStationMatch[2]} />;
  }

  if (evaluationsMatch) {
    return <RulesPage />;
  }

  if (aerialEvaluationsMatch) {
    return <RulesPage modality="aerial" />;
  }

  if (sedesMatch) {
    return <SedesPage />;
  }

  if (shopTicketsMatch) {
    return <ShopPage initialMode="tickets" />;
  }

  if (shopMediaMatch) {
    return <ShopPage initialMode="media" />;
  }

  if (shopMatch) {
    return <ShopPage />;
  }

  if (workshopsMatch) {
    return <WorkshopsPage />;
  }

  if (venueMatch) {
    const venueSlug = venueMatch[1];

    if (venueSlug === "estado-de-mexico" || venueSlug === "edomex") {
      return <SedesPage venueKey="edomex" />;
    }

    if (venueSlug === "orizaba" || venueSlug === "veracruz") {
      return <SedesPage venueKey="veracruz" />;
    }

    if (venueSlug === "cdmx") {
      return <SedesPage venueKey="cdmx" />;
    }

    return <HomePage />;
  }

  return <HomePage />;
}
