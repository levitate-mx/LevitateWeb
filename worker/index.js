import { handleJudgingReport, requireJudgingReportReader, enforceJudgingReportRequest } from './judging-report-viewer.js';
import { servePublicSitePage } from './public-site-pages.js';
import { publicVideoPaths, servePublicVideo } from "./public-video.js";
import registrationPolicyDefaults from "../shared/registration-policy.json" with { type: "json" };
import { resolveRegistrationPolicy } from "../shared/registration-policy.js";
import { getAdminOrderPage, getAdminOrderExport } from "./admin-orders.js";
import { getTicketEvent } from "../shared/ticket-sale-events.js";
import { ticketEvent, getTicketAttendance, recordTicketAdmission } from "./ticket-attendance.js";
import { getScannerTicketEvent, getAccessSessionsForEvent, resolveAccessSession, getAccessCoverage, isSplitAccessSession, isAmbiguousAccessSession } from "./ticket-access.js";
import { getTicketSalesSummary } from "./ticket-sales.js";
import { getJudgingEvents, getJudgingScores, getJudgingRoutineDirectory, getJudgingBlockDirectory, getJudgingSheets } from "./judging-reader.js";
import { handleJudgeWorkspace, handleAdminJudgeEditor } from "./judge-workspace.js";
import { handleJudgingAdmin, requireJudgingAdmin } from "./judging-admin.js";
import {handleJudgingExports,serveJudgingExport} from './judging-admin-exports.js';
import { getReleveVotingPreview } from "./releve-voting-preview.js";
import { handleReleveVoting } from "./releve-voting.js";
import { getMediaDriveDiagnostic, parseMediaDriveFolderId } from "./media-drive.js";
import { readSettings as readMediaDriveSettings, saveSettings as saveMediaDriveSettings } from "./media-drive-settings.js";
import { handleParticipantPortal } from "./participant-portal.js";
import { handleAcademyJudgingSheets } from "./academy-judging-sheets.js";
import { getParticipantDriveStorage } from "./participant-drive-storage.js";
import { getParticipantDriveDiscovery } from "./participant-drive-discovery.js";
import { getParticipantPhotoDriveConfig, hasParticipantPhotoDriveConfig } from "./participant-photo-drive-config.js";
import { getParticipantMediaStorageRouter } from "./participant-media-storage-router.js";
import { serveParticipantDemoPhoto } from "./participant-demo-media.js";
import { getSinglePassPrice, getSinglePassPricing, getSinglePassPricingForOrder, repriceSinglePassOrder, refreshSinglePassPrices,
  hasOnlyCancelledShopTickets, preserveSinglePassPricingAudit, getLatestShopProofMetadata,
  getSinglePassProofSnapshot, getValidEarlyShopProofSql, latestShopProofSnapshotSql } from "./ticket-pricing.js";
import { getRegistrationEventTicketSpecs, getRegistrationTicketPassType, getRegistrationTicketCoverage } from "./ticket-entitlements.js";
import { getWorkshopLookup, saveWorkshopEnrollment, getAdminWorkshops, saveWorkshopCapacity, saveWorkshopPayment, workshopEvent,
  submitWorkshopPaymentProof, getWorkshopPaymentProof, reviewWorkshopPaymentProof } from "./workshops.js";

const passportSessionCookieName = "levitate_passport_session";
const registrationSessionCookieName = "levitate_registration_session";
const registrationStudentSessionCookieName = "levitate_registration_student_session";
const sessionMaxAgeSeconds = 60 * 60 * 24 * 30;
const registrationEmailVerificationMaxAgeMinutes = 60 * 24 * 2;
const registrationPasswordResetMaxAgeMinutes = 60;
const registrationVenues = new Set(["cdmx", "cdmx-2027", "puebla", "edomex", "veracruz"]);
const defaultRegistrationEventVenue = "edomex";
const defaultRegistrationParticipantEventId = "orizaba-2027";
const registrationEvents = Object.freeze({
  "cdmx-2026": { date: "2026-05-29", endsOn: "2026-05-31", venue: "cdmx", venueKey: "cdmx" },
  "puebla-2026": { date: "2026-06-07", endsOn: "2026-06-07", venue: "puebla", venueKey: "puebla" },
  "edomex-2026-otono": { date: "2026-11-13", endsOn: "2026-11-15", venue: "edomex", venueKey: "edomex" },
  "orizaba-2027": { date: "2027-03-06", endsOn: "2027-03-07", venue: "veracruz", venueKey: "veracruz" },
  "cdmx-2027": { date: "2027-04-16", endsOn: "2027-04-18", venue: "cdmx", venueKey: "cdmx-2027" },
});
const legacyRegistrationEventIdByVenue = Object.freeze({
  cdmx: "cdmx-2026",
  puebla: "puebla-2026",
  edomex: "edomex-2026-otono",
  veracruz: "orizaba-2027",
});
const registrationAcademyOriginTypes = new Set(["mexico", "international"]);
const registrationMexicoStates = new Set([
  "aguascalientes",
  "baja_california",
  "baja_california_sur",
  "campeche",
  "chiapas",
  "chihuahua",
  "ciudad_de_mexico",
  "coahuila",
  "colima",
  "durango",
  "estado_de_mexico",
  "guanajuato",
  "guerrero",
  "hidalgo",
  "jalisco",
  "michoacan",
  "morelos",
  "nayarit",
  "nuevo_leon",
  "oaxaca",
  "puebla",
  "queretaro",
  "quintana_roo",
  "san_luis_potosi",
  "sinaloa",
  "sonora",
  "tabasco",
  "tamaulipas",
  "tlaxcala",
  "veracruz",
  "yucatan",
  "zacatecas",
]);
const registrationDivisions = new Set(["baby", "mini", "petite", "junior", "teen", "adulto", "senior", "legacy", "releve"]);
const registrationShirtSizes = new Set(["6_8", "10_12", "xs", "s", "m", "l", "xl"]);
const registrationGenres = new Set(["aereo", "motion"]);
const registrationSubgenresByGenre = {
  aereo: new Set([
    "aro",
    "tela",
    "open_aerial",
    "open_trapecio",
    "open_cuna",
    "open_cintas",
    "open_cadenas",
    "open_espiral",
    "open_luna",
    "open_esfera",
    "open_pole_aereo",
    "open_suspension_capilar",
    "open_otro",
  ]),
  motion: new Set(["acrojazz", "ballet", "belly_dance", "contemporaneo", "folklore", "jazz", "lirico", "open_motion", "showdance", "urbanos"]),
};
const registrationCategoriesByGenre = {
  aereo: new Set(["solo", "dupla_1_aparato", "duo_2_aparatos", "terna_1_aparato", "trio_3_aparatos"]),
  motion: new Set(["solo", "duo", "trio", "grupo"]),
};
const registrationDriveGenreLabels = {
  aereo: "Aerial",
  motion: "Motion",
};
const registrationDriveSubgenreLabels = {
  acrojazz: "ACROJAZZ",
  aro: "ARO",
  ballet: "BALLET",
  belly_dance: "BELLYDANCE",
  contemporaneo: "CONTEMPORANEO",
  folklore: "FOLCLORE",
  jazz: "JAZZ",
  lirico: "LIRICO",
  open_aerial: "OPEN AEREO",
  open_cadenas: "CADENAS",
  open_cintas: "CINTAS",
  open_cuna: "CUNA",
  open_espiral: "ESPIRAL",
  open_esfera: "OPEN Esfera",
  open_luna: "LUNA",
  open_motion: "OPEN",
  open_otro: "OPEN AEREO Otro aparato",
  open_pole_aereo: "OPEN Pole Aereo",
  open_suspension_capilar: "OPEN Suspension Capilar",
  open_trapecio: "TRAPECIO",
  showdance: "SHOWDANCE",
  tela: "TELA",
  urbanos: "URBANOS",
};
const registrationCustomSubgenreMaxLength = 60;
const registrationDriveCategoryLabels = {
  duo: "Duo",
  duo_2_aparatos: "Duo 2 Aparatos",
  dupla_1_aparato: "Duplas 1 Aparato",
  grupo: "Grupo",
  solo: "Solo",
  terna_1_aparato: "Ternas 1 Aparato",
  trio: "Trio",
  trio_3_aparatos: "Trios 3 Aparatos",
};
const registrationDriveDivisionLabels = {
  baby: "Baby",
  legacy: "Legacy",
  petite: "Petite",
  releve: "Releve",
  senior: "Senior",
  junior: "Junior",
  teen: "Teen",
};
const registrationDriveLegacyDivisionMap = {
  adulto: "senior",
  mini: "petite",
};
const registrationDriveDivisionOrder = ["baby", "petite", "junior", "teen", "senior", "legacy", "releve"];
const registrationCategoryParticipantRequirements = {
  solo: 1,
  duo: 2,
  dueto: 2,
  dupla_1_aparato: 2,
  duo_2_aparatos: 2,
  trio: 3,
  terna_1_aparato: 3,
  trio_3_aparatos: 3,
};
const registrationLevels = new Set(["nudo", "principiante", "intermedio", "avanzado", "elite"]);
const registrationInscriptionOrderStatuses = new Set(["pending_payment", "payment_reported", "paid", "rejected"]);
const registrationPaymentRejectionReasons = new Set(["missing_proof", "incomplete_amount", "payment_not_found", "invalid_or_unreadable_proof"]);
const registrationPaymentProofContentTypes = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"]);
const registrationUserRoles = new Set(["academy", "admin", "judge", "judging_admin", "judging_viewer"]);
const maxRegistrationPaymentProofBytes = 1800000;
const registrationMusicUploadContentTypes = new Set(["audio/mpeg", "audio/mp3"]);
const maxRegistrationMusicUploadBytes = 12000000;
const registrationMusicDurationGraceSeconds = 10;
const registrationMusicDurationLimitsByDivision = {
  baby: { minimumSeconds: 120, maximumSeconds: 180 },
  junior: { minimumSeconds: 150, maximumSeconds: 210 },
  legacy: { minimumSeconds: 150, maximumSeconds: 210 },
  petite: { minimumSeconds: 120, maximumSeconds: 180 },
  releve: { minimumSeconds: 150, maximumSeconds: 210 },
  senior: { minimumSeconds: 150, maximumSeconds: 210 },
  teen: { minimumSeconds: 150, maximumSeconds: 210 },
};
const registrationGoogleDriveScope = "https://www.googleapis.com/auth/drive.file";
const registrationGmailSendScope = "https://www.googleapis.com/auth/gmail.send";
const registrationInscriptionPresaleEndsAt = Date.parse("2026-10-13T06:00:00.000Z");
// Orizaba uses the legacy `veracruz` storage key. Its presale is valid through
// February 5, 23:59:59.999 in Mexico City.
const registrationOrizabaInscriptionPresaleEndsAt = Date.parse("2027-02-06T06:00:00.000Z");
// CDMX 2027 presale is valid through March 10, 23:59:59.999 in Mexico City.
const registrationCdmx2027InscriptionPresaleEndsAt = Date.parse("2027-03-11T06:00:00.000Z");
// Relevé's regular presale extends through October 25, 23:59:59 in Mexico City.
const registrationRelevePresaleEndsAt = Date.parse("2026-10-26T06:00:00.000Z");
// Hot Presale runs in Mexico City (UTC-6 in October 2026): Oct 6 at 00:00 through Oct 8 at 10:00.
const registrationReleveHotPresaleStartsAt = Date.parse("2026-10-06T06:00:00.000Z");
const registrationReleveHotPresaleEndsAt = Date.parse("2026-10-08T16:00:00.000Z");
const registrationReleveHotPresaleDiscountRate = 0.3;
const registrationReleveTeacherMinimumDances = 3;
const registrationInscriptionPrices = {
  normal: {
    duo: 1400,
    grupo: 1000,
    releve: 1500,
    solo: 1750,
    trio: 1200,
  },
  presale: {
    duo: 1300,
    grupo: 800,
    releve: 1000,
    solo: 1500,
    trio: 950,
  },
};
const registrationInternationalInscriptionPrices = {
  normal: {
    duo: 80,
    grupo: 60,
    releve: 90,
    solo: 100,
    trio: 70,
  },
  presale: {
    duo: 70,
    grupo: 45,
    releve: 60,
    solo: 85,
    trio: 55,
  },
};
const registrationInscriptionCurrencies = {
  international: "USD",
  mexico: "MXN",
};
const registrationShopDiscountCode = "COLIBRI26";
const registrationShopDiscountRate = 0.1;
const registrationMediaGroupBaseParticipantCount = 4;
const registrationMediaGroupExtraParticipantPrice = 300;
const registrationSinglePassPricing = getSinglePassPricing(ticketEvent.eventId);
const registrationShopProducts = new Map([
  [
    "ticket-block",
    {
      id: "ticket-block",
      name: "Boleto por bloque",
      category: "Boletos",
      price: registrationSinglePassPricing.presalePrice,
      visual: "ticket",
      itemType: "ticket",
    },
  ],
  [
    "ticket-full-pass",
    {
      id: "ticket-full-pass",
      name: "Full pass",
      category: "Boletos",
      price: 600,
      visual: "ticket",
      itemType: "ticket",
    },
  ],
  [
    "ticket-day-pass",
    {
      id: "ticket-day-pass",
      name: "Day pass",
      category: "Boletos",
      price: 450,
      visual: "ticket",
      itemType: "ticket",
    },
  ],
  [
    "photo-solos",
    {
      id: "photo-solos",
      name: "All inclusive solos",
      category: "Fotografía y video",
      price: 800,
      visual: "photo",
      itemType: "media",
      mediaDanceType: "solo",
    },
  ],
  [
    "photo-duos",
    {
      id: "photo-duos",
      name: "All inclusive dúos",
      category: "Fotografía y video",
      price: 1200,
      visual: "icon",
      itemType: "media",
      mediaDanceType: "duo",
    },
  ],
  [
    "photo-trios",
    {
      id: "photo-trios",
      name: "All inclusive tríos",
      category: "Fotografía y video",
      price: 1500,
      visual: "icon",
      itemType: "media",
      mediaDanceType: "trio",
    },
  ],
  [
    "photo-groups",
    {
      id: "photo-groups",
      name: "All inclusive grupos",
      category: "Fotografía y video",
      price: 2000,
      visual: "icon",
      itemType: "media",
      mediaDanceType: "group",
    },
  ],
  [
    "block",
    {
      id: "block",
      name: "Single pass",
      category: "Boletos",
      price: registrationSinglePassPricing.presalePrice,
      visual: "ticket",
      itemType: "ticket",
    },
  ],
  [
    "day",
    {
      id: "day",
      name: "Day pass",
      category: "Boletos",
      price: 450,
      visual: "ticket",
      itemType: "ticket",
    },
  ],
  [
    "full",
    {
      id: "full",
      name: "Full pass",
      category: "Boletos",
      price: 600,
      visual: "ticket",
      itemType: "ticket",
    },
  ],
  [
    "solo",
    {
      id: "solo",
      name: "Solos",
      category: "Fotografía y video",
      price: 800,
      visual: "photo",
      itemType: "media",
      mediaDanceType: "solo",
    },
  ],
  [
    "duo",
    {
      id: "duo",
      name: "Dúos",
      category: "Fotografía y video",
      price: 1200,
      visual: "photo",
      itemType: "media",
      mediaDanceType: "duo",
    },
  ],
  [
    "trio",
    {
      id: "trio",
      name: "Tríos",
      category: "Fotografía y video",
      price: 1500,
      visual: "photo",
      itemType: "media",
      mediaDanceType: "trio",
    },
  ],
  [
    "group",
    {
      id: "group",
      name: "Grupos",
      category: "Fotografía y video",
      price: 2000,
      visual: "photo",
      itemType: "media",
      mediaDanceType: "group",
    },
  ],
]);

export default {
  async fetch(request, env, context) {
    const url = new URL(request.url);

    if (publicVideoPaths.has(url.pathname)) return servePublicVideo(request, env.ASSETS);

    if (url.pathname === '/api/releve-voting' || url.pathname.startsWith('/api/releve-voting/') || url.pathname === '/api/registration/admin/releve-voting') {
      return handleReleveVoting(request, env, { requireAdmin: async request => {
        const session = await getRegistrationStateFromRequest({ db: getDb(env), request, touchLastSeen: false });
        requireJudgingAdmin(session);
        return session;
      } });
    }

    if(url.pathname==='/api/judging-export') {
      try{return await serveJudgingExport(request,env,{getMediaStore:()=>getParticipantMediaStorage(env)});}catch(error){return sendRegistrationError(error);}
    }

    if (["/jueceo/releve", "/jueceo/releve/"].includes(url.pathname)) {
      return new Response(null, {
        status: 302,
        headers: {
          location: `/votacion-releve${url.search}`,
          "cache-control": "no-store",
          "x-robots-tag": "noindex, nofollow",
        },
      });
    }

    if (["/votacion-releve", "/votacion-releve/"].includes(url.pathname)) {
      const response = await env.ASSETS.fetch(request);
      const headers = new Headers(response.headers);
      headers.set("cache-control", "no-store");
      headers.set("x-robots-tag", "noindex, nofollow");
      return new Response(response.body, { status: response.status, headers });
    }

    if (["/jueceo/dictamen", "/jueceo/dictamen/"].includes(url.pathname)) {
      try {
        const session = await getRegistrationStateFromRequest({ db: getDb(env), request, touchLastSeen: false });
        requireJudgingReportReader(session);
        const response = await env.ASSETS.fetch(request);
        const headers = new Headers(response.headers);
        headers.set('cache-control', 'no-store, private');
        headers.set('x-robots-tag', 'noindex, nofollow');
        return new Response(response.body, { status: response.status, headers });
      } catch (error) {
        if ([401, 403].includes(error.statusCode)) return new Response(null, { status: 302, headers: { location: '/login', 'cache-control': 'no-store, private' } });
        return sendRegistrationError(error);
      }
    }
    if (url.pathname.startsWith('/api/registration/judging-report/')) {
      try {
        const session = await getRegistrationStateFromRequest({ db: getDb(env), request, touchLastSeen: false });
        return await handleJudgingReport(request, env, session);
      } catch (error) {
        const response = sendRegistrationError(error);
        response.headers.set('cache-control', 'no-store, private');
        return response;
      }
    }

    if (["/jueceo", "/jueceo/", "/jueceo/admin", "/jueceo/admin/", "/jueceo/app", "/jueceo/app/", "/jueceo/app/index.html"].includes(url.pathname)) {
      try {
        const session = await getRegistrationStateFromRequest({ db: getDb(env), request, touchLastSeen: false });
        if (session.user.role === 'judging_viewer') return new Response(null, { status: 302, headers: { location: '/jueceo/dictamen', 'cache-control': 'no-store, private' } });
        const admin = url.pathname.startsWith('/jueceo/admin') || url.searchParams.get('mode') === 'admin-editor';
        const judgingAdmin = ["admin", "judging_admin"].includes(session.user.role);
        if (admin) requireJudgingAdmin(session);
        else if (!judgingAdmin && session.user.role !== "judge") throwHttpError("judge_forbidden", "Esta cuenta no tiene acceso a esta seccion.", 403);
        if (["/jueceo", "/jueceo/", "/jueceo/app"].includes(url.pathname)) {
          return new Response(null, { status: 302, headers: { location: judgingAdmin ? '/jueceo/admin' : "/jueceo/app/", "cache-control": "no-store, private" } });
        }
        if (!admin && judgingAdmin) return new Response(null, { status: 302, headers: { location: "/jueceo/admin", "cache-control": "no-store, private" } });
        const response = await env.ASSETS.fetch(request);
        const headers = new Headers(response.headers);
        headers.set("cache-control", "no-store, private");
        headers.set("x-robots-tag", "noindex, nofollow");
        return new Response(response.body, { status: response.status, headers });
      } catch (error) {
        if (error.statusCode === 401 || error.statusCode === 403) {
          return new Response(null, { status: 302, headers: { location: "/login", "cache-control": "no-store, private" } });
        }
        return sendRegistrationError(error);
      }
    }

    if (url.pathname.startsWith('/api/registration/admin/judging/workspace/') || url.pathname.startsWith('/api/registration/admin/judging/editor/')) {
      try {
        const session = await getRegistrationStateFromRequest({db:getDb(env),request,touchLastSeen:false});
        if(url.pathname.startsWith('/api/registration/admin/judging/workspace/export-')) return await handleJudgingExports(request,env,session,{getMediaStore:options=>getParticipantMediaStorage(env,options),sendEmail:options=>sendRegistrationGmailEmail({env,...options})});
        return url.pathname.includes('/editor/')
          ? await handleAdminJudgeEditor(request,env,session)
          : await handleJudgingAdmin(request,env,session,{hashPassword});
      } catch(error) {
        const response=sendRegistrationError(error);
        response.headers.set('cache-control','no-store, private');
        return response;
      }
    }

    if (url.pathname.startsWith("/api/registration/judge/")) {
      try {
        const session = await getRegistrationStateFromRequest({ db: getDb(env), request, touchLastSeen: false });
        return await handleJudgeWorkspace(request, env, session);
      } catch (error) {
        const response = sendRegistrationError(error);
        response.headers.set("cache-control", "no-store, private");
        return response;
      }
    }

    if (url.pathname.startsWith("/media/mi-levitate-demo/")) {
      return serveParticipantDemoPhoto(request, {
        getMediaStore: () => getParticipantMediaStorage(env),
        cache: typeof caches !== "undefined" ? caches.default : undefined,
        waitUntil: context?.waitUntil?.bind(context),
      });
    }

    if (url.pathname.startsWith("/api/participant/") || url.pathname === "/api/registration/admin/participant-portal" || url.pathname === "/api/integrations/jueceocore/program") {
      return handleParticipantPortal(request, env, {
        requireAdmin: requireRegistrationAdmin,
        getMediaStore: (options) => getParticipantMediaStorage(env, options),
        getPhotoDiscovery: () => getParticipantPhotoDiscovery(env),
        getJudgingSnapshot: (eventId, options) => getJudgingSheets(env, eventId, options),
        getJudgingEventList: () => getJudgingEvents(env),
        getJudgingDirectory: (eventId, options) => getJudgingRoutineDirectory(env, eventId, options),
        getJudgingBlockDirectory: (eventId, options) => getJudgingBlockDirectory(env, eventId, options),
      });
    }

    if (url.pathname === "/api/health") {
      return sendJson({ ok: true, storage: "cloudflare-d1" });
    }

    if (url.pathname === "/api/passport/claim") {
      return handlePassportClaim(request, env);
    }

    if (url.pathname === "/api/passport/recover") {
      return handlePassportRecover(request, env);
    }

    if (url.pathname === "/api/passport/me") {
      return handlePassportMe(request, env);
    }

    if (url.pathname === "/api/passport/scan") {
      return handlePassportScan(request, env);
    }

    if (url.pathname === "/api/passport/admin/summary") {
      return handlePassportAdminSummary(request, env);
    }

    if (url.pathname === "/api/passport/admin/export.csv") {
      return handlePassportAdminExport(request, env);
    }

    if (url.pathname === "/api/registration/status") {
      return handleRegistrationStatus(request, env);
    }

    if (url.pathname === "/api/registration/auth/register") {
      return handleRegistrationRegister(request, env);
    }

    if (url.pathname === "/api/registration/auth/login") {
      return handleRegistrationLogin(request, env);
    }

    if (url.pathname === "/api/registration/auth/verify-email") {
      return handleRegistrationVerifyEmail(request, env);
    }

    if (url.pathname === "/api/registration/auth/forgot-password") {
      return handleRegistrationForgotPassword(request, env);
    }

    if (url.pathname === "/api/registration/auth/reset-password") {
      return handleRegistrationResetPassword(request, env);
    }

    if (url.pathname === "/api/registration/auth/logout") {
      return handleRegistrationLogout(request, env);
    }

    if (url.pathname === "/api/registration/student/register") {
      return handleRegistrationStudentRegister(request, env);
    }

    if (url.pathname === "/api/registration/student/login") {
      return handleRegistrationStudentLogin(request, env);
    }

    if (url.pathname === "/api/registration/workshops/lookup") {
      return handleRegistrationWorkshops(request, env, "lookup");
    }

    if (url.pathname === "/api/registration/workshops/enrollment") {
      return handleRegistrationWorkshops(request, env, "enrollment");
    }

    if (url.pathname === "/api/registration/workshops/payment-proof") {
      return handleRegistrationWorkshops(request, env, "proof");
    }

    if (url.pathname === "/api/registration/admin/workshops") {
      return handleRegistrationAdminWorkshops(request, env, "lookup");
    }

    if (url.pathname === "/api/registration/admin/workshops/capacity") {
      return handleRegistrationAdminWorkshops(request, env, "capacity");
    }

    if (url.pathname === "/api/registration/admin/workshops/payment") {
      return handleRegistrationAdminWorkshops(request, env, "payment");
    }

    if (url.pathname === "/api/registration/admin/workshops/payment-proof") {
      return handleRegistrationAdminWorkshops(request, env, "proof");
    }

    if (url.pathname === "/api/registration/admin/workshops/payment-review") {
      return handleRegistrationAdminWorkshops(request, env, "review");
    }

    if (url.pathname === "/api/registration/student/logout") {
      return handleRegistrationStudentLogout(request, env);
    }

    if (url.pathname === "/api/registration/student/me") {
      return handleRegistrationStudentMe(request, env);
    }

    if (url.pathname === "/api/registration/inscription/lookup") {
      return handleRegistrationInscriptionLookup(request, env);
    }

    if (url.pathname === "/api/registration/inscription/payment-lookup") {
      return handleRegistrationInscriptionPaymentLookup(request, env);
    }

    if (url.pathname === "/api/registration/inscription/order") {
      return handleRegistrationInscriptionOrder(request, env);
    }

    if (url.pathname === "/api/registration/inscription/payment-order") {
      return handleRegistrationInscriptionPaymentOrder(request, env);
    }

    if (url.pathname === "/api/registration/inscription/order/proof") {
      return handleRegistrationInscriptionOrderProof(request, env);
    }

    if (url.pathname === "/api/registration/inscription/payment-proof") {
      return handleRegistrationInscriptionPaymentProof(request, env);
    }

    if (url.pathname === "/api/registration/inscription/orders") {
      return handleRegistrationInscriptionOrders(request, env);
    }

    if (url.pathname === "/api/registration/releve/orders") {
      return handleRegistrationReleveOrders(request, env);
    }

    if (url.pathname === "/api/registration/releve/order/proof") {
      return handleRegistrationReleveOrderProof(request, env);
    }

    if (url.pathname === "/api/registration/inscription/order/status") {
      return handleRegistrationInscriptionOrderStatus(request, env);
    }

    if (url.pathname === "/api/registration/shop/order") {
      return handleRegistrationShopOrder(request, env);
    }

    if (url.pathname === "/api/registration/shop/order/lookup") {
      return handleRegistrationShopOrderLookup(request, env);
    }

    if (url.pathname === "/api/registration/shop/order/proof") {
      return handleRegistrationShopOrderProof(request, env);
    }

    if (url.pathname === "/api/registration/admin/pending-report.pdf") {
      return handleRegistrationAdminPdfDownload(request, env);
    }

    if (url.pathname === "/api/registration/admin/payment-orders") {
      return handleRegistrationAdminPaymentOrders(request, env);
    }

    if (url.pathname === "/api/registration/admin/payment-order") {
      return handleRegistrationAdminPaymentOrder(request, env);
    }

    if (url.pathname === "/api/registration/admin/inscription-orders") {
      return handleRegistrationAdminInscriptionOrders(request, env);
    }

    if (url.pathname === "/api/registration/admin/program") {
      return handleRegistrationAdminProgram(request, env);
    }

    if (url.pathname === "/api/registration/admin/judging/events" || url.pathname === "/api/registration/admin/judging/scores") {
      return handleRegistrationAdminJudging(request, env);
    }

    if (url.pathname === "/api/registration/admin/releve-voting/preview") {
      return handleRegistrationAdminReleveVotingPreview(request, env);
    }

    if (url.pathname === "/api/registration/admin/media-drive/connection" || url.pathname === "/api/registration/admin/media-drive/folder") {
      return handleRegistrationAdminMediaDrive(request, env);
    }

    if (url.pathname === "/api/registration/admin/participants") {
      return handleRegistrationAdminParticipants(request, env);
    }

    if (url.pathname === "/api/registration/admin/delete") {
      return handleRegistrationAdminDelete(request, env);
    }

    if (url.pathname === "/api/registration/admin/inscription-order/status") {
      return handleRegistrationAdminInscriptionOrderStatus(request, env);
    }

    if (url.pathname === "/api/registration/admin/inscription-order/notes") {
      return handleRegistrationAdminInscriptionOrderNotes(request, env);
    }

    if (url.pathname === "/api/registration/admin/scanner/pairing-code") {
      return handleRegistrationAdminScannerPairingCode(request, env);
    }

    if (url.pathname === "/api/registration/admin/ticket/scan") {
      return handleRegistrationAdminTicketScan(request, env);
    }

    if (url.pathname === "/api/registration/admin/attendance") {
      return handleRegistrationAttendance(request, env, "admin");
    }

    if (url.pathname === "/api/registration/scanner/attendance") {
      return handleRegistrationAttendance(request, env, "scanner");
    }

    if (url.pathname === "/api/registration/admin/ticket-sales-summary") {
      return handleRegistrationTicketSalesSummary(request, env, "admin");
    }

    if (url.pathname === "/api/registration/scanner/ticket-sales-summary") {
      return handleRegistrationTicketSalesSummary(request, env, "scanner");
    }

    if (url.pathname === "/api/registration/scanner/activate") {
      return handleRegistrationScannerActivate(request, env);
    }

    if (url.pathname === "/api/registration/scanner/me") {
      return handleRegistrationScannerMe(request, env);
    }

    if (url.pathname === "/api/registration/scanner/ticket/scan") {
      return handleRegistrationScannerTicketScan(request, env);
    }

    if (url.pathname === "/api/registration/me") {
      return handleRegistrationMe(request, env);
    }

    if (url.pathname === "/api/registration/judging-sheets") {
      return handleRegistrationAcademyJudgingSheets(request, env);
    }

    if (url.pathname === "/api/registration/bootstrap") {
      return handleRegistrationBootstrap(request, env);
    }

    if (url.pathname === "/api/registration/participants") {
      return handleRegistrationParticipants(request, env);
    }

    if (url.pathname === "/api/registration/choreographers") {
      return handleRegistrationChoreographers(request, env);
    }

    if (url.pathname === "/api/registration/dances") {
      return handleRegistrationDances(request, env);
    }

    if (url.pathname === "/api/registration/music") {
      return handleRegistrationMusic(request, env);
    }

    if (url.pathname.startsWith("/api/")) {
      return sendJson({ error: { code: "not_found", message: "API route not found" } }, 404);
    }

    return await servePublicSitePage(request, env) || env.ASSETS.fetch(request);
  },
};

async function handlePassportClaim(request, env) {
  try {
    assertMethod(request, ["POST"]);

    const body = await readJsonBody(request);
    const token = requireString(body.token, "token");
    const participant = {
      name: requireString(body.name, "name"),
      academy: requireString(body.academy, "academy"),
      category: typeof body.category === "string" ? body.category.trim() : "",
      contact: typeof body.contact === "string" ? body.contact.trim() : "",
    };

    const { sessionToken, state } = await claimPassport({
      db: getDb(env),
      token,
      participant,
      request,
    });

    return sendJson(state, 201, {
      "set-cookie": buildSessionCookie(request, sessionToken),
    });
  } catch (error) {
    return sendHttpError(error);
  }
}

async function handlePassportRecover(request, env) {
  try {
    assertMethod(request, ["POST"]);

    const body = await readJsonBody(request);
    const token = requireString(body.token, "token");
    const result = await recoverPassport({
      db: getDb(env),
      token,
      request,
    });
    const headers = result.sessionToken ? { "set-cookie": buildSessionCookie(request, result.sessionToken) } : {};

    return sendJson(
      {
        status: result.status,
        state: result.state ?? null,
      },
      200,
      headers,
    );
  } catch (error) {
    return sendHttpError(error);
  }
}

async function handlePassportMe(request, env) {
  try {
    assertMethod(request, ["GET"]);
    const state = await getPassportStateFromRequest({ db: getDb(env), request });
    return sendJson(state);
  } catch (error) {
    return sendHttpError(error);
  }
}

async function handlePassportScan(request, env) {
  try {
    assertMethod(request, ["POST"]);

    const body = await readJsonBody(request);
    const eventSlug = requireString(body.eventSlug, "eventSlug");
    const stationSlug = requireString(body.stationSlug, "stationSlug");
    const result = await scanStation({
      db: getDb(env),
      request,
      eventSlug,
      stationSlug,
    });

    return sendJson(result);
  } catch (error) {
    return sendHttpError(error);
  }
}

async function handlePassportAdminSummary(request, env) {
  try {
    assertMethod(request, ["GET"]);
    requirePassportAdmin(request, env);

    const url = new URL(request.url);
    const eventSlug = url.searchParams.get("eventSlug") || "levitate-cdmx-2026";
    const summary = await getPassportAdminSummary(getDb(env), eventSlug);

    return sendJson(summary);
  } catch (error) {
    return sendHttpError(error);
  }
}

async function handlePassportAdminExport(request, env) {
  try {
    assertMethod(request, ["GET"]);
    requirePassportAdmin(request, env);

    const url = new URL(request.url);
    const eventSlug = url.searchParams.get("eventSlug") || "levitate-cdmx-2026";
    const csv = await getPassportAdminCsv(getDb(env), eventSlug);

    return new Response(csv.body, {
      status: 200,
      headers: {
        "content-disposition": `attachment; filename="${csv.filename}"`,
        "content-type": "text/csv; charset=utf-8",
      },
    });
  } catch (error) {
    return sendHttpError(error);
  }
}

async function handleRegistrationRegister(request, env) {
  try {
    assertMethod(request, ["POST"]);

    const body = await readJsonBody(request);
    const name = requireString(body.name, "name");
    const username = normalizeUsername(requireString(body.username, "username"));
    const email = normalizeEmail(requireString(body.email, "email"));
    const password = requireString(body.password, "password");
    const academyName = requireString(body.academy, "academy");
    const phone = optionalString(body.phone);
    const academyOriginType = requireRegistrationChoice(body.academyOriginType || "mexico", "academyOriginType", registrationAcademyOriginTypes);
    const academyOriginState =
      academyOriginType === "mexico" ? requireRegistrationChoice(body.academyState, "academyState", registrationMexicoStates) : null;
    const academyOriginCountry = academyOriginType === "international" ? requireString(body.academyCountry, "academyCountry").slice(0, 90) : "México";

    if (!phone) {
      throwHttpError("validation_error", "El teléfono del responsable es obligatorio.", 400);
    }

    if (password.length < 8) {
      throwHttpError("weak_password", "La contraseña debe tener al menos 8 caracteres", 400);
    }

    const db = getDb(env);
    const existingUser = await db
      .prepare(
        `
          SELECT id
          FROM registration_users
          WHERE username = ? OR email = ?
          LIMIT 1
        `,
      )
      .bind(username, email)
      .first();

    if (existingUser) {
      throwHttpError("registration_user_exists", "Ese usuario o correo ya está registrado", 409);
    }

    const academyId = crypto.randomUUID();
    const userId = crypto.randomUUID();
    const passwordHash = await hashPassword(password);

    await createRegistrationAcademy(db, {
      academyId,
      academyName,
      academyOriginCountry,
      academyOriginState,
      academyOriginType,
      contactName: name,
      email,
      phone,
    });

    await db
      .prepare(
        `
          INSERT INTO registration_users (
            id,
            academy_id,
            name,
            username,
            email,
            password_hash
          )
          VALUES (?, ?, ?, ?, ?, ?)
        `,
      )
      .bind(userId, academyId, name, username, email, passwordHash)
      .run();

    const state = await getRegistrationStateByUserId(db, userId);
    const verification = await createRegistrationEmailVerification(db, userId, request, env);
    const confirmationEmail = await sendRegistrationConfirmationEmail({
      env,
      request,
      verificationUrl: verification.url,
      session: state,
    });

    return sendJson(
      {
        ok: true,
        status: "pending_email_verification",
        message: "Te enviamos un correo para confirmar tu cuenta antes de ingresar al panel.",
        user: {
          email: state.user.email,
        },
        confirmationEmail,
        ...(verification.debugUrl ? { debugVerificationUrl: verification.debugUrl } : {}),
      },
      201,
    );
  } catch (error) {
    return sendRegistrationError(error);
  }
}

async function handleRegistrationLogin(request, env) {
  try {
    assertMethod(request, ["POST"]);

    const body = await readJsonBody(request);
    const username = normalizeUsername(requireString(body.username, "username"));
    const password = requireString(body.password, "password");
    const db = getDb(env);
    const user = await db
      .prepare(
        `
          SELECT *
          FROM registration_users
          WHERE (username = ? OR email = ?)
            AND status = 'active'
          LIMIT 1
        `,
      )
      .bind(username, normalizeEmail(username))
      .first();

    if (!user || !(await verifyPassword(password, user.password_hash))) {
      throwHttpError("registration_login_invalid", "Usuario o contraseña incorrectos", 401);
    }

    if (!user.email_confirmed_at) {
      throwHttpError(
        "registration_email_unconfirmed",
        "Confirma tu correo con el enlace que te enviamos para entrar.",
        403,
      );
    }

    const sessionToken = await createRegistrationSession(db, user.id, request);
    const state = await getRegistrationStateByUserId(db, user.id);

    return sendJson(state, 200, {
      "set-cookie": buildRegistrationSessionCookie(request, sessionToken),
    });
  } catch (error) {
    return sendRegistrationError(error);
  }
}

async function handleRegistrationVerifyEmail(request, env) {
  try {
    assertMethod(request, ["GET", "POST"]);

    const token =
      request.method === "GET"
        ? requireString(new URL(request.url).searchParams.get("token"), "token")
        : requireString((await readJsonBody(request)).token, "token");
    const tokenHash = await hashToken(token);
    const db = getDb(env);
    const verification = await db
      .prepare(
        `
          SELECT
            registration_email_verification_tokens.id,
            registration_email_verification_tokens.user_id
          FROM registration_email_verification_tokens
          INNER JOIN registration_users
            ON registration_users.id = registration_email_verification_tokens.user_id
          WHERE registration_email_verification_tokens.verification_token_hash = ?
            AND registration_email_verification_tokens.used_at IS NULL
            AND registration_email_verification_tokens.expires_at > datetime('now')
            AND registration_users.status = 'active'
          LIMIT 1
        `,
      )
      .bind(tokenHash)
      .first();

    if (!verification) {
      throwHttpError("registration_email_verification_invalid", "El enlace de confirmación expiró o ya fue usado", 400);
    }

    await db.batch([
      db
        .prepare(
          `
            UPDATE registration_users
            SET email_confirmed_at = COALESCE(email_confirmed_at, datetime('now')),
                updated_at = datetime('now')
            WHERE id = ?
          `,
        )
        .bind(verification.user_id),
      db
        .prepare(
          `
            UPDATE registration_email_verification_tokens
            SET used_at = datetime('now')
            WHERE id = ?
          `,
        )
        .bind(verification.id),
    ]);

    const sessionToken = await createRegistrationSession(db, verification.user_id, request);
    const state = await getRegistrationStateByUserId(db, verification.user_id);

    if (request.method === "GET") {
      return new Response(null, {
        status: 303,
        headers: {
          location: buildRegistrationAuthLandingUrl(request, env, { confirmed: "1" }),
          "set-cookie": buildRegistrationSessionCookie(request, sessionToken),
        },
      });
    }

    return sendJson(state, 200, {
      "set-cookie": buildRegistrationSessionCookie(request, sessionToken),
    });
  } catch (error) {
    return sendRegistrationError(error);
  }
}

async function handleRegistrationForgotPassword(request, env) {
  try {
    assertMethod(request, ["POST"]);

    const body = await readJsonBody(request);
    const identifier = normalizeUsername(requireString(body.identifier, "identifier"));
    const db = getDb(env);
    const user = await db
      .prepare(
        `
          SELECT *
          FROM registration_users
          WHERE (username = ? OR email = ?)
            AND status = 'active'
            AND email_confirmed_at IS NOT NULL
          LIMIT 1
        `,
      )
      .bind(identifier, normalizeEmail(identifier))
      .first();

    const message = "Si encontramos una cuenta confirmada, enviaremos un enlace para cambiar la contraseña.";

    if (!user || /@[^@]*\.invalid$/i.test(user.email || "")) {
      return sendJson({ ok: true, message });
    }

    const reset = await createRegistrationPasswordReset(db, user.id, request, env);
    await sendRegistrationPasswordResetEmail({
      env,
      request,
      resetUrl: reset.url,
      user,
    });

    return sendJson({
      ok: true,
      message,
      ...(reset.debugUrl ? { debugResetUrl: reset.debugUrl } : {}),
    });
  } catch (error) {
    return sendRegistrationError(error);
  }
}

async function handleRegistrationResetPassword(request, env) {
  try {
    assertMethod(request, ["POST"]);

    const body = await readJsonBody(request);
    const token = requireString(body.token, "token");
    const password = requireString(body.password, "password");

    if (password.length < 8) {
      throwHttpError("weak_password", "La contraseña debe tener al menos 8 caracteres", 400);
    }

    const tokenHash = await hashToken(token);
    const db = getDb(env);
    const reset = await db
      .prepare(
        `
          SELECT
            registration_password_reset_tokens.id,
            registration_password_reset_tokens.user_id
          FROM registration_password_reset_tokens
          INNER JOIN registration_users
            ON registration_users.id = registration_password_reset_tokens.user_id
          WHERE registration_password_reset_tokens.reset_token_hash = ?
            AND registration_password_reset_tokens.used_at IS NULL
            AND registration_password_reset_tokens.expires_at > datetime('now')
            AND registration_users.status = 'active'
            AND registration_users.email_confirmed_at IS NOT NULL
          LIMIT 1
        `,
      )
      .bind(tokenHash)
      .first();

    if (!reset) {
      throwHttpError("registration_password_reset_invalid", "El enlace para cambiar contraseña expiró o ya fue usado", 400);
    }

    const passwordHash = await hashPassword(password);

    await db.batch([
      db
        .prepare(
          `
            UPDATE registration_users
            SET password_hash = ?,
                updated_at = datetime('now')
            WHERE id = ?
          `,
        )
        .bind(passwordHash, reset.user_id),
      db
        .prepare(
          `
            UPDATE registration_password_reset_tokens
            SET used_at = datetime('now')
            WHERE id = ?
          `,
        )
        .bind(reset.id),
      db.prepare("DELETE FROM registration_sessions WHERE user_id = ?").bind(reset.user_id),
    ]);

    const sessionToken = await createRegistrationSession(db, reset.user_id, request);
    const state = await getRegistrationStateByUserId(db, reset.user_id);

    return sendJson(state, 200, {
      "set-cookie": buildRegistrationSessionCookie(request, sessionToken),
    });
  } catch (error) {
    return sendRegistrationError(error);
  }
}

async function handleRegistrationLogout(request, env) {
  try {
    assertMethod(request, ["POST"]);

    const sessionToken = readCookie(request, registrationSessionCookieName);

    if (sessionToken) {
      await getDb(env)
        .prepare("DELETE FROM registration_sessions WHERE session_token_hash = ?")
        .bind(await hashToken(sessionToken))
        .run();
    }

    return sendJson(
      { ok: true },
      200,
      {
        "set-cookie": expireRegistrationSessionCookie(request),
      },
    );
  } catch (error) {
    return sendRegistrationError(error);
  }
}

async function handleRegistrationStudentRegister(request, env) {
  return handleRegistrationStudentAccess(request, env, 201);
}

async function handleRegistrationStudentLogin(request, env) {
  return handleRegistrationStudentAccess(request, env, 200);
}

async function handleRegistrationStudentAccess(request, env, status = 200) {
  try {
    assertMethod(request, ["POST"]);

    const body = await readJsonBody(request);
    const curp = normalizeCurp(requireString(body.curp ?? body.identifier, "curp"));

    if (curp.length !== 18) {
      throwHttpError("invalid_curp", "La CURP debe tener 18 caracteres", 400);
    }

    const db = getDb(env);
    await requireRegistrationCurpExists(db, curp);

    const user = await ensureRegistrationStudentProfile(db, curp);
    const sessionToken = await createRegistrationStudentSession(db, user.id, request);
    const state = await getRegistrationStudentState(db, user);

    return sendJson(state, status, {
      "set-cookie": buildRegistrationStudentSessionCookie(request, sessionToken),
    });
  } catch (error) {
    return sendRegistrationError(error);
  }
}

async function handleRegistrationStudentLogout(request, env) {
  try {
    assertMethod(request, ["POST"]);

    const sessionToken = readCookie(request, registrationStudentSessionCookieName);

    if (sessionToken) {
      await getDb(env)
        .prepare("DELETE FROM registration_student_sessions WHERE session_token_hash = ?")
        .bind(await hashToken(sessionToken))
        .run();
    }

    return sendJson(
      { ok: true },
      200,
      {
        "set-cookie": expireRegistrationStudentSessionCookie(request),
      },
    );
  } catch (error) {
    return sendRegistrationError(error);
  }
}

async function handleRegistrationStudentMe(request, env) {
  try {
    assertMethod(request, ["GET"]);
    const session = await getRegistrationStudentStateFromRequest({ db: getDb(env), request });
    return sendJson(session);
  } catch (error) {
    return sendRegistrationError(error);
  }
}

function getRegistrationPolicy(env) {
  // This public availability policy contains no participant or payment data.
  const pausedVenues = [...new Set(String(env.REGISTRATION_PAUSED_VENUES || "")
    .split(",").map((venue) => venue.trim().toLowerCase()).filter((venue) => registrationVenues.has(venue)))];
  const acquisitionClosureSource = env.REGISTRATION_ACQUISITIONS_CLOSED_VENUES
    ?? registrationPolicyDefaults.acquisitionsClosedVenues;
  const acquisitionsClosedVenues = [...new Set(String(acquisitionClosureSource || "")
    .split(",").map((venue) => venue.trim().toLowerCase()).filter((venue) => registrationVenues.has(venue)))];
  return resolveRegistrationPolicy(pausedVenues, Date.now(), undefined, acquisitionsClosedVenues);
}

function assertRegistrationAcquisitionOpen(venue, acquisitionsClosedVenues) {
  if (acquisitionsClosedVenues.includes(venue)) {
    throwHttpError("registration_acquisitions_closed",
      venue === "veracruz" || venue === "cdmx"
        ? "El periodo de registros de esta sede ha concluido."
        : registrationPolicyDefaults.acquisitionsMessage, 403);
  }
}

function getRegistrationLineVenues(lineItems, fallbackVenue = "") {
  const venues = (lineItems || []).map((lineItem) => optionalString(lineItem?.venue).toLowerCase()).filter(Boolean);
  if (venues.length === 0 && fallbackVenue) venues.push(optionalString(fallbackVenue).toLowerCase());
  return [...new Set(venues)];
}

function assertRegistrationLineAcquisitionsOpen(lineItems, fallbackVenue, acquisitionsClosedVenues) {
  const closedVenue = getRegistrationLineVenues(lineItems, fallbackVenue)
    .find((venue) => acquisitionsClosedVenues.includes(venue));
  if (closedVenue) assertRegistrationAcquisitionOpen(closedVenue, acquisitionsClosedVenues);
}

function getChoreographyCreationWriteGuard(env, venues) {
  // Only new choreography INSERTs are restricted; payment and profile flows remain open.
  const { basePausedVenues, temporaryOpening } = getRegistrationPolicy(env || {});
  const restricted = venues.filter((venue) => basePausedVenues.includes(venue));
  if (!restricted.length) return { sql: "1", values: [] };
  if (!temporaryOpening || restricted.some((venue) => venue !== temporaryOpening.venue)) {
    return { sql: "0", values: [] };
  }
  // Check the database clock at the write, even if validation started before midnight.
  return {
    sql: "unixepoch('now') >= ? AND unixepoch('now') < ?",
    values: [Date.parse(temporaryOpening.startsAt) / 1000, Date.parse(temporaryOpening.endsAt) / 1000],
  };
}

function assertChoreographyCreationOpen(venue, pausedVenues) {
  if (pausedVenues.includes(venue)) {
    throwHttpError("registration_paused", registrationPolicyDefaults.message, 403);
  }
}

async function handleRegistrationStatus(request, env) {
  try {
    assertMethod(request, ["GET"]);
    return sendJson({ registrationPolicy: getRegistrationPolicy(env) }, 200, { "cache-control": "no-store" });
  } catch (error) {
    return sendRegistrationError(error);
  }
}

async function handleRegistrationMe(request, env) {
  try {
    assertMethod(request, ["GET"]);
    const session = await getRegistrationStateFromRequest({ db: getDb(env), request });
    return sendJson(session);
  } catch (error) {
    return sendRegistrationError(error);
  }
}

async function handleRegistrationAcademyJudgingSheets(request, env) {
  try {
    assertMethod(request, ["GET"]);
    const db = getDb(env);
    const session = await requireRegistrationAcademy(request, db);
    return await handleAcademyJudgingSheets(request, {
      db,
      academyId: session.academy.id,
      getJudgingSnapshot: (eventId, options) => getJudgingSheets(env, eventId, options),
    });
  } catch (error) {
    const response = sendRegistrationError(error);
    response.headers.set("cache-control", "private, no-store");
    response.headers.set("vary", "Cookie");
    response.headers.set("x-content-type-options", "nosniff");
    return response;
  }
}

async function handleRegistrationBootstrap(request, env) {
  try {
    assertMethod(request, ["GET"]);

    const db = getDb(env);
    const session = await requireRegistrationAcademy(request, db);
    const academyId = session.academy.id;
    await refreshSinglePassPrices(db, session.user.role === "admin" ? {} : { academyId });

    return sendJson({
      ...session,
      participants: await getRegistrationParticipants(db, academyId),
      choreographers: await getRegistrationChoreographers(db, academyId),
      dances: await getRegistrationDances(db, academyId),
      inscriptionOrders: await getRegistrationInscriptionOrders(db, academyId, { currentOnly: true }),
    });
  } catch (error) {
    return sendRegistrationError(error);
  }
}

async function handleRegistrationParticipants(request, env) {
  try {
    assertMethod(request, ["GET", "POST", "DELETE"]);

    const db = getDb(env);
    const session = await requireRegistrationAcademy(request, db);
    const academyId = session.academy.id;

    if (request.method === "GET") {
      return sendJson({ participants: await getRegistrationParticipants(db, academyId) });
    }

    if (request.method === "DELETE") {
      const participantId = await getRegistrationDeleteRecordId(request);
      await deleteRegistrationParticipant(db, academyId, participantId);
      return sendJson({
        dances: await getRegistrationDances(db, academyId),
        participants: await getRegistrationParticipants(db, academyId),
      });
    }

    const body = await readJsonBody(request);
    const fullName = requireString(body.fullName, "fullName");
    const isInternational = session.academy.originType === "international";
    const curp = isInternational
      ? normalizeRegistrationDocument(requireString(body.curp, "documentNumber"))
      : normalizeCurp(requireString(body.curp, "curp"));
    const birthDate = requireString(body.birthDate, "birthDate");
    const participantEvent = requireRegistrationEvent(body.eventId || defaultRegistrationParticipantEventId);
    const participantClassification = getRegistrationParticipantEventClassification(
      { birth_date: birthDate },
      participantEvent.id,
    );
    const age = participantClassification?.age ?? null;
    const division = participantClassification?.division || "";
    const shirtSize = requireRegistrationChoice(body.shirtSize, "shirtSize", registrationShirtSizes);
    const isReleveTeacher = optionalBoolean(body.isReleveTeacher);

    if (age == null) {
      throwHttpError(
        "invalid_birth_date",
        `La fecha de nacimiento debe ser válida para la edición ${participantEvent.id}.`,
        400,
      );
    }

    if (isInternational && curp.length < 3) {
      throwHttpError("invalid_document_number", "Ingresa un número de documento válido", 400);
    }

    if (!isInternational && curp.length !== 18) {
      throwHttpError("invalid_curp", "La CURP debe tener 18 caracteres", 400);
    }

    if (isReleveTeacher) {
      await assertRegistrationReleveTeacherEligibility(db, academyId);
    }

    await db
      .prepare(
        `
          INSERT INTO registration_participants (
            id,
            academy_id,
            full_name,
            curp,
            birth_date,
            age,
            division,
            shirt_size,
            is_international,
            is_releve_teacher,
            created_by_user_id
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
      )
      .bind(
        crypto.randomUUID(),
        academyId,
        fullName,
        curp,
        birthDate,
        age,
        division,
        shirtSize,
        isInternational ? 1 : 0,
        isReleveTeacher ? 1 : 0,
        session.user.id,
      )
      .run();

    await syncRegistrationShopOrdersForParticipantCurp(db, curp, { includeLinked: true });

    const participant = await db
      .prepare(
        `
          SELECT *
          FROM registration_participants
          WHERE academy_id = ? AND curp = ?
          LIMIT 1
        `,
      )
      .bind(academyId, curp)
      .first();

    return sendJson({ participant: serializeRegistrationParticipant(participant) }, 201);
  } catch (error) {
    return sendRegistrationError(error);
  }
}

async function handleRegistrationWorkshops(request, env, action) {
  try {
    assertMethod(request, ["POST"]);
    const db = getDb(env);
    const body = await readJsonBody(request);
    if (!body || typeof body !== "object" || Array.isArray(body)) throwHttpError("validation_error", "Envía los datos del workshop como un objeto JSON.", 400);
    const curp = normalizeCurp(requireString(body.curp, "curp"));
    if (curp.length !== 18) throwHttpError("invalid_curp", "La CURP debe tener 18 caracteres", 400);
    const access = await requireRegistrationInscriptionLookupAccess({ db, request, curp });
    const options = { academyId: access.scope === "academy" ? access.session.academy.id : null };
    if (action !== "lookup") {
      assertRegistrationAcquisitionOpen(workshopEvent.venue, getRegistrationPolicy(env).acquisitionsClosedVenues);
    }
    const workshops = action === "enrollment"
      ? await saveWorkshopEnrollment(db, curp, body, options)
      : action === "proof"
      ? await submitWorkshopPaymentProof(db, curp, body, getRegistrationPaymentProofInput(body), options)
      : await getWorkshopLookup(db, curp, options);
    return sendJson({ workshops });
  } catch (error) {
    return sendRegistrationError(error);
  }
}

async function handleRegistrationAdminWorkshops(request, env, action) {
  try {
    assertMethod(request, [action === "lookup" || action === "proof" ? "GET" : "POST"]);
    const db = getDb(env);
    const access = await requireRegistrationAdmin(request, env, db, { touchLastSeen: false });
    if (action === "lookup") return sendJson({ workshops: await getAdminWorkshops(db) });
    if (action === "proof") {
      const params = new URL(request.url).searchParams;
      const curp = normalizeCurp(requireString(params.get("curp"), "curp"));
      if (curp.length !== 18) throwHttpError("invalid_curp", "La CURP debe tener 18 caracteres", 400);
      return sendJson({ proof: await getWorkshopPaymentProof(db, curp, requireString(params.get("proofId"), "proofId")) });
    }
    const body = await readJsonBody(request);
    if (!body || typeof body !== "object" || Array.isArray(body)) throwHttpError("validation_error", "Envía los datos del workshop como un objeto JSON.", 400);
    if (action === "capacity") return sendJson({ workshops: await saveWorkshopCapacity(db, body) });
    const curp = normalizeCurp(requireString(body.curp, "curp"));
    if (curp.length !== 18) throwHttpError("invalid_curp", "La CURP debe tener 18 caracteres", 400);
    return sendJson({ workshops: action === "review"
      ? await reviewWorkshopPaymentProof(db, curp, body, access.session.user)
      : await saveWorkshopPayment(db, curp, body, access.session.user) });
  } catch (error) {
    return sendRegistrationError(error);
  }
}

function getAcademyInscriptionEvent(body, access) {
  if (body.eventId === undefined) return null;
  if (access.scope !== "academy") {
    throwHttpError("registration_inscription_lookup_forbidden", "Solo la academia puede seleccionar una edición.", 403);
  }
  const identifier = normalizeCurp(body.curp);
  if (access.session.academy.originType === "international") {
    if (identifier.length < 3 || normalizeRegistrationDocument(identifier) !== identifier) {
      throwHttpError("invalid_registration_identifier", "Ingresa un número de documento válido.", 400);
    }
  } else if (identifier.length !== 18) {
    throwHttpError("invalid_curp", "La CURP debe tener 18 caracteres", 400);
  }
  return requireActiveAcademyEvent(body.eventId);
}

function requireActiveAcademyEvent(eventId) {
  const event = requireRegistrationEvent(eventId);
  if (!isRegistrationEventCurrentOrFuture(event.id)) {
    throwHttpError("registration_acquisitions_closed", "Esta edición ha concluido.", 403);
  }
  return event;
}

async function handleRegistrationInscriptionLookup(request, env) {
  try {
    assertMethod(request, ["POST"]);

    const db = getDb(env);
    const body = await readJsonBody(request);
    const curp = normalizeCurp(requireString(body.curp, "curp"));

    if (body.eventId === undefined && curp.length !== 18) {
      throwHttpError("invalid_curp", "La CURP debe tener 18 caracteres", 400);
    }

    const access = await requireRegistrationInscriptionLookupAccess({ db, request, curp });

    const lookup = await getRegistrationInscriptionLookup(db, curp, {
      academyId: access.scope === "academy" ? access.session.academy.id : null,
      event: getAcademyInscriptionEvent(body, access),
      orderId: optionalString(body.orderId),
      acquisitionsClosedVenues: getRegistrationPolicy(env).acquisitionsClosedVenues,
    });
    return sendJson(serializePublicRegistrationInscriptionLookup(lookup));
  } catch (error) {
    return sendRegistrationError(error);
  }
}

async function handleRegistrationInscriptionPaymentLookup(request, env) {
  try {
    assertMethod(request, ["POST"]);

    const db = getDb(env);
    const body = await readJsonBody(request);
    const curp = normalizeCurp(requireString(body.curp, "curp"));

    if (curp.length !== 18) {
      throwHttpError("invalid_curp", "La CURP debe tener 18 caracteres", 400);
    }

    const access = await requireRegistrationInscriptionLookupAccess({ db, request, curp });
    const lookup = await getRegistrationInscriptionLookup(db, curp, {
      academyId: access.scope === "academy" ? access.session.academy.id : null,
      orderId: optionalString(body.orderId),
      acquisitionsClosedVenues: getRegistrationPolicy(env).acquisitionsClosedVenues,
    });
    return sendJson(serializePublicRegistrationInscriptionPaymentLookup(lookup));
  } catch (error) {
    return sendRegistrationError(error);
  }
}

async function handleRegistrationInscriptionOrder(request, env) {
  try {
    assertMethod(request, ["POST"]);

    const db = getDb(env);
    const body = await readJsonBody(request);
    const curp = normalizeRegistrationLookupIdentifier(requireString(body.curp, "curp"));

    assertRegistrationLookupIdentifier(curp);

    const access = await requireRegistrationInscriptionLookupAccess({ db, request, curp });
    const event = getAcademyInscriptionEvent(body, access);
    const { acquisitionsClosedVenues } = getRegistrationPolicy(env);
    if (event) assertRegistrationAcquisitionOpen(event.venueKey, acquisitionsClosedVenues);

    const buyerPhoneContact =
      access.scope === "academy" && access.session.academy.originType === "international"
        ? null
        : getRegistrationBuyerPhoneContact(body);
    const lookup = await createOrUpdateRegistrationInscriptionOrder(db, curp, buyerPhoneContact, {
      academyId: access.scope === "academy" ? access.session.academy.id : null,
      event,
      acquisitionsClosedVenues,
    });
    return sendJson(
      {
        order: lookup.order ? serializePublicRegistrationInscriptionOrder(lookup.order) : null,
        lookup: serializePublicRegistrationInscriptionLookup(lookup),
      },
      201,
    );
  } catch (error) {
    return sendRegistrationError(error);
  }
}

async function handleRegistrationInscriptionPaymentOrder(request, env) {
  try {
    assertMethod(request, ["POST"]);

    const db = getDb(env);
    const body = await readJsonBody(request);
    const curp = normalizeCurp(requireString(body.curp, "curp"));

    if (curp.length !== 18) {
      throwHttpError("invalid_curp", "La CURP debe tener 18 caracteres", 400);
    }

    const access = await requireRegistrationInscriptionLookupAccess({ db, request, curp });
    const buyerPhoneContact = getRegistrationBuyerPhoneContact(body);
    const lookup = await createOrUpdateRegistrationInscriptionOrder(db, curp, buyerPhoneContact, {
      academyId: access.scope === "academy" ? access.session.academy.id : null,
      acquisitionsClosedVenues: getRegistrationPolicy(env).acquisitionsClosedVenues,
    });

    return sendJson(
      {
        order: lookup.order ? serializePublicRegistrationInscriptionPaymentOrder(lookup.order) : null,
        lookup: serializePublicRegistrationInscriptionPaymentLookup(lookup),
      },
      201,
    );
  } catch (error) {
    return sendRegistrationError(error);
  }
}

async function handleRegistrationInscriptionOrderProof(request, env) {
  try {
    assertMethod(request, ["POST"]);
    const proofReceivedAt = Date.now();

    const db = getDb(env);
    const body = await readJsonBody(request);
    const curp = normalizeRegistrationLookupIdentifier(requireString(body.curp, "curp"));
    const orderId = requireString(body.orderId, "orderId");

    assertRegistrationLookupIdentifier(curp);

    const access = await requireRegistrationInscriptionLookupAccess({ db, request, curp });

    let order = await getRegistrationInscriptionOrderRecordByIdAndCurp(db, orderId, curp);
    if (access.scope === "academy" && order.academy_id !== access.session.academy.id) {
      throwHttpError("registration_inscription_lookup_forbidden", "No tienes acceso a esa inscripción", 403);
    }
    assertRegistrationLineAcquisitionsOpen(
      parseRegistrationOrderLineItems(order.line_items_json),
      order.venue,
      getRegistrationPolicy(env).acquisitionsClosedVenues,
    );
    order = await refreshRegistrationOrdinaryInscriptionPrice(db, order, proofReceivedAt);
    const serializedOrder = await saveRegistrationInscriptionPaymentProof(db, order, body, { receivedAt: proofReceivedAt });

    return sendJson({ order: serializePublicRegistrationInscriptionOrder(serializedOrder) }, 201);
  } catch (error) {
    return sendRegistrationError(error);
  }
}

async function handleRegistrationShopOrder(request, env) {
  try {
    assertMethod(request, ["POST"]);

    const db = getDb(env);
    const body = await readJsonBody(request);

    let ticketCatalog;
    if (hasRegistrationTicketItems(body.items)) {
      const eventId = optionalString(body.eventId);
      if (!eventId) throwHttpError("shop_ticket_event_required", "Elige el evento para tus boletos.", 400);
      ticketCatalog = getTicketEvent(eventId);
      if (!ticketCatalog) throwHttpError("shop_ticket_event_invalid", "El evento seleccionado no está disponible.", 400);
      if (registrationTicketSalesAreClosed(env, ticketCatalog)) throwTicketSalesClosed();
    }

    const curp = normalizeCurp(requireString(body.curp, "curp"));
    const buyerContact = getRegistrationShopBuyerContact(body);
    const buyerPhoneContact = getRegistrationBuyerPhoneContact(body);

    if (curp.length !== 18) {
      throwHttpError("invalid_curp", "La CURP debe tener 18 caracteres", 400);
    }

    // A public ticket purchase only requires buyer details. Mixed orders that
    // read a participant's choreography must also authenticate that participant.
    if (ticketCatalog && ticketCatalog.eventId !== ticketEvent.eventId
      && body.items.some((item) => registrationShopProducts.get(optionalString(item?.productId ?? item?.id))?.itemType === "media")) {
      await requireRegistrationInscriptionLookupAccess({ db, request, curp });
    }

    const order = await createRegistrationShopOrder(db, {
      ticketCatalog,
      previousOrderId: optionalString(body.orderId),
      previousAccessToken: optionalString(body.accessToken),
      buyerContact,
      buyerPhoneContact,
      curp,
      discountCode: optionalString(body.discountCode),
      items: body.items,
    });

    return sendJson({ order: await serializePublicRegistrationShopOrderWithProof(db, order) }, 201);
  } catch (error) {
    return sendRegistrationError(error);
  }
}

function hasRegistrationTicketItems(items) {
  return Array.isArray(items) && items.some((item) => {
    const productId = optionalString(item?.productId ?? item?.id);
    return registrationShopProducts.get(productId)?.itemType === "ticket";
  });
}

function throwTicketSalesClosed() {
  throwHttpError("ticket_sales_closed", "La venta de boletos digitales ha concluido.", 403);
}

function registrationTicketSalesAreClosed(env, catalog) {
  return !catalog || env.TICKET_SALES_PAUSED === "true" || Date.now() >= Date.parse(catalog.salesEndsAt);
}

async function handleRegistrationShopOrderLookup(request, env) {
  try {
    assertMethod(request, ["POST"]);

    const db = getDb(env);
    const body = await readJsonBody(request);
    const orderId = requireString(body.orderId, "orderId");
    const accessToken = requireString(body.accessToken, "accessToken");

    let order = await getRegistrationShopOrderRecordByIdAndAccessToken(db, orderId, accessToken, { refreshPrices: false });
    const hasTicketLineItems = parseRegistrationOrderLineItems(order.line_items_json)
      .some(isRegistrationShopTicketPaymentLineItem);
    if (!hasTicketLineItems || !registrationTicketSalesAreClosed(env, getTicketEvent(order.event_id || ticketEvent.eventId))) {
      order = await refreshSinglePassPrices(db, { order });
    }
    return sendJson({ order: await serializePublicRegistrationShopOrderWithProof(db, order) });
  } catch (error) {
    return sendRegistrationError(error);
  }
}

async function handleRegistrationShopOrderProof(request, env) {
  try {
    assertMethod(request, ["POST"]);

    const db = getDb(env);

    const body = await readJsonBody(request);
    const orderId = requireString(body.orderId, "orderId");
    const accessToken = requireString(body.accessToken, "accessToken");
    let order = await getRegistrationShopOrderRecordByIdAndAccessToken(db, orderId, accessToken, { refreshPrices: false });
    const hasTicketLineItems = parseRegistrationOrderLineItems(order.line_items_json)
      .some(isRegistrationShopTicketPaymentLineItem);
    if (hasTicketLineItems && registrationTicketSalesAreClosed(env, getTicketEvent(order.event_id || ticketEvent.eventId))) {
      throwTicketSalesClosed();
    }
    order = await refreshSinglePassPrices(db, { order });
    const existingProof = await getLatestShopProofMetadata(db, order.id);

    if (existingProof && order.status !== "rejected") {
      throwHttpError("payment_proof_already_uploaded", "Esta orden ya tiene un comprobante cargado.", 409);
    }

    const proof = getRegistrationPaymentProofInput(body);

    await db
      .prepare(
        `
          INSERT INTO registration_shop_payment_proofs (
            id,
            order_id,
            file_name,
            content_type,
            file_size,
            data_url,
            uploaded_at,
            created_at
          )
          VALUES (?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
        `,
      )
      .bind(crypto.randomUUID(), order.id, proof.fileName, proof.contentType, proof.fileSize, proof.dataUrl)
      .run();

    await db
      .prepare(
        `
          UPDATE registration_shop_orders
          SET status = CASE
              WHEN status = 'paid' THEN status
              ELSE 'payment_reported'
            END,
            reviewed_by = CASE
              WHEN status = 'paid' THEN reviewed_by
              ELSE NULL
            END,
            reviewed_at = CASE
              WHEN status = 'paid' THEN reviewed_at
              ELSE NULL
            END,
            rejection_reason = CASE
              WHEN status = 'paid' THEN rejection_reason
              ELSE NULL
            END,
            rejection_message = CASE
              WHEN status = 'paid' THEN rejection_message
              ELSE NULL
            END,
            updated_at = datetime('now')
          WHERE id = ?
        `,
      )
      .bind(order.id)
      .run();

    const updatedOrder = await getRegistrationShopOrderRecordByIdAndAccessToken(db, order.id, accessToken);

    return sendJson({ order: await serializePublicRegistrationShopOrderWithProof(db, updatedOrder) }, 201);
  } catch (error) {
    return sendRegistrationError(error);
  }
}

async function handleRegistrationInscriptionPaymentProof(request, env) {
  try {
    assertMethod(request, ["POST"]);
    const proofReceivedAt = Date.now();

    const db = getDb(env);

    const body = await readJsonBody(request);
    const curp = normalizeCurp(requireString(body.curp, "curp"));
    const orderId = requireString(body.orderId, "orderId");

    if (curp.length !== 18) {
      throwHttpError("invalid_curp", "La CURP debe tener 18 caracteres", 400);
    }

    const access = await requireRegistrationInscriptionLookupAccess({ db, request, curp });
    let order = await getRegistrationInscriptionOrderRecordByIdAndCurp(db, orderId, curp);
    if (access.scope === "academy" && order.academy_id !== access.session.academy.id) {
      throwHttpError("registration_inscription_lookup_forbidden", "No tienes acceso a esa inscripción", 403);
    }
    assertRegistrationLineAcquisitionsOpen(
      parseRegistrationOrderLineItems(order.line_items_json),
      order.venue,
      getRegistrationPolicy(env).acquisitionsClosedVenues,
    );
    order = await refreshRegistrationOrdinaryInscriptionPrice(db, order, proofReceivedAt);
    const serializedOrder = await saveRegistrationInscriptionPaymentProof(db, order, body, { receivedAt: proofReceivedAt });

    return sendJson({ order: serializePublicRegistrationInscriptionPaymentOrder(serializedOrder) }, 201);
  } catch (error) {
    return sendRegistrationError(error);
  }
}

async function saveRegistrationInscriptionPaymentProof(db, order, body, { receivedAt = Date.now() } = {}) {
  const existingProof = await getLatestRegistrationPaymentProof(db, order.id);

  if (existingProof && order.status !== "rejected") {
    throwHttpError("payment_proof_already_uploaded", "Esta orden ya tiene un comprobante cargado.", 409);
  }

  const proof = getRegistrationPaymentProofInput(body);
  const receivedAtSql = new Date(receivedAt).toISOString().slice(0, 19).replace("T", " ");

  await db
    .prepare(
      `
        INSERT INTO registration_inscription_payment_proofs (
          id,
          order_id,
          file_name,
          content_type,
          file_size,
          data_url,
          uploaded_at,
          created_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `,
    )
    .bind(
      crypto.randomUUID(),
      order.id,
      proof.fileName,
      proof.contentType,
      proof.fileSize,
      proof.dataUrl,
      receivedAtSql,
      receivedAtSql,
    )
    .run();

  try {
    await db
      .prepare(
        `
          UPDATE registration_inscription_orders
          SET status = CASE
              WHEN status = 'paid' THEN status
              ELSE 'payment_reported'
            END,
            reviewed_by = CASE
              WHEN status = 'paid' THEN reviewed_by
              ELSE NULL
            END,
            reviewed_at = CASE
              WHEN status = 'paid' THEN reviewed_at
              ELSE NULL
            END,
            rejection_reason = CASE
              WHEN status = 'paid' THEN rejection_reason
              ELSE NULL
            END,
            rejection_message = CASE
              WHEN status = 'paid' THEN rejection_message
              ELSE NULL
            END,
            updated_at = datetime('now')
          WHERE id = ?
        `,
      )
      .bind(order.id)
      .run();
  } catch (error) {
    if (!isMissingRegistrationInscriptionOrderReviewColumns(error)) {
      throw error;
    }

    await db
      .prepare(
        `
          UPDATE registration_inscription_orders
          SET status = CASE
              WHEN status = 'paid' THEN status
              ELSE 'payment_reported'
            END,
            updated_at = datetime('now')
          WHERE id = ?
        `,
      )
      .bind(order.id)
      .run();
  }

  const updatedOrder = await getRegistrationInscriptionOrderRecordByIdAndCurp(db, order.id, order.curp);
  return serializeRegistrationInscriptionOrderWithProof(db, updatedOrder);
}

async function handleRegistrationInscriptionOrders(request, env) {
  try {
    assertMethod(request, ["GET"]);

    const db = getDb(env);
    const session = await requireRegistrationAcademy(request, db);
    const orders = await getRegistrationInscriptionOrders(db, session.academy.id, { currentOnly: true });

    return sendJson({ orders });
  } catch (error) {
    return sendRegistrationError(error);
  }
}

async function handleRegistrationReleveOrders(request, env) {
  try {
    assertMethod(request, ["POST"]);
    const db = getDb(env);
    const session = await requireRegistrationAcademy(request, db);
    const body = request.body ? await readJsonBody(request) : {};
    const event = body?.eventId === undefined ? null : requireActiveAcademyEvent(body.eventId);
    const { results: dances = [] } = await db
      .prepare("SELECT * FROM registration_dances WHERE academy_id = ? AND is_releve = 1 ORDER BY created_at DESC")
      .bind(session.academy.id)
      .all();

    const orders = [];
    const acquisitionsClosedVenues = getRegistrationPolicy(env).acquisitionsClosedVenues;
    for (const dance of dances) {
      if (event && getRegistrationDanceEventId(dance) !== event.id) continue;
      const order = await ensureRegistrationReleveOrder(db, dance, session.academy, {
        allowCreate: !acquisitionsClosedVenues.includes(getRegistrationDanceVenueKey(dance)),
      });
      if (!order) continue;
      orders.push({
        ...await serializeRegistrationInscriptionOrderWithProof(db, order),
        danceId: dance.id,
      });
    }
    return sendJson({ orders });
  } catch (error) {
    return sendRegistrationError(error);
  }
}

async function handleRegistrationReleveOrderProof(request, env) {
  try {
    assertMethod(request, ["POST"]);
    const proofReceivedAt = Date.now();
    const db = getDb(env);
    const session = await requireRegistrationAcademy(request, db);
    const body = await readJsonBody(request);
    const orderId = requireString(body.orderId, "orderId");
    const order = await db
      .prepare("SELECT * FROM registration_inscription_orders WHERE id = ? AND academy_id = ? AND curp LIKE 'RELEVE:%' LIMIT 1")
      .bind(orderId, session.academy.id)
      .first();
    if (!order) {
      throwHttpError("registration_releve_order_not_found", "Pago Relevé no encontrado para esta academia.", 404);
    }
    const danceId = order.curp.slice("RELEVE:".length);
    await assertRegistrationDanceBelongsToAcademy(db, session.academy.id, danceId);
    assertRegistrationLineAcquisitionsOpen(
      parseRegistrationOrderLineItems(order.line_items_json),
      order.venue,
      getRegistrationPolicy(env).acquisitionsClosedVenues,
    );
    const updatedOrder = await saveRegistrationInscriptionPaymentProof(db, order, body, { receivedAt: proofReceivedAt });
    return sendJson({ order: { ...updatedOrder, danceId } }, 201);
  } catch (error) {
    return sendRegistrationError(error);
  }
}

async function ensureRegistrationReleveOrder(db, dance, academy, { allowCreate = true } = {}) {
  // Relevé has no participant CURP; this stable key links one payment order to one dance.
  const curp = `RELEVE:${dance.id}`;
  const existing = await db
    .prepare("SELECT * FROM registration_inscription_orders WHERE curp = ? AND academy_id = ? LIMIT 1")
    .bind(curp, academy.id)
    .first();
  if (existing) {
    return getRegistrationInscriptionOrderRecordById(db, existing.id);
  }

  if (!allowCreate) return null;

  const amount = getRegistrationInscriptionAmount(dance);
  const lineItems = JSON.stringify([{
    id: dance.id,
    title: `Relevé · ${dance.title}`,
    category: "releve",
    genre: dance.genre,
    subgenre: dance.subgenre,
    venue: getRegistrationDanceVenueKey(dance),
    eventId: getRegistrationDanceEventId(dance),
    academyName: academy.name,
    currency: "MXN",
    amount,
  }]);

  for (let attempt = 0; attempt < 20; attempt += 1) {
    const digits = crypto.getRandomValues(new Uint32Array(1))[0] % 100000;
    const reference = `REL-${String(digits).padStart(5, "0")}`;
    try {
      await db.prepare(`
        INSERT INTO registration_inscription_orders
          (id, curp, participant_name, academy_id, academy_name, venue, event_id, reference, amount,
           buyer_phone, line_items_json)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        crypto.randomUUID(),
        curp,
        dance.title,
        academy.id,
        academy.name,
        dance.venue,
        getRegistrationDanceEventId(dance),
        reference,
        amount,
        academy.phone || null,
        lineItems,
      ).run();
      return await db.prepare("SELECT * FROM registration_inscription_orders WHERE curp = ? AND academy_id = ? LIMIT 1")
        .bind(curp, academy.id).first();
    } catch (error) {
      const concurrentOrder = await db.prepare("SELECT * FROM registration_inscription_orders WHERE curp = ? AND academy_id = ? LIMIT 1")
        .bind(curp, academy.id).first();
      if (concurrentOrder) return concurrentOrder;
      if (!String(error?.message || error).includes("UNIQUE constraint failed")) throw error;
    }
  }
  throwHttpError("registration_releve_reference_unavailable", "No se pudo generar el concepto de pago. Intenta de nuevo.", 503);
}

// Call only after authorizing the order/academy or the global admin. Relevé has
// one line per order. Unpaid orders follow today's price; a submitted proof
// reserves the price at submission while it is reviewed. Approved payments
// are immutable here, and a rejected proof does not reserve a promotional rate.
async function refreshRegistrationRelevePrices(db, { academyId, orderId } = {}) {
  const now = Date.now();
  const scope = [];
  const bindings = [now, now, now];
  if (academyId) { scope.push("o.academy_id = ?"); bindings.push(academyId); }
  if (orderId) { scope.push("o.id = ?"); bindings.push(orderId); }
  await db.prepare(`
    WITH candidates AS (
      SELECT o.id,
        COALESCE(NULLIF(o.event_id, ''), json_extract(o.line_items_json, '$[0].eventId'), '') AS event_id,
        json_extract(o.line_items_json, '$[0].currency') = 'USD' AS international,
        COALESCE(CASE WHEN o.status = 'payment_reported' THEN (
          SELECT CASE WHEN p.status != 'rejected'
            THEN MIN(COALESCE(unixepoch(p.uploaded_at) * 1000, ?), ?) END
          FROM registration_inscription_payment_proofs p WHERE p.order_id = o.id
          ORDER BY p.uploaded_at DESC, p.created_at DESC, p.rowid DESC LIMIT 1
        ) END, ?) AS price_at
      FROM registration_inscription_orders o
      WHERE o.curp LIKE 'RELEVE:%' AND o.status IN ('pending_payment', 'rejected', 'payment_reported')
        ${scope.length ? `AND ${scope.join(" AND ")}` : ""}
    ), prices AS (
      SELECT id, CASE
        WHEN price_at >= ? AND price_at < ? THEN CASE WHEN international THEN ? ELSE ? END
        WHEN event_id = 'cdmx-2027' AND price_at < ? THEN CASE WHEN international THEN ? ELSE ? END
        WHEN event_id != 'cdmx-2027' AND price_at < ? THEN CASE WHEN international THEN ? ELSE ? END
        ELSE CASE WHEN international THEN ? ELSE ? END
      END AS amount FROM candidates
    )
    UPDATE registration_inscription_orders AS o
    SET amount = prices.amount,
        line_items_json = json_set(o.line_items_json, '$[0].amount', prices.amount),
        updated_at = datetime('now')
    FROM prices WHERE o.id = prices.id
      AND (o.amount != prices.amount OR json_extract(o.line_items_json, '$[0].amount') IS NOT prices.amount)
  `).bind(...bindings,
    registrationReleveHotPresaleStartsAt, registrationReleveHotPresaleEndsAt,
    getRegistrationReleveHotPresaleAmount(true), getRegistrationReleveHotPresaleAmount(),
    registrationCdmx2027InscriptionPresaleEndsAt,
    registrationInternationalInscriptionPrices.presale.releve, registrationInscriptionPrices.presale.releve,
    registrationRelevePresaleEndsAt,
    registrationInternationalInscriptionPrices.presale.releve, registrationInscriptionPrices.presale.releve,
    registrationInternationalInscriptionPrices.normal.releve, registrationInscriptionPrices.normal.releve,
  ).run();
}

// Ordinary inscription references do not reserve a price by themselves. Open
// or rejected orders follow the price in effect when a valid proof is sent;
// reported and paid orders keep the amount already submitted for review.
async function refreshRegistrationOrdinaryInscriptionPrice(db, order, priceAt = Date.now()) {
  if (
    !order
    || String(order.curp || "").startsWith("RELEVE:")
    || !["pending_payment", "rejected"].includes(order.status)
  ) {
    return order;
  }

  const lines = parseRegistrationOrderLineItems(order.line_items_json);
  const repricedEventIds = new Set(["orizaba-2027", "cdmx-2027"]);
  if (!lines.some((line) => repricedEventIds.has(getRegistrationDanceEventId(line)))) {
    return order;
  }
  const isInternational = getRegistrationOrderCurrency(lines) === registrationInscriptionCurrencies.international;
  const currency = getRegistrationInscriptionCurrency(isInternational);
  const repricedLines = lines.map((line, index) => {
    const pricingPosition = Number(line.pricingPosition || index + 1);
    const isCourtesy = isInternational && pricingPosition <= 2;
    const discountRate = isCourtesy ? 1 : pricingPosition % 2 === 0 ? 0.5 : 0;
    const baseAmount = getRegistrationInscriptionAmount(line, { isInternational, priceAt });
    const discountAmount = Math.round(baseAmount * discountRate);

    return {
      ...line,
      baseAmount,
      currency,
      discountAmount,
      discountRate,
      isCourtesy,
      pricingPosition,
      pricingType: isCourtesy ? "international_courtesy" : isInternational ? "international" : "mexico",
      amount: baseAmount - discountAmount,
    };
  });
  const amount = repricedLines.reduce((total, line) => total + Number(line.amount || 0), 0);
  const lineItemsJson = JSON.stringify(repricedLines);

  if (Number(order.amount || 0) === amount && order.line_items_json === lineItemsJson) {
    return order;
  }

  const result = await db
    .prepare(
      `
        UPDATE registration_inscription_orders
        SET amount = ?,
            line_items_json = ?,
            updated_at = datetime('now')
        WHERE id = ?
          AND status = ?
          AND amount = ?
          AND line_items_json = ?
      `,
    )
    .bind(amount, lineItemsJson, order.id, order.status, order.amount, order.line_items_json)
    .run();

  if (Number(result.meta?.changes || 0) !== 1) {
    throwHttpError(
      "registration_inscription_order_changed",
      "La orden cambió mientras actualizábamos el importe. Vuelve a abrirla antes de enviar el comprobante.",
      409,
    );
  }

  return {
    ...order,
    amount,
    line_items_json: lineItemsJson,
  };
}

// Call only after authorizing the requested academy or a global admin. All
// orders in one read use the same instant so totals cannot straddle a cutoff.
async function refreshRegistrationOrdinaryInscriptionPrices(db, { academyId, orderId } = {}) {
  const scope = [];
  const bindings = [];
  if (academyId) {
    scope.push("academy_id = ?");
    bindings.push(academyId);
  }
  if (orderId) {
    scope.push("id = ?");
    bindings.push(orderId);
  }
  const { results = [] } = await db
    .prepare(
      `
        SELECT *
        FROM registration_inscription_orders
        WHERE curp NOT LIKE 'RELEVE:%'
          AND status IN ('pending_payment', 'rejected')
          ${scope.length ? `AND ${scope.join(" AND ")}` : ""}
      `,
    )
    .bind(...bindings)
    .all();
  const priceAt = Date.now();

  for (const order of results) {
    try {
      await refreshRegistrationOrdinaryInscriptionPrice(db, order, priceAt);
    } catch (error) {
      if (error?.code !== "registration_inscription_order_changed") {
        throw error;
      }
      // A concurrent proof or review owns the newer snapshot. The following
      // read will return that committed state instead of failing the listing.
    }
  }
}

async function handleRegistrationInscriptionOrderStatus(request, env) {
  try {
    assertMethod(request, ["POST"]);

    const db = getDb(env);
    await requireRegistrationAcademy(request, db);
    throwHttpError(
      "registration_admin_required",
      "Las academias pueden consultar sus órdenes, pero sólo administración puede aprobar o rechazar pagos",
      403,
    );
  } catch (error) {
    return sendRegistrationError(error);
  }
}

const registrationMaxPdfBytes = 8 * 1024 * 1024;
const registrationMaxPdfFormBytes = 12 * 1024 * 1024;

function rejectPdfDownload(code, message, statusCode = 400) {
  throw Object.assign(new Error(message), { code, statusCode });
}

// Called only after the registration admin session has been verified. Relay the
// generated file directly back as an HTTP attachment; never store report data.
async function createAdminPdfDownloadResponse(request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    rejectPdfDownload("pdf_download_origin", "Vuelve al panel para descargar el PDF.", 403);
  }
  if (request.headers.get("content-type")?.split(";")[0] !== "application/x-www-form-urlencoded") {
    rejectPdfDownload("pdf_download_format", "No pudimos recibir el PDF. Intenta generarlo de nuevo.");
  }
  const tooLarge = () => rejectPdfDownload("pdf_download_too_large", "El PDF es muy grande. Descarga las categorías por separado.", 413);
  if (Number(request.headers.get("content-length")) > registrationMaxPdfFormBytes) tooLarge();
  const reader = request.body?.getReader();
  if (!reader) rejectPdfDownload("pdf_download_empty", "Genera el PDF antes de descargarlo.");
  const chunks = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > registrationMaxPdfFormBytes) {
      await reader.cancel();
      tooLarge();
    }
    chunks.push(value);
  }
  const body = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  const fields = new URLSearchParams(new TextDecoder().decode(body));
  const fileName = fields.get("fileName") || "";
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,119}\.pdf$/.test(fileName)) {
    rejectPdfDownload("pdf_download_filename", "El nombre del PDF no es válido. Intenta generarlo de nuevo.");
  }
  const encoded = fields.get("pdf") || "";
  if (encoded.length > Math.ceil(registrationMaxPdfBytes / 3) * 4) tooLarge();
  let binary;
  try {
    binary = atob(encoded);
  } catch {
    rejectPdfDownload("pdf_download_invalid", "No pudimos leer el PDF. Intenta generarlo de nuevo.");
  }
  if (binary.length > registrationMaxPdfBytes) tooLarge();
  if (!binary.startsWith("%PDF-") || !binary.trimEnd().endsWith("%%EOF")) {
    rejectPdfDownload("pdf_download_invalid", "No pudimos leer el PDF. Intenta generarlo de nuevo.");
  }
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
  return new Response(bytes, {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="${fileName}"`,
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
      "content-security-policy": "sandbox; default-src 'none'",
    },
  });
}

async function handleRegistrationAdminPdfDownload(request, env) {
  try {
    assertMethod(request, ["POST"]);
    await requireRegistrationAdmin(request, env, getDb(env));
    return await createAdminPdfDownloadResponse(request);
  } catch (error) {
    const response = sendRegistrationError(error);
    response.headers.set("cache-control", "private, no-store");
    return response;
  }
}

function serializeAdminOrderSummary(type, row) {
  const order = type === "shop"
    ? serializeRegistrationShopOrder(row, { includeInternalNotes: true })
    : serializeRegistrationInscriptionOrder(row, { includeInternalNotes: true });
  const { accessToken, ...summary } = order;
  return summary;
}

async function handleRegistrationAdminPaymentOrders(request, env) {
  try {
    assertMethod(request, ["GET"]);
    const db = getDb(env);
    await requireRegistrationAdmin(request, env, db);
    await refreshRegistrationRelevePrices(db);
    await refreshRegistrationOrdinaryInscriptionPrices(db);
    await refreshSinglePassPrices(db);
    const params = new URL(request.url).searchParams;
    return sendJson(await (params.get("export") === "1"
      ? getAdminOrderExport(db, params, serializeAdminOrderSummary)
      : getAdminOrderPage(db, params, serializeAdminOrderSummary)));
  } catch (error) {
    return sendRegistrationError(error);
  }
}

async function handleRegistrationAdminPaymentOrder(request, env) {
  try {
    assertMethod(request, ["GET"]);
    const db = getDb(env);
    await requireRegistrationAdmin(request, env, db);
    const params = new URL(request.url).searchParams;
    const id = requireString(params.get("id"), "id");
    const type = requireRegistrationChoice(params.get("orderType"), "orderType", new Set(["registration", "shop"]));
    let row = type === "shop" ? await getRegistrationShopOrderRecordById(db, id) : await getRegistrationInscriptionOrderRecordById(db, id);
    if (type === "registration") {
      row = await refreshRegistrationOrdinaryInscriptionPrice(db, row);
    }
    const order = await serializeRegistrationAdminOrderDetail(db, type, row);
    return sendJson({ order });
  } catch (error) {
    return sendRegistrationError(error);
  }
}

async function handleRegistrationAdminInscriptionOrders(request, env) {
  try {
    assertMethod(request, ["GET"]);

    const db = getDb(env);
    const admin = await requireRegistrationAdmin(request, env, db);

    const orders =
      admin.scope === "global"
        ? (await Promise.all([getAllRegistrationInscriptionOrders(db), getAllRegistrationShopOrders(db)]))
            .flat()
            .sort(compareRegistrationOrdersByUpdatedAt)
        : await getRegistrationInscriptionOrders(db, admin.session.academy.id, { includeInternalNotes: true });

    return sendJson({
      orders,
      totals: getRegistrationInscriptionOrderTotals(orders),
    });
  } catch (error) {
    return sendRegistrationError(error);
  }
}

async function handleRegistrationAdminProgram(request, env) {
  try {
    assertMethod(request, ["GET"]);

    const db = getDb(env);
    await requireRegistrationAdmin(request, env, db);

    return sendJson({
      dances: await getAllRegistrationProgramDances(db),
    });
  } catch (error) {
    return sendRegistrationError(error);
  }
}

async function handleRegistrationAdminJudging(request, env) {
  let response;
  try {
    assertMethod(request, ["GET"]);
    const session = await getRegistrationStateFromRequest({ db: getDb(env), request, touchLastSeen: false });
    requireJudgingAdmin(session);
    const url = new URL(request.url);
    response = sendJson(url.pathname.endsWith("/events")
      ? await getJudgingEvents(env)
      : await getJudgingScores(env, url.searchParams.get("eventId")));
  } catch (error) {
    response = sendRegistrationError(error);
  }
  response.headers.set("cache-control", "private, no-store");
  return response;
}

async function handleRegistrationAdminReleveVotingPreview(request, env) {
  let response;
  try {
    assertMethod(request, ["GET"]);
    const session = await getRegistrationStateFromRequest({ db: getDb(env), request, touchLastSeen: false });
    requireJudgingAdmin(session);
    response = sendJson(getReleveVotingPreview());
  } catch (error) {
    response = sendRegistrationError(error);
  }
  response.headers.set("cache-control", "private, no-store");
  response.headers.set("vary", "Cookie");
  return response;
}

async function handleRegistrationAdminMediaDrive(request, env) {
  let response;
  try {
    const linkingFolder = new URL(request.url).pathname.endsWith("/folder");
    assertMethod(request, [linkingFolder ? "POST" : "GET"]);
    const db = getDb(env);
    const admin = await requireRegistrationAdmin(request, env, db, { touchLastSeen: false });
    if (linkingFolder) {
      const origin = request.headers.get("origin");
      if ((origin && origin !== new URL(request.url).origin) || request.headers.get("sec-fetch-site") === "cross-site") {
        throwHttpError("media_drive_origin_invalid", "Vuelve al panel para vincular la carpeta.", 403);
      }
    }
    const body = linkingFolder ? await readJsonBody(request) : null;
    const folderId = linkingFolder
      ? parseMediaDriveFolderId(requireString(body.folder, "folder"))
      : (await readMediaDriveSettings(db))?.folderId || "";
    const diagnostic = await getMediaDriveDiagnostic({
      getConfig: () => hasParticipantPhotoDriveConfig(env)
        ? getParticipantPhotoDriveConfig(env) : getRegistrationDriveAuthConfig(env),
      getAccessToken: (config, { signal }) => getGoogleDriveAccessToken(config, {
        authFailureCode: "media_drive_auth_failed",
        authFailureMessage: "No pudimos comprobar la conexión con Google Drive.",
        signal,
      }),
      folderId,
    });
    if (hasParticipantPhotoDriveConfig(env) && diagnostic.connection.validated
      && diagnostic.connection.account?.emailAddress?.trim().toLowerCase() !== env.PARTICIPANT_PHOTO_DRIVE_ACCOUNT_EMAIL?.trim().toLowerCase()) {
      throwHttpError("portal_storage_wrong_account", "La conexión de fotografías debe pertenecer a la cuenta Ati configurada.", 503);
    }
    if (linkingFolder) {
      const { connection } = diagnostic;
      if (connection.status !== "connected" || !connection.validated || connection.folder?.status !== "ready" || !connection.folder.validated) {
        throwHttpError("media_drive_folder_not_validated",
          connection.folder?.message || connection.message || "No se pudo verificar el acceso a esa carpeta.", 400);
      }
      await saveMediaDriveSettings(db, {
        folderId: connection.folder.id,
        folderName: connection.folder.name,
        driveId: connection.folder.driveId,
        updatedBy: admin.session.user.id,
      });
    }
    response = sendJson(diagnostic);
  } catch (error) {
    response = sendRegistrationError(error);
  }
  response.headers.set("cache-control", "private, no-store");
  response.headers.set("vary", "Cookie");
  return response;
}

async function handleRegistrationAdminParticipants(request, env) {
  try {
    assertMethod(request, ["GET"]);

    const db = getDb(env);
    await requireRegistrationAdmin(request, env, db);

    return sendJson({
      academies: await getAllRegistrationAdminAcademies(db),
      choreographers: await getAllRegistrationAdminChoreographers(db),
      participants: await getAllRegistrationAdminParticipants(db),
    });
  } catch (error) {
    return sendRegistrationError(error);
  }
}

async function handleRegistrationAdminInscriptionOrderStatus(request, env) {
  try {
    assertMethod(request, ["POST"]);

    const db = getDb(env);
    const admin = await requireRegistrationAdmin(request, env, db);
    const body = await readJsonBody(request);
    const orderId = requireString(body.id, "id");
    const status = requireRegistrationChoice(body.status, "status", registrationInscriptionOrderStatuses);
    const paidAmount = optionalInteger(body.paidAmount, "paidAmount");
    const notes = optionalString(body.notes);
    const orderType = optionalString(body.orderType || body.sourceOrderType) === "shop" ? "shop" : "registration";
    const rejectionReason = optionalRegistrationChoice(body.rejectionReason, registrationPaymentRejectionReasons);
    const rejectionMessage = optionalString(body.rejectionMessage);
    const reviewedBy = optionalString(body.reviewedBy) || "Admin";

    if (orderType === "shop") {
      await updateRegistrationShopOrderStatus(db, {
        notes,
        orderId,
        paidAmount,
        rejectionMessage,
        rejectionReason,
        reviewedBy,
        status,
      });

      const order = await getRegistrationShopOrderRecordById(db, orderId);

      if (order.status === "paid") {
        await ensureRegistrationEventTicketsForOrder(db, order, "shop");
      }

      return sendJson({ order: await serializeRegistrationAdminOrderDetail(db, "shop", order) });
    }

    await updateRegistrationInscriptionOrderStatus(db, {
      academyId: admin.scope === "academy" ? admin.session.academy.id : undefined,
      notes,
      orderId,
      paidAmount,
      rejectionMessage,
      rejectionReason,
      reviewedBy,
      status,
    });

    const order =
      admin.scope === "global"
        ? await getRegistrationInscriptionOrderRecordById(db, orderId)
        : await getRegistrationInscriptionOrderRecordForStatusUpdate(db, orderId, admin.session.academy.id);

    if (order.status === "paid") {
      await ensureRegistrationEventTicketsForOrder(db, order, "registration");
    }

    return sendJson({ order: await serializeRegistrationAdminOrderDetail(db, "registration", order) });
  } catch (error) {
    return sendRegistrationError(error);
  }
}

async function handleRegistrationAdminInscriptionOrderNotes(request, env) {
  try {
    assertMethod(request, ["POST"]);

    const db = getDb(env);
    await requireRegistrationAdmin(request, env, db);
    const body = await readJsonBody(request);

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      throwHttpError("validation_error", "Los datos de la nota no son válidos.", 400);
    }

    const orderId = requireString(body.id, "id");
    const orderType = requireRegistrationChoice(body.orderType, "orderType", new Set(["registration", "shop"]));

    if (typeof body.notes !== "string" || body.notes.length > 4000) {
      throwHttpError("validation_error", "La nota debe ser texto de hasta 4000 caracteres.", 400);
    }

    const notes = body.notes.trim() || null;
    const table = orderType === "shop" ? "registration_shop_orders" : "registration_inscription_orders";

    // Notes are independent of payment review. Keep the price audit even when
    // an administrator submits a draft loaded before the automatic adjustment.
    if (orderType === "shop") {
      let saved = false;
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const existingOrder = await getRegistrationShopOrderRecordById(db, orderId);
        const nextNotes = preserveSinglePassPricingAudit(notes, existingOrder.notes);
        const result = await db.prepare(`UPDATE ${table} SET notes = ? WHERE id = ? AND notes IS ?`)
          .bind(nextNotes, orderId, existingOrder.notes ?? null).run();
        if (Number(result.meta?.changes || 0) === 1) { saved = true; break; }
      }
      if (!saved) throwHttpError("registration_shop_order_changed", "La orden cambió mientras guardabas la nota. Actualiza e inténtalo de nuevo.", 409);
    } else {
      await db.prepare(`UPDATE ${table} SET notes = ? WHERE id = ?`).bind(notes, orderId).run();
    }

    const order = orderType === "shop"
      ? await getRegistrationShopOrderRecordById(db, orderId)
      : await getRegistrationInscriptionOrderRecordById(db, orderId);

    return sendJson({ order: await serializeRegistrationAdminOrderDetail(db, orderType, order) });
  } catch (error) {
    return sendRegistrationError(error);
  }
}

async function handleRegistrationAdminDelete(request, env) {
  try {
    assertMethod(request, ["DELETE"]);

    const db = getDb(env);
    const admin = await requireRegistrationAdmin(request, env, db);
    const body = await readJsonBody(request);
    const entityType = requireRegistrationChoice(
      body.entityType,
      "entityType",
      new Set(["academy", "choreographer", "dance", "music", "order", "participant"]),
    );
    const id = requireString(body.id, "id");

    if (entityType === "academy") {
      if (id === admin.session.academy.id) {
        throwHttpError("registration_admin_academy_delete_forbidden", "No puedes eliminar la academia de tu propia sesión admin.", 400);
      }

      await deleteRegistrationAdminAcademy(db, { academyId: id });
    } else if (entityType === "choreographer") {
      await deleteRegistrationAdminChoreographer(db, { choreographerId: id });
    } else if (entityType === "dance") {
      await deleteRegistrationAdminDance(db, { danceId: id });
    } else if (entityType === "music") {
      await deleteRegistrationAdminMusicUpload(db, { danceId: id });
    } else if (entityType === "order") {
      const orderType = optionalString(body.orderType || body.sourceOrderType) === "shop" ? "shop" : "registration";

      await deleteRegistrationAdminOrder(db, { orderId: id, orderType });
    } else if (entityType === "participant") {
      await deleteRegistrationAdminParticipant(db, { participantId: id });
    }

    return sendJson({ ok: true, entityType, id });
  } catch (error) {
    return sendRegistrationError(error);
  }
}

async function handleRegistrationAdminTicketScan(request, env) {
  try {
    assertMethod(request, ["POST"]);

    const db = getDb(env);
    const admin = await requireRegistrationAdmin(request, env, db);
    const body = await readJsonBody(request);
    const ticketCode = parseRegistrationTicketScanValue(body.qrPayload ?? body.ticketCode ?? body.code);

    const result = await scanRegistrationEventTicket(db, {
      blockId: body.blockId,
      eventId: body.eventId,
      ticketCode,
      actorId: admin.session.user.id,
      usedBy: "Administración",
    });
    return sendJson(await attachRegistrationTicketAttendance(db, result, body.eventId));
  } catch (error) {
    return sendRegistrationError(error);
  }
}

async function handleRegistrationAttendance(request, env, audience) {
  try {
    assertMethod(request, ["GET"]);
    const db = getDb(env);
    if (audience === "scanner") await requireRegistrationScannerDevice(request, db, { touchLastSeen: false });
    else await requireRegistrationAdmin(request, env, db, { touchLastSeen: false });
    const eventId = optionalString(new URL(request.url).searchParams.get("eventId")) || getScannerTicketEvent().eventId;
    return sendJson({ attendance: await getTicketAttendance(db, eventId) });
  } catch (error) {
    return sendRegistrationError(error);
  }
}

async function attachRegistrationTicketAttendance(db, result, eventId) {
  try {
    return { ...result, attendance: await getTicketAttendance(db, getTicketEvent(eventId)?.eventId ?? getScannerTicketEvent().eventId) };
  } catch {
    // A committed admission remains accepted even if refreshing the optional
    // summary fails; the scanner can refresh it separately without retrying QR.
    return { ...result, attendance: null, attendanceUnavailable: true };
  }
}

async function handleRegistrationTicketSalesSummary(request, env, audience) {
  try {
    assertMethod(request, ["GET"]);
    const db = getDb(env);
    if (audience === "scanner") await requireRegistrationScannerDevice(request, db, { touchLastSeen: false });
    else await requireRegistrationAdmin(request, env, db, { touchLastSeen: false });
    const eventId = optionalString(new URL(request.url).searchParams.get("eventId")) || getScannerTicketEvent().eventId;
    return sendJson({ sales: await getTicketSalesSummary(db, eventId) });
  } catch (error) {
    return sendRegistrationError(error);
  }
}

async function handleRegistrationAdminScannerPairingCode(request, env) {
  try {
    assertMethod(request, ["POST"]);

    const db = getDb(env);
    const admin = await requireRegistrationAdmin(request, env, db);
    const pairingToken = createSessionToken();
    const pairingCodeId = crypto.randomUUID();

    await db
      .prepare(
        `
          INSERT INTO registration_scanner_pairing_codes (
            id,
            pairing_token_hash,
            created_by_user_id,
            expires_at
          )
          VALUES (?, ?, ?, datetime('now', '+10 minutes'))
        `,
      )
      .bind(pairingCodeId, await hashToken(pairingToken), admin.session.user.id)
      .run();

    return sendJson(
      {
        pairingPayload: `LEVITATE:SCANNER-PAIR:${pairingToken}`,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
      },
      201,
    );
  } catch (error) {
    return sendRegistrationError(error);
  }
}

async function handleRegistrationScannerActivate(request, env) {
  try {
    assertMethod(request, ["POST"]);

    const body = await readJsonBody(request);
    const pairingToken = parseRegistrationScannerPairingValue(body.pairingPayload ?? body.pairingToken ?? body.code);
    const deviceName = requireString(body.deviceName, "deviceName").slice(0, 120);
    const db = getDb(env);
    let pairingTokenHash = await hashToken(pairingToken);
    const installer = registrationScannerInstaller(env);
    if (installer && installer.tokenHash === pairingTokenHash) {
      // A distributed installer can authorize multiple phones. Each activation
      // still gets its own single-use pairing record and private device session.
      const devicePairingHash = await hashToken(createSessionToken());
      const provisioned = await db.prepare(`
        INSERT INTO registration_scanner_pairing_codes (id, pairing_token_hash, created_by_user_id, expires_at)
        SELECT ?, ?, id, datetime('now', '+10 minutes') FROM registration_users
        WHERE id=? AND role='admin' AND status='active'
      `).bind(crypto.randomUUID(), devicePairingHash, installer.issuedByUserId).run();
      if (Number(provisioned.meta?.changes || 0) !== 1) {
        throwHttpError('registration_scanner_pairing_invalid', 'La activación de este instalador ya no está disponible.', 401);
      }
      pairingTokenHash = devicePairingHash;
    }
    const deviceToken = createSessionToken();
    const deviceId = crypto.randomUUID();
    const insertResult = await db
      .prepare(
        `
          INSERT INTO registration_scanner_devices (
            id,
            pairing_code_id,
            name,
            device_token_hash,
            created_by_user_id
          )
          SELECT ?, id, ?, ?, created_by_user_id
          FROM registration_scanner_pairing_codes
          WHERE pairing_token_hash = ?
            AND used_at IS NULL
            AND expires_at > datetime('now')
        `,
      )
      .bind(deviceId, deviceName, await hashToken(deviceToken), pairingTokenHash)
      .run();

    if (Number(insertResult.meta?.changes || 0) !== 1) {
      throwHttpError(
        "registration_scanner_pairing_invalid",
        "El QR de vinculación venció o ya fue utilizado.",
        401,
      );
    }

    await db
      .prepare(
        `
          UPDATE registration_scanner_pairing_codes
          SET used_at = datetime('now')
          WHERE pairing_token_hash = ?
            AND used_at IS NULL
        `,
      )
      .bind(pairingTokenHash)
      .run();

    return sendJson(
      {
        device: {
          id: deviceId,
          name: deviceName,
        },
        deviceToken,
        blocks: getAccessSessionsForEvent(getScannerTicketEvent()),
      },
      201,
    );
  } catch (error) {
    return sendRegistrationError(error);
  }
}

async function handleRegistrationScannerMe(request, env) {
  try {
    assertMethod(request, ["GET"]);

    const device = await requireRegistrationScannerDevice(request, getDb(env));
    return sendJson({ device: serializeRegistrationScannerDevice(device), blocks: getAccessSessionsForEvent(getScannerTicketEvent()) });
  } catch (error) {
    return sendRegistrationError(error);
  }
}

async function handleRegistrationScannerTicketScan(request, env) {
  try {
    assertMethod(request, ["POST"]);

    const db = getDb(env);
    const device = await requireRegistrationScannerDevice(request, db);
    const body = await readJsonBody(request);
    const ticketCode = parseRegistrationTicketScanValue(body.qrPayload ?? body.ticketCode ?? body.code);
    const result = await scanRegistrationEventTicket(db, {
      blockId: body.blockId,
      eventId: body.eventId,
      ticketCode,
      device,
      usedBy: `Scanner: ${device.name}`,
    });

    try {
      await db.prepare(`
        UPDATE registration_scanner_devices
        SET last_scan_at = datetime('now'), updated_at = datetime('now')
        WHERE id = ?
      `).bind(device.id).run();
    } catch {
      // Device telemetry must not turn an already committed admission into 500.
    }

    return sendJson(await attachRegistrationTicketAttendance(db, result, body.eventId));
  } catch (error) {
    return sendRegistrationError(error);
  }
}

async function scanRegistrationEventTicket(db, { blockId, eventId, ticketCode, usedBy, device, actorId }) {
  const ticket = await getRegistrationEventTicketByCode(db, ticketCode);
  if (!ticket) {
    return { admitted: false, reason: "not_found", valid: false, message: "El QR no corresponde a un boleto de Levitate." };
  }
  if (ticket.status === "cancelled") {
    return { admitted: false, reason: "cancelled", valid: false, message: "Este boleto fue cancelado.",
      ticket: serializeRegistrationEventTicket(ticket) };
  }

  const catalog = eventId ? getTicketEvent(eventId) : getScannerTicketEvent();
  if (!catalog || ticket.event_id !== catalog.eventId) {
    return { admitted: false, reason: "wrong_event", valid: true,
      message: "Este boleto no corresponde al evento actual del escáner. Consulta con administración.", ticket: serializeRegistrationEventTicket(ticket) };
  }

  const orderTable = ticket.source_order_type === "shop" ? "registration_shop_orders" : "registration_inscription_orders";
  const order = await db.prepare(`SELECT * FROM ${orderTable} WHERE id = ? LIMIT 1`).bind(ticket.source_order_id).first();
  // Resolve every entitlement from the immutable order positions, not from a
  // printed label or an access-session ID supplied by the scanner.
  const ticketSpec = order ? getRegistrationEventTicketSpecs(order)[Number(ticket.ticket_number) - 1] : null;
  const selectedId = optionalString(blockId);
  const accessSession = resolveAccessSession(selectedId, catalog);
  if (catalog.eventId === ticketEvent.eventId && isAmbiguousAccessSession(selectedId)) {
    return { admitted: false, reason: "ambiguous_block", valid: true,
      message: "El Bloque 4 ahora está dividido en Bloque 4A y Bloque 4B. Recarga el escáner y selecciona la parte correspondiente. No se registró ningún acceso en este intento.",
      ticket: serializeRegistrationEventTicket(ticket) };
  }

  let savedAdmission = null;
  let savedSpec = ticketSpec;
  if (ticket.status === "used") {
    savedAdmission = await db.prepare(`
      SELECT admission.pass_type, admission.scanned_block_id, admission.coverage_json, event.metadata_json
      FROM registration_ticket_admissions AS admission
      INNER JOIN registration_attendance_events AS event ON event.id = admission.event_id
      WHERE admission.event_id = ? AND admission.ticket_id = ? LIMIT 1
    `).bind(ticket.event_id, ticket.id).first();
    let savedCoverage = [];
    let savedCatalog = null;
    try { savedCoverage = JSON.parse(savedAdmission?.coverage_json || "[]"); } catch { /* Fail closed for invalid historic coverage. */ }
    try { savedCatalog = JSON.parse(savedAdmission?.metadata_json || "null"); } catch { /* Keep the current display fallback. */ }
    if (!Array.isArray(savedCoverage)) savedCoverage = [];
    if (savedAdmission) {
      savedSpec = { passType: savedAdmission.pass_type,
        block: savedCatalog?.blocks?.find((block) => block.id === savedCoverage[0]) || ticketSpec?.block };
    }
    const splitRetry = isSplitAccessSession(accessSession) && savedAdmission
      && savedAdmission.scanned_block_id !== "bloque-4" && savedCoverage.includes("bloque-4")
      && savedAdmission.pass_type === ticketSpec?.passType;
    if (!splitRetry) {
      return { admitted: false, reason: "already_used", valid: true, message: getRegistrationUsedTicketMessage(savedSpec),
        firstRedemption: false, ticket: serializeRegistrationEventTicket(ticket) };
    }
  }

  if (!order || order.status !== "paid") {
    return { admitted: false, reason: "payment_not_approved", valid: false,
      message: "El pago de este boleto no está aprobado. Consulta con administración.", ticket: serializeRegistrationEventTicket(ticket) };
  }
  if (!ticketSpec?.passType) {
    return { admitted: false, reason: "ticket_details_missing", valid: false,
      message: "No se pudo identificar el tipo de boleto. Consulta con administración.", ticket: serializeRegistrationEventTicket(ticket) };
  }
  if (ticketSpec.eventId !== ticket.event_id) {
    return { admitted: false, reason: "wrong_event", valid: true,
      message: "Este boleto no corresponde al evento actual del escáner. Consulta con administración.", ticket: serializeRegistrationEventTicket(ticket) };
  }
  if (ticketSpec.passType === "day" && !ticketSpec.day) {
    return { admitted: false, reason: "ticket_day_unknown", valid: false,
      message: "Este Day pass no tiene un día válido registrado. Consulta con administración antes de ingresar.", ticket: serializeRegistrationEventTicket(ticket) };
  }
  if (!accessSession) {
    return { admitted: false, reason: selectedId ? "invalid_block" : "block_required", valid: true,
      message: "Selecciona el bloque actual en el escáner antes de validar este boleto.", ticket: serializeRegistrationEventTicket(ticket) };
  }
  if (ticketSpec.passType === "day" && ticketSpec.day.id !== accessSession.dayId) {
    return { admitted: false, reason: "wrong_day", valid: true,
      message: `Este Day pass corresponde a ${ticketSpec.day.label}. Selecciona un bloque de ese día. El boleto sigue disponible.`,
      ticket: serializeRegistrationEventTicket(ticket) };
  }
  if (ticketSpec.passType === "block" && !ticketSpec.block) {
    return { admitted: false, reason: "ticket_block_unknown", valid: false,
      message: "Este boleto no tiene un bloque válido registrado. Consulta con administración.", ticket: serializeRegistrationEventTicket(ticket) };
  }
  const coverage = getRegistrationTicketCoverage(ticketSpec, catalog);
  if (!getAccessCoverage(coverage, catalog.eventId).includes(accessSession.id)) {
    return { admitted: false, reason: "wrong_block", valid: true,
      message: `Este boleto corresponde a ${ticketSpec.block?.label || ticketSpec.day?.label || "otro acceso"}. El escáner está en ${accessSession.label}. El boleto sigue disponible.`,
      ticket: serializeRegistrationEventTicket(ticket) };
  }

  const admission = await recordTicketAdmission(db, {
    catalog, ticket, order, orderTable, passType: ticketSpec.passType,
    dayId: ticketSpec.passType === "full" ? null : accessSession.dayId,
    accessSession, coverage, usedBy, device, actorId,
  });
  if (!admission.admitted) {
    const updatedTicket = await getRegistrationEventTicketByCode(db, ticketCode);
    const cancelled = updatedTicket?.status === "cancelled";
    const currentOrder = cancelled ? null : await db.prepare(`SELECT status, line_items_json FROM ${orderTable} WHERE id = ?`)
      .bind(ticket.source_order_id).first();
    const changed = currentOrder?.status === "paid" && currentOrder.line_items_json !== order.line_items_json;
    const paymentNotApproved = !cancelled && currentOrder?.status !== "paid";
    const alreadyUsed = updatedTicket?.status === "used" && !changed && !paymentNotApproved;
    const reason = cancelled ? "cancelled" : changed ? "ticket_changed" : paymentNotApproved ? "payment_not_approved" : alreadyUsed ? "already_used" : "payment_not_approved";
    return { admitted: false, reason, valid: alreadyUsed, firstRedemption: false,
      message: cancelled ? "Este boleto fue cancelado." : changed ? "Los datos del boleto cambiaron durante la validación. Escanea de nuevo."
        : alreadyUsed ? isSplitAccessSession(accessSession)
          ? `Este QR ya fue validado en ${accessSession.label}. No entregues otro brazalete.`
          : getRegistrationUsedTicketMessage(savedSpec || ticketSpec)
        : "El pago de este boleto no está aprobado. Consulta con administración.",
      ticket: updatedTicket ? serializeRegistrationEventTicket(updatedTicket) : null };
  }

  let message;
  if (!admission.firstRedemption) {
    message = `Acceso válido para ${accessSession.label}. Este QR ya fue canjeado: no entregues otro brazalete.`;
  } else if (ticketSpec.passType === "day" || ticketSpec.passType === "full") {
    const label = ticketSpec.passType === "day" ? "Day pass" : "Full pass";
    message = `${label} válido. Entrega un solo brazalete ${ticketSpec.passType === "day" ? "del día indicado en el boleto" : "Full pass"}.`
      + (catalog.eventId === ticketEvent.eventId && coverage.includes("bloque-4") ? " El mismo QR puede validarse una vez en Bloque 4A y una vez en Bloque 4B; no entregues otro brazalete."
        : " QR canjeado; no puede volver a utilizarse.");
  } else {
    message = `Boleto válido para ${accessSession.label}. Acceso registrado.`
      + (isSplitAccessSession(accessSession) ? " El mismo QR puede validarse una vez en la otra parte del Bloque 4." : "");
  }
  return { admitted: true, reason: "accepted", valid: true, firstRedemption: admission.firstRedemption,
    accessSessionId: accessSession.id, message,
    ticket: serializeRegistrationEventTicket({ ...ticket, status: "used", used_at: admission.usedAt,
      used_by: admission.usedBy, updated_at: admission.updatedAt }) };
}

function getRegistrationUsedTicketMessage(ticketSpec) {
  if (ticketSpec?.passType === "day") {
    return "Day pass ya utilizado. Este QR ya fue validado. Para reingresar, revisa el brazalete del día correspondiente. No entregues otro brazalete con este QR.";
  }

  if (ticketSpec?.passType === "full") {
    return "Full pass ya utilizado. Este QR ya fue validado. Para reingresar, revisa el brazalete Full pass. No entregues otro brazalete con este QR.";
  }

  if (ticketSpec?.passType === "block") {
    const blockLabel = ticketSpec.block ? ` · ${ticketSpec.block.label}` : "";
    return `Boleto por bloque${blockLabel} ya utilizado. Este QR ya registró un acceso y no puede volver a utilizarse.`;
  }

  return "Este QR ya fue utilizado. No se pudo identificar el tipo de boleto; consulta con administración.";
}

async function handleRegistrationChoreographers(request, env) {
  try {
    assertMethod(request, ["GET", "POST", "DELETE"]);

    const db = getDb(env);
    const session = await requireRegistrationAcademy(request, db);
    const academyId = session.academy.id;

    if (request.method === "GET") {
      return sendJson({ choreographers: await getRegistrationChoreographers(db, academyId) });
    }

    if (request.method === "DELETE") {
      const choreographerId = await getRegistrationDeleteRecordId(request);
      await deleteRegistrationChoreographer(db, academyId, choreographerId);
      return sendJson({
        choreographers: await getRegistrationChoreographers(db, academyId),
        dances: await getRegistrationDances(db, academyId),
      });
    }

    const body = await readJsonBody(request);
    const fullName = requireString(body.fullName, "fullName");
    const email = optionalEmail(body.email);
    const phone = requireString(body.phone, "phone");
    const shirtSize = requireRegistrationChoice(body.shirtSize, "shirtSize", registrationShirtSizes);
    const isReleveTeacher = optionalBoolean(body.isReleveTeacher);
    const choreographerId = crypto.randomUUID();

    await db
      .prepare(
        `
          INSERT INTO registration_choreographers (
            id,
            academy_id,
            full_name,
            email,
            phone,
            shirt_size,
            is_releve_teacher,
            created_by_user_id
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `,
      )
      .bind(choreographerId, academyId, fullName, email || null, phone, shirtSize, isReleveTeacher ? 1 : 0, session.user.id)
      .run();

    const choreographer = await db
      .prepare(
        `
          SELECT *
          FROM registration_choreographers
          WHERE academy_id = ? AND id = ?
          LIMIT 1
        `,
      )
      .bind(academyId, choreographerId)
      .first();

    return sendJson({ choreographer: serializeRegistrationChoreographer(choreographer) }, 201);
  } catch (error) {
    return sendRegistrationError(error);
  }
}

async function handleRegistrationDances(request, env) {
  try {
    assertMethod(request, ["GET", "POST", "DELETE"]);

    const db = getDb(env);
    const session = await requireRegistrationAcademy(request, db);
    const academyId = session.academy.id;

    if (request.method === "GET") {
      return sendJson({ dances: await getRegistrationDances(db, academyId) });
    }

    if (request.method === "DELETE") {
      const danceId = await getRegistrationDeleteRecordId(request);
      const dance = await getRegistrationDanceById(db, academyId, danceId);
      assertRegistrationAcquisitionOpen(dance.venue, getRegistrationPolicy(env).acquisitionsClosedVenues);
      await deleteRegistrationDance(db, academyId, danceId);
      return sendJson({ dances: await getRegistrationDances(db, academyId) });
    }

    const body = await readJsonBody(request);
    const title = requireString(body.title, "title");
    const genre = requireRegistrationChoice(body.genre, "genre", registrationGenres);
    const subgenre = requireRegistrationSubgenre(genre, body.subgenre);
    const subgenreDetail = normalizeRegistrationSubgenreDetail(subgenre, body.subgenreDetail);
    const category = requireRegistrationCategory(genre, body.category);
    const event = requireRegistrationEvent(body.eventId);
    const requestedVenue = requireRegistrationChoice(body.venue, "venue", registrationVenues);
    if (requestedVenue !== event.venueKey) {
      throwHttpError("registration_event_venue_mismatch", "La edición seleccionada no corresponde a la sede.", 400);
    }
    const venue = event.venue;
    const venueKey = event.venueKey;
    assertRegistrationAcquisitionOpen(venueKey, getRegistrationPolicy(env).acquisitionsClosedVenues);
    assertChoreographyCreationOpen(venueKey, getRegistrationPolicy(env).pausedVenues);
    const isReleve = optionalBoolean(body.isReleve);
    const choreographerIds = requireStringArray(body.choreographerIds, "choreographerIds");
    const participantIds = requireStringArray(body.participantIds, "participantIds");

    if (isReleve && choreographerIds.length !== 1) {
      throwHttpError("invalid_releve_choreographers", "Relevé requiere exactamente un maestro por coreografía.", 400);
    }

    if (!isReleve && choreographerIds.length === 0) {
      throwHttpError("missing_choreographers", "Selecciona al menos un coreógrafo", 400);
    }

    if (!isReleve && participantIds.length === 0) {
      throwHttpError("missing_participants", "Selecciona al menos un participante", 400);
    }

    if (isReleve && participantIds.length > 0) {
      throwHttpError("invalid_releve_participants", "Relevé se registra con un maestro, sin participantes en escena.", 400);
    }

    if (isReleve && category !== "solo") {
      throwHttpError("invalid_releve_category", "Relevé solo permite coreografías individuales; no admite dúos, tríos ni grupos.", 400);
    }

    const participantRequirement = registrationCategoryParticipantRequirements[category] || null;

    if (!isReleve && participantRequirement && participantIds.length !== participantRequirement) {
      throwHttpError(
        "invalid_participant_count",
        `Esta categoría requiere exactamente ${participantRequirement} ${participantRequirement === 1 ? "participante" : "participantes"}.`,
        400,
      );
    }

    await assertRegistrationIdsBelongToAcademy(
      db,
      "registration_choreographers",
      academyId,
      choreographerIds,
      "Coreógrafo no encontrado",
    );
    const participantRows = await assertRegistrationIdsBelongToAcademy(
      db,
      "registration_participants",
      academyId,
      participantIds,
      "Participante no encontrado",
    );
    const participantsAtEvent = participantRows.map((participant) =>
      classifyRegistrationParticipantForEvent(participant, event.id));
    const division = getRegistrationMusicDriveDivision({
      category,
      isReleve,
      participants: participantsAtEvent,
    });
    const level = requireRegistrationLevel(genre, body.level, division);

    assertChoreographyCreationOpen(venueKey, getRegistrationPolicy(env).pausedVenues);
    const writeGuard = getChoreographyCreationWriteGuard(env, [venueKey]);
    const danceId = crypto.randomUUID();
    const statements = [
      db
        .prepare(
          `
            INSERT INTO registration_dances (
              id,
              academy_id,
              title,
              genre,
              subgenre,
              subgenre_detail,
              is_releve,
              category,
              level,
              venue,
              event_id,
              created_by_user_id
            )
            SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE ${writeGuard.sql}
          `,
        )
        .bind(
          danceId,
          academyId,
          title,
          genre,
          subgenre,
          subgenreDetail,
          isReleve ? 1 : 0,
          category,
          level,
          venue,
          event.id,
          session.user.id,
          ...writeGuard.values,
        ),
      ...choreographerIds.map((choreographerId) =>
        db
          .prepare(
            `
              INSERT INTO registration_dance_choreographers (
                dance_id,
                choreographer_id
              )
              SELECT ?, ? WHERE EXISTS (SELECT 1 FROM registration_dances WHERE id = ?)
            `,
          )
          .bind(danceId, choreographerId, danceId),
      ),
      ...participantIds.map((participantId) =>
        db
          .prepare(
            `
              INSERT INTO registration_dance_participants (
                dance_id,
                participant_id
              )
              SELECT ?, ? WHERE EXISTS (SELECT 1 FROM registration_dances WHERE id = ?)
            `,
          )
          .bind(danceId, participantId, danceId),
      ),
    ];

    const results = await db.batch(statements);
    if (Number(results[0]?.meta?.changes || 0) !== 1) {
      throwHttpError("registration_paused", registrationPolicyDefaults.message, 403);
    }

    await syncRegistrationShopOrdersForDanceParticipants(db, participantIds);

    return sendJson({ dance: await getRegistrationDanceById(db, academyId, danceId) }, 201);
  } catch (error) {
    return sendRegistrationError(error);
  }
}

async function handleRegistrationMusic(request, env) {
  try {
    assertMethod(request, ["POST", "DELETE"]);

    const db = getDb(env);
    const session = await requireRegistrationAcademy(request, db);
    const academyId = session.academy.id;
    const body = await readJsonBody(request);
    const danceId = requireString(body.danceId, "danceId");
    const dance = await getRegistrationDanceById(db, academyId, danceId);
    assertRegistrationAcquisitionOpen(dance.venue, getRegistrationPolicy(env).acquisitionsClosedVenues);

    if (request.method === "DELETE") {
      await deleteRegistrationAdminMusicUpload(db, { academyId, danceId });
      return sendJson({
        dance: await getRegistrationDanceById(db, academyId, danceId),
        musicUpload: null,
      });
    }

    const musicUpload = getRegistrationMusicUploadInput(body);

    await assertRegistrationDanceBelongsToAcademy(db, academyId, danceId);

    assertRegistrationMusicDurationAllowed(dance, musicUpload.durationSeconds);
    const storedMusicUpload = await storeRegistrationMusicUpload({ dance, env, musicUpload, session });

    await db
      .prepare(
        `
          INSERT INTO registration_music_uploads (
            id,
            academy_id,
            dance_id,
            file_name,
            content_type,
            file_size,
            duration_seconds,
            data_url,
            storage_provider,
            drive_file_id,
            drive_web_view_link,
            drive_web_content_link,
            uploaded_by_user_id
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(dance_id) DO UPDATE SET
            file_name = excluded.file_name,
            content_type = excluded.content_type,
            file_size = excluded.file_size,
            duration_seconds = excluded.duration_seconds,
            data_url = excluded.data_url,
            storage_provider = excluded.storage_provider,
            drive_file_id = excluded.drive_file_id,
            drive_web_view_link = excluded.drive_web_view_link,
            drive_web_content_link = excluded.drive_web_content_link,
            uploaded_by_user_id = excluded.uploaded_by_user_id,
            uploaded_at = datetime('now'),
            updated_at = datetime('now')
        `,
      )
      .bind(
        crypto.randomUUID(),
        academyId,
        danceId,
        musicUpload.fileName,
        musicUpload.contentType,
        musicUpload.fileSize,
        musicUpload.durationSeconds,
        storedMusicUpload.dataUrl,
        storedMusicUpload.storageProvider,
        storedMusicUpload.driveFileId,
        storedMusicUpload.driveWebViewLink,
        storedMusicUpload.driveWebContentLink,
        session.user.id,
      )
      .run();

    return sendJson({
      dance: await getRegistrationDanceById(db, academyId, danceId),
      musicUpload: await getRegistrationMusicUploadByDanceId(db, academyId, danceId),
    });
  } catch (error) {
    return sendRegistrationError(error);
  }
}

function getDb(env) {
  if (!env.DB) {
    throwHttpError("missing_d1_binding", "Missing D1 binding DB", 500);
  }

  return env.DB;
}

async function sendRegistrationConfirmationEmail({ env, request, session, verificationUrl }) {
  const subject = "Confirma tu correo | Levitate MX";
  const html = buildRegistrationConfirmationHtml({
    name: session.user.name,
    academy: session.academy.name,
    verificationUrl,
  });
  const text = [
    `Hola ${session.user.name},`,
    "",
    "Recibimos el registro de tu academia en el panel Levitate MX.",
    `Academia: ${session.academy.name}`,
    "",
    "Para activar el acceso, confirma tu correo con este enlace:",
    verificationUrl,
    "",
    "El enlace expira en 48 horas. Si no solicitaste este registro, ignora este mensaje.",
    "",
    "Levitate MX",
  ].join("\n");

  return sendRegistrationGmailEmail({
    env,
    html,
    kind: "registration_confirmation",
    subject,
    text,
    to: session.user.email,
  });
}

async function sendRegistrationPasswordResetEmail({ env, request, user, resetUrl }) {
  const subject = "Cambia tu contraseña | Levitate MX";
  const html = buildRegistrationPasswordResetHtml({
    name: user.name,
    resetUrl,
  });
  const text = [
    `Hola ${user.name},`,
    "",
    "Recibimos una solicitud para cambiar la contraseña de tu acceso Levitate MX.",
    "Puedes hacerlo con este enlace:",
    resetUrl,
    "",
    "El enlace expira en 60 minutos. Si no solicitaste este cambio, ignora este mensaje.",
    "",
    "Levitate MX",
  ].join("\n");

  return sendRegistrationGmailEmail({
    env,
    html,
    kind: "registration_password_reset",
    subject,
    text,
    to: user.email,
  });
}

async function sendRegistrationGmailEmail({ env, html, kind, subject, text, to }) {
  const config = getRegistrationGmailConfig(env);

  if (!config) {
    return { sent: false, reason: "email_not_configured", provider: "gmail" };
  }

  try {
    const accessToken =
      config.authType === "oauth_refresh_token"
        ? await getGoogleOAuthAccessToken({
            authFailureCode: "registration_gmail_auth_failed",
            authFailureMessage: "No pudimos autenticar Gmail.",
            config,
          })
        : await getGoogleAccessToken({
            authFailureCode: "registration_gmail_auth_failed",
            authFailureMessage: "No pudimos autenticar Gmail.",
            config,
            scope: registrationGmailSendScope,
            subject: config.senderEmail,
          });
    const gmailUser = config.authType === "oauth_refresh_token" ? "me" : encodeURIComponent(config.senderEmail);
    const response = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/${gmailUser}/messages/send`,
      {
        method: "POST",
        headers: {
          authorization: `Bearer ${accessToken}`,
          "content-type": "application/json",
          "user-agent": "levitate-registration-worker/1.0",
        },
        body: JSON.stringify({
          raw: buildGmailRawMessage({
            fromEmail: config.senderEmail,
            fromName: config.senderName,
            html,
            replyTo: env.REGISTRATION_EMAIL_REPLY_TO,
            subject,
            text,
            to,
          }),
        }),
      },
    );

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      console.warn("Registration Gmail email failed", {
        kind,
        status: response.status,
        detail,
      });
      return { sent: false, reason: "provider_error", provider: "gmail" };
    }

    const payload = await response.json().catch(() => ({}));
    return { sent: true, id: payload.id || null, provider: "gmail" };
  } catch (error) {
    if (error?.statusCode) {
      throw error;
    }

    console.warn("Registration Gmail email failed", {
      kind,
      message: error?.message || String(error),
    });
    return { sent: false, reason: "network_error", provider: "gmail" };
  }
}

function getRegistrationGmailConfig(env) {
  const hasAnyOauthConfig = Boolean(
    optionalString(env.GMAIL_OAUTH_CLIENT_ID) ||
      optionalString(env.GMAIL_OAUTH_CLIENT_SECRET) ||
      optionalString(env.GMAIL_OAUTH_REFRESH_TOKEN) ||
      optionalString(env.GMAIL_SENDER_EMAIL),
  );
  const oauthClientId = optionalString(env.GMAIL_OAUTH_CLIENT_ID);
  const oauthClientSecret = optionalString(env.GMAIL_OAUTH_CLIENT_SECRET);
  const oauthRefreshToken = optionalString(env.GMAIL_OAUTH_REFRESH_TOKEN);
  const oauthSenderEmail = optionalEmail(env.GMAIL_SENDER_EMAIL);
  const oauthSenderName = optionalString(env.GMAIL_SENDER_NAME) || "Levitate MX";

  if (hasAnyOauthConfig) {
    if (!oauthClientId || !oauthClientSecret || !oauthRefreshToken || !oauthSenderEmail) {
      throwHttpError(
        "registration_gmail_not_configured",
        "Faltan variables de Gmail OAuth para enviar correos.",
        500,
      );
    }

    return {
      authType: "oauth_refresh_token",
      clientId: oauthClientId,
      clientSecret: oauthClientSecret,
      refreshToken: oauthRefreshToken,
      senderEmail: oauthSenderEmail,
      senderName: oauthSenderName,
    };
  }

  const hasAnyWorkspaceConfig = Boolean(
    optionalString(env.GOOGLE_WORKSPACE_CLIENT_EMAIL) ||
      optionalString(env.GOOGLE_WORKSPACE_PRIVATE_KEY) ||
      optionalString(env.GOOGLE_WORKSPACE_SENDER_EMAIL),
  );
  const clientEmail = optionalString(env.GOOGLE_WORKSPACE_CLIENT_EMAIL || env.GOOGLE_DRIVE_CLIENT_EMAIL);
  const privateKey = optionalString(env.GOOGLE_WORKSPACE_PRIVATE_KEY || env.GOOGLE_DRIVE_PRIVATE_KEY);
  const senderEmail = optionalEmail(env.GOOGLE_WORKSPACE_SENDER_EMAIL);
  const senderName = optionalString(env.GOOGLE_WORKSPACE_SENDER_NAME) || "Levitate MX";

  if (!hasAnyWorkspaceConfig) {
    return null;
  }

  if (!clientEmail || !privateKey || !senderEmail) {
    throwHttpError(
      "registration_gmail_not_configured",
      "Faltan variables de Google Workspace para enviar correos.",
      500,
    );
  }

  return {
    authType: "service_account_delegation",
    clientEmail,
    privateKey,
    senderEmail,
    senderName,
  };
}

function buildGmailRawMessage({ fromEmail, fromName, html, replyTo, subject, text, to }) {
  const boundary = `levitate_${crypto.randomUUID().replace(/-/g, "")}`;
  const headers = [
    `From: ${formatEmailAddress(fromName, fromEmail)}`,
    `To: ${formatEmailAddress("", to)}`,
    `Subject: ${encodeMimeHeader(subject)}`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
  ];
  const cleanReplyTo = optionalEmail(replyTo);

  if (cleanReplyTo) {
    headers.push(`Reply-To: ${formatEmailAddress("", cleanReplyTo)}`);
  }

  const message = [
    ...headers,
    "",
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    chunkBase64(base64EncodeUtf8(text)),
    `--${boundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    chunkBase64(base64EncodeUtf8(html)),
    `--${boundary}--`,
    "",
  ].join("\r\n");

  return base64UrlEncodeBytes(new TextEncoder().encode(message));
}

function formatEmailAddress(name, email) {
  const cleanEmail = sanitizeEmailHeaderValue(email);
  const cleanName = sanitizeEmailHeaderValue(name);

  if (!cleanName) {
    return cleanEmail;
  }

  return `${encodeMimeHeader(cleanName)} <${cleanEmail}>`;
}

function encodeMimeHeader(value) {
  return `=?UTF-8?B?${base64EncodeUtf8(sanitizeEmailHeaderValue(value))}?=`;
}

function sanitizeEmailHeaderValue(value) {
  return String(value || "").replace(/[\r\n]+/g, " ").trim();
}

function base64EncodeUtf8(value) {
  return base64EncodeBytes(new TextEncoder().encode(String(value || "")));
}

function base64EncodeBytes(bytes) {
  let binary = "";
  const chunkSize = 0x8000;

  for (let index = 0; index < bytes.length; index += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunkSize));
  }

  return btoa(binary);
}

function chunkBase64(value) {
  return value.match(/.{1,76}/g)?.join("\r\n") || "";
}

function buildRegistrationConfirmationHtml({ name, academy, verificationUrl }) {
  const safeName = escapeHtml(name);
  const safeAcademy = escapeHtml(academy);
  const safeVerificationUrl = escapeHtml(verificationUrl);

  return `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Registro confirmado | Levitate MX</title>
  </head>
  <body style="margin:0;background:#050505;color:#111015;font-family:Arial,sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#050505;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;background:#fffaf4;border-radius:8px;overflow:hidden;">
            <tr>
              <td style="background:#111015;padding:28px 30px;color:#fffaf4;">
                <p style="margin:0 0 10px;color:#e74697;font-size:12px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;">Levitate MX</p>
                <h1 style="margin:0;font-size:34px;line-height:1.05;font-weight:700;">Confirma tu correo</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:30px;color:#111015;">
                <p style="margin:0 0 16px;font-size:17px;line-height:1.5;">Hola ${safeName},</p>
                <p style="margin:0 0 18px;font-size:16px;line-height:1.55;">Recibimos el registro de tu academia. Para activar el acceso al panel, confirma que este correo es correcto.</p>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 24px;border:1px solid rgba(17,16,21,.12);border-radius:8px;">
                  <tr>
                    <td style="padding:14px 16px;font-size:14px;color:rgba(17,16,21,.64);">Academia</td>
                    <td style="padding:14px 16px;font-size:14px;font-weight:700;text-align:right;">${safeAcademy}</td>
                  </tr>
                </table>
                <p style="margin:0 0 26px;font-size:16px;line-height:1.55;">Este enlace expira en 48 horas. Si no solicitaste este registro, puedes ignorar este mensaje.</p>
                <p style="margin:0;">
                  <a href="${safeVerificationUrl}" style="display:inline-block;background:#e74697;color:#ffffff;padding:14px 18px;border-radius:7px;font-size:13px;font-weight:700;letter-spacing:.1em;text-decoration:none;text-transform:uppercase;">Confirmar correo</a>
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function buildRegistrationPasswordResetHtml({ name, resetUrl }) {
  const safeName = escapeHtml(name);
  const safeResetUrl = escapeHtml(resetUrl);

  return `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Cambia tu contraseña | Levitate MX</title>
  </head>
  <body style="margin:0;background:#050505;color:#111015;font-family:Arial,sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#050505;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;background:#fffaf4;border-radius:8px;overflow:hidden;">
            <tr>
              <td style="background:#111015;padding:28px 30px;color:#fffaf4;">
                <p style="margin:0 0 10px;color:#e74697;font-size:12px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;">Levitate MX</p>
                <h1 style="margin:0;font-size:34px;line-height:1.05;font-weight:700;">Cambia tu contraseña</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:30px;color:#111015;">
                <p style="margin:0 0 16px;font-size:17px;line-height:1.5;">Hola ${safeName},</p>
                <p style="margin:0 0 26px;font-size:16px;line-height:1.55;">Recibimos una solicitud para cambiar la contraseña de tu acceso Levitate MX. El enlace expira en 60 minutos.</p>
                <p style="margin:0 0 20px;">
                  <a href="${safeResetUrl}" style="display:inline-block;background:#e74697;color:#ffffff;padding:14px 18px;border-radius:7px;font-size:13px;font-weight:700;letter-spacing:.1em;text-decoration:none;text-transform:uppercase;">Cambiar contraseña</a>
                </p>
                <p style="margin:0;font-size:13px;line-height:1.55;color:rgba(17,16,21,.58);">Si no solicitaste este cambio, ignora este mensaje.</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function getPublicSiteUrl(request, env) {
  if (env.PUBLIC_SITE_URL) {
    return env.PUBLIC_SITE_URL.replace(/\/$/, "");
  }

  const url = new URL(request.url);
  return `${url.protocol}//${url.host}`;
}

function getRegistrationVenueLabel(venue) {
  const labels = {
    cdmx: "CDMX - 29 /31 mayo 2026",
    "cdmx-2027": "CDMX · Nuevo Teatro Silvia Pinal - 16, 17 y 18 de abril 2027",
    puebla: "Puebla - 7 junio 2026",
    edomex: "Otoño 2026 - Estado de México",
    veracruz: "Orizaba - 6 y 7 de marzo de 2027",
  };

  return labels[venue] || venue;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

async function createRegistrationSession(db, userId, request) {
  const sessionToken = createSessionToken();
  const sessionTokenHash = await hashToken(sessionToken);
  const userAgent = request.headers.get("user-agent");

  await db
    .prepare(
      `
        INSERT INTO registration_sessions (
          id,
          user_id,
          session_token_hash,
          user_agent,
          expires_at
        )
        VALUES (?, ?, ?, ?, datetime('now', '+30 days'))
      `,
    )
    .bind(crypto.randomUUID(), userId, sessionTokenHash, userAgent)
    .run();

  return sessionToken;
}

async function createRegistrationEmailVerification(db, userId, request, env) {
  await db
    .prepare(
      `
        UPDATE registration_email_verification_tokens
        SET used_at = datetime('now')
        WHERE user_id = ?
          AND used_at IS NULL
      `,
    )
    .bind(userId)
    .run();

  const token = createSessionToken();
  const tokenHash = await hashToken(token);

  await db
    .prepare(
      `
        INSERT INTO registration_email_verification_tokens (
          id,
          user_id,
          verification_token_hash,
          expires_at
        )
        VALUES (?, ?, ?, datetime('now', ?))
      `,
    )
    .bind(crypto.randomUUID(), userId, tokenHash, `+${registrationEmailVerificationMaxAgeMinutes} minutes`)
    .run();

  const url = buildRegistrationEmailVerificationUrl(request, env, token);

  return {
    url,
    debugUrl: isLocalRequest(request) ? url : "",
  };
}

async function createRegistrationPasswordReset(db, userId, request, env) {
  await db
    .prepare(
      `
        UPDATE registration_password_reset_tokens
        SET used_at = datetime('now')
        WHERE user_id = ?
          AND used_at IS NULL
      `,
    )
    .bind(userId)
    .run();

  const token = createSessionToken();
  const tokenHash = await hashToken(token);

  await db
    .prepare(
      `
        INSERT INTO registration_password_reset_tokens (
          id,
          user_id,
          reset_token_hash,
          expires_at
        )
        VALUES (?, ?, ?, datetime('now', ?))
      `,
    )
    .bind(crypto.randomUUID(), userId, tokenHash, `+${registrationPasswordResetMaxAgeMinutes} minutes`)
    .run();

  const url = buildRegistrationAuthActionUrl(request, env, "resetToken", token);

  return {
    url,
    debugUrl: isLocalRequest(request) ? url : "",
  };
}

function buildRegistrationAuthActionUrl(request, env, tokenParamName, token) {
  const actionUrl = new URL("/registro/academias", getRegistrationActionBaseUrl(request, env));
  actionUrl.searchParams.set(tokenParamName, token);

  if (isLocalRequest(request)) {
    actionUrl.searchParams.set("preview", "site");
  }

  return actionUrl.toString();
}

function buildRegistrationEmailVerificationUrl(request, env, token) {
  const actionUrl = new URL("/api/registration/auth/verify-email", getRegistrationActionBaseUrl(request, env));
  actionUrl.searchParams.set("token", token);
  return actionUrl.toString();
}

function buildRegistrationAuthLandingUrl(request, env, params = {}) {
  const landingUrl = new URL("/registro/academias", getRegistrationActionBaseUrl(request, env));

  if (isLocalRequest(request)) {
    landingUrl.searchParams.set("preview", "site");
  }

  for (const [key, value] of Object.entries(params)) {
    landingUrl.searchParams.set(key, value);
  }

  return landingUrl.toString();
}

function getRegistrationActionBaseUrl(request, env) {
  if (isLocalRequest(request)) {
    const url = new URL(request.url);
    return `${url.protocol}//${url.host}`;
  }

  return getPublicSiteUrl(request, env);
}

async function createRegistrationStudentSession(db, userId, request) {
  const sessionToken = createSessionToken();
  const sessionTokenHash = await hashToken(sessionToken);
  const userAgent = request.headers.get("user-agent");

  await db
    .prepare(
      `
        INSERT INTO registration_student_sessions (
          id,
          user_id,
          session_token_hash,
          user_agent,
          expires_at
        )
        VALUES (?, ?, ?, ?, datetime('now', '+30 days'))
      `,
    )
    .bind(crypto.randomUUID(), userId, sessionTokenHash, userAgent)
    .run();

  return sessionToken;
}

async function ensureRegistrationStudentProfile(db, curp) {
  await db
    .prepare(
      `
        INSERT OR IGNORE INTO registration_student_users (
          id,
          username,
          curp,
          password_hash
        )
        VALUES (?, ?, ?, ?)
      `,
    )
    .bind(crypto.randomUUID(), normalizeUsername(curp), curp, "curp_only_access")
    .run();

  const user = await db
    .prepare(
      `
        SELECT id, curp
        FROM registration_student_users
        WHERE curp = ?
          AND status = 'active'
        LIMIT 1
      `,
    )
    .bind(curp)
    .first();

  if (!user) {
    throwHttpError("registration_student_user_not_found", "No se pudo abrir el portal para esa CURP", 404);
  }

  return user;
}

async function getRegistrationStateFromRequest({ db, request, touchLastSeen = true }) {
  const sessionToken = readCookie(request, registrationSessionCookieName);

  if (!sessionToken) {
    throwHttpError("registration_session_missing", "Inicia sesión para continuar", 401);
  }

  const sessionTokenHash = await hashToken(sessionToken);
  const row = await db
    .prepare(
      `
        SELECT
          registration_users.id AS user_id,
          registration_users.name AS user_name,
          registration_users.username,
          registration_users.email AS user_email,
          CASE WHEN registration_users.is_judge = 1 THEN 'judge'
               WHEN registration_users.is_judging_admin = 1 THEN 'judging_admin'
               WHEN registration_users.is_judging_viewer = 1 THEN 'judging_viewer'
               ELSE registration_users.role END AS user_role,
          registration_users.email_confirmed_at,
          registration_academies.id AS academy_id,
          registration_academies.name AS academy_name,
          registration_academies.contact_name,
          registration_academies.email AS academy_email,
          registration_academies.phone,
          registration_academies.origin_type AS academy_origin_type,
          registration_academies.origin_state AS academy_origin_state,
          registration_academies.origin_country AS academy_origin_country
        FROM registration_sessions
        INNER JOIN registration_users ON registration_users.id = registration_sessions.user_id
        INNER JOIN registration_academies ON registration_academies.id = registration_users.academy_id
        WHERE registration_sessions.session_token_hash = ?
          AND registration_sessions.expires_at > datetime('now')
          AND registration_users.status = 'active'
          AND registration_users.email_confirmed_at IS NOT NULL
        LIMIT 1
      `,
    )
    .bind(sessionTokenHash)
    .first();

  if (!row) {
    throwHttpError("registration_session_invalid", "Tu sesión expiró o no existe", 401);
  }

  const session = serializeRegistrationSession(row);
  enforceJudgingReportRequest(request, session);

  if (touchLastSeen) await db
    .prepare(
      `
        UPDATE registration_sessions
        SET last_seen_at = datetime('now')
        WHERE session_token_hash = ?
      `,
    )
    .bind(sessionTokenHash)
    .run();

  return session;
}

async function requireRegistrationAcademy(request, db) {
  const session = await getRegistrationStateFromRequest({ db, request });

  if (session.user.role !== "academy") {
    throwHttpError(
      "registration_academy_forbidden",
      "Las cuentas administradoras deben usar el panel de administración",
      403,
    );
  }

  return session;
}

async function getRegistrationStudentStateFromRequest({ db, request }) {
  const sessionToken = readCookie(request, registrationStudentSessionCookieName);

  if (!sessionToken) {
    throwHttpError("registration_student_session_missing", "Inicia sesión para continuar", 401);
  }

  const sessionTokenHash = await hashToken(sessionToken);
  const user = await db
    .prepare(
      `
        SELECT
          registration_student_users.id,
          registration_student_users.curp
        FROM registration_student_sessions
        INNER JOIN registration_student_users
          ON registration_student_users.id = registration_student_sessions.user_id
        WHERE registration_student_sessions.session_token_hash = ?
          AND registration_student_sessions.expires_at > datetime('now')
          AND registration_student_users.status = 'active'
        LIMIT 1
      `,
    )
    .bind(sessionTokenHash)
    .first();

  if (!user) {
    throwHttpError("registration_student_session_invalid", "Tu sesión expiró o no existe", 401);
  }

  await db
    .prepare(
      `
        UPDATE registration_student_sessions
        SET last_seen_at = datetime('now')
        WHERE session_token_hash = ?
      `,
    )
    .bind(sessionTokenHash)
    .run();

  return getRegistrationStudentState(db, user);
}

async function getOptionalRegistrationStateFromRequest({ db, request }) {
  try {
    return await getRegistrationStateFromRequest({ db, request });
  } catch (error) {
    if (error?.statusCode === 401) {
      return null;
    }

    throw error;
  }
}

async function getOptionalRegistrationStudentStateFromRequest({ db, request }) {
  try {
    return await getRegistrationStudentStateFromRequest({ db, request });
  } catch (error) {
    if (error?.statusCode === 401) {
      return null;
    }

    throw error;
  }
}

async function requireRegistrationInscriptionLookupAccess({ db, request, curp }) {
  let hasValidSession = false;
  const academySession = await getOptionalRegistrationStateFromRequest({ db, request });

  if (academySession) {
    hasValidSession = true;

    if (["academy", "admin"].includes(academySession.user.role) && await isRegistrationCurpInAcademy(db, curp, academySession.academy.id)) {
      return { scope: "academy", session: academySession };
    }
  }

  const studentSession = await getOptionalRegistrationStudentStateFromRequest({ db, request });

  if (studentSession) {
    hasValidSession = true;

    if (normalizeCurp(studentSession.user.curp) === curp) {
      return { scope: "student", session: studentSession };
    }
  }

  if (hasValidSession) {
    throwHttpError("registration_inscription_lookup_forbidden", "No tienes acceso a esa inscripción", 403);
  }

  throwHttpError("registration_inscription_lookup_unauthorized", "Inicia sesión para consultar una inscripción", 401);
}

async function isRegistrationCurpInAcademy(db, curp, academyId) {
  const participant = await db
    .prepare(
      `
        SELECT id
        FROM registration_participants
        WHERE curp = ?
          AND academy_id = ?
        LIMIT 1
      `,
    )
    .bind(curp, academyId)
    .first();

  return Boolean(participant);
}

async function requireRegistrationCurpExists(db, curp) {
  const participant = await db
    .prepare(
      `
        SELECT id
        FROM registration_participants
        WHERE curp = ?
        LIMIT 1
      `,
    )
    .bind(curp)
    .first();

  if (!participant) {
    throwHttpError("registration_student_user_not_found", "No se encontró una inscripción asociada a esa CURP", 404);
  }
}

async function getRegistrationStateByUserId(db, userId) {
  const row = await db
    .prepare(
      `
        SELECT
          registration_users.id AS user_id,
          registration_users.name AS user_name,
          registration_users.username,
          registration_users.email AS user_email,
          CASE WHEN registration_users.is_judge = 1 THEN 'judge'
               WHEN registration_users.is_judging_admin = 1 THEN 'judging_admin'
               WHEN registration_users.is_judging_viewer = 1 THEN 'judging_viewer'
               ELSE registration_users.role END AS user_role,
          registration_users.email_confirmed_at,
          registration_academies.id AS academy_id,
          registration_academies.name AS academy_name,
          registration_academies.contact_name,
          registration_academies.email AS academy_email,
          registration_academies.phone,
          registration_academies.origin_type AS academy_origin_type,
          registration_academies.origin_state AS academy_origin_state,
          registration_academies.origin_country AS academy_origin_country
        FROM registration_users
        INNER JOIN registration_academies ON registration_academies.id = registration_users.academy_id
        WHERE registration_users.id = ?
        LIMIT 1
      `,
    )
    .bind(userId)
    .first();

  if (!row) {
    throwHttpError("registration_user_not_found", "Usuario no encontrado", 404);
  }

  return serializeRegistrationSession(row);
}

async function getRegistrationStudentStateByUserId(db, userId) {
  const user = await db
    .prepare(
      `
        SELECT id, curp
        FROM registration_student_users
        WHERE id = ?
          AND status = 'active'
        LIMIT 1
      `,
    )
    .bind(userId)
    .first();

  if (!user) {
    throwHttpError("registration_student_user_not_found", "Portal de alumno no encontrado", 404);
  }

  return getRegistrationStudentState(db, user);
}

async function getRegistrationStudentState(db, user) {
  const curp = normalizeCurp(user.curp);
  const { results: registrationRows = [] } = await db
    .prepare(
      `
        SELECT
          registration_participants.id,
          registration_participants.academy_id,
          registration_participants.full_name,
          registration_participants.curp,
          registration_participants.division,
          registration_participants.shirt_size,
          registration_academies.name AS academy_name
        FROM registration_participants
        INNER JOIN registration_academies
          ON registration_academies.id = registration_participants.academy_id
        WHERE registration_participants.curp = ?
        ORDER BY registration_participants.created_at DESC
      `,
    )
    .bind(curp)
    .all();
  const { results: danceRows = [] } = await db
    .prepare(
      `
        SELECT DISTINCT
          registration_dances.id,
          registration_dances.title,
          registration_dances.category,
          registration_dances.level,
          registration_dances.venue,
          registration_dances.event_id,
          registration_academies.name AS academy_name,
          registration_dances.created_at
        FROM registration_dance_participants
        INNER JOIN registration_participants
          ON registration_participants.id = registration_dance_participants.participant_id
        INNER JOIN registration_dances
          ON registration_dances.id = registration_dance_participants.dance_id
        INNER JOIN registration_academies
          ON registration_academies.id = registration_dances.academy_id
        WHERE registration_participants.curp = ?
        ORDER BY registration_dances.created_at DESC
      `,
    )
    .bind(curp)
    .all();
  const { results: resourceRows = [] } = await db
    .prepare(
      `
        SELECT id, resource_type, title, url, status
        FROM registration_student_resources
        WHERE curp = ?
          AND status <> 'hidden'
        ORDER BY created_at DESC
      `,
    )
    .bind(curp)
    .all();

  return {
    user: {
      id: user.id,
      curp,
    },
    registrations: registrationRows.map(serializeRegistrationStudentRecord),
    dances: danceRows.map(serializeRegistrationStudentDance),
    // Judging sheets are delivered through the authenticated Mi Levitate block
    // release, never through an ungated legacy document URL.
    resources: resourceRows.filter(resource => resource.resource_type !== "judge_sheet").map(serializeRegistrationStudentResource),
  };
}

function inscriptionOrderMatchesEvent(order, event) {
  if (getRegistrationDanceEventId(order) !== event.id) return false;
  return parseRegistrationOrderLineItems(order.line_items_json).every((line) =>
    (!line.eventId || line.eventId === event.id) && (!line.venue || line.venue === event.venueKey));
}

async function getRegistrationInscriptionLookup(
  db,
  curp,
  { academyId = null, event = null, orderId = "", acquisitionsClosedVenues = [] } = {},
) {
  const eventClosed = Boolean(event && (
    acquisitionsClosedVenues.includes(event.venueKey) || !isRegistrationEventCurrentOrFuture(event.id)
  ));
  const academyFilter = academyId ? "AND registration_participants.academy_id = ?" : "";
  const lookupBindings = academyId ? [curp, academyId] : [curp];
  const { results: registrationRows = [] } = await db
    .prepare(
      `
        SELECT
          registration_participants.id,
          registration_participants.academy_id,
          registration_participants.full_name,
          registration_participants.curp,
          registration_participants.division,
          registration_participants.shirt_size,
          registration_participants.is_international,
          registration_academies.name AS academy_name,
          registration_academies.origin_type AS academy_origin_type,
          registration_participants.created_at
        FROM registration_participants
        INNER JOIN registration_academies
          ON registration_academies.id = registration_participants.academy_id
        WHERE registration_participants.curp = ?
          ${academyFilter}
        ORDER BY registration_participants.created_at DESC
      `,
    )
    .bind(...lookupBindings)
    .all();

  if (registrationRows.length === 0) {
    throwHttpError("registration_inscription_not_found", "No encontramos una inscripción asociada a esa CURP", 404);
  }

  const isInternational = registrationRows.some(
    (registration) => registration.academy_origin_type === "international" || Boolean(Number(registration.is_international || 0)),
  );
  const { results: danceRows = [] } = await db
    .prepare(
      `
        SELECT DISTINCT
          registration_dances.id,
          registration_dances.title,
          registration_dances.genre,
          registration_dances.subgenre,
          registration_dances.subgenre_detail,
          registration_dances.is_releve,
          registration_dances.category,
          registration_dances.level,
          (
            SELECT COUNT(*)
            FROM registration_dance_participants AS all_dance_participants
            WHERE all_dance_participants.dance_id = registration_dances.id
          ) AS participant_count,
          registration_participants.is_international AS selected_participant_is_international,
          registration_participants.is_releve_teacher AS selected_participant_is_releve_teacher,
          (
            SELECT COUNT(1)
            FROM registration_dance_choreographers
            INNER JOIN registration_choreographers
              ON registration_choreographers.id = registration_dance_choreographers.choreographer_id
            WHERE registration_dance_choreographers.dance_id = registration_dances.id
              AND registration_choreographers.is_releve_teacher = 1
          ) AS has_releve_teacher_choreographer,
          registration_dances.venue,
          registration_dances.event_id,
          registration_academies.name AS academy_name,
          registration_academies.origin_type AS academy_origin_type,
          registration_dances.created_at
        FROM registration_dance_participants
        INNER JOIN registration_participants
          ON registration_participants.id = registration_dance_participants.participant_id
        INNER JOIN registration_dances
          ON registration_dances.id = registration_dance_participants.dance_id
        INNER JOIN registration_academies
          ON registration_academies.id = registration_dances.academy_id
        WHERE registration_participants.curp = ?
          ${academyFilter}
        ORDER BY registration_dances.created_at DESC
      `,
    )
    .bind(...lookupBindings)
    .all();
  const dancesWithParticipants = await attachRegistrationDanceParticipants(db, danceRows);
  // Keep pricing positions and courtesy places identical to the unfiltered checkout.
  const pricedLines = buildRegistrationInscriptionLines(dancesWithParticipants, { isInternational });
  const allLines = event ? pricedLines.filter((line) => line.eventId === event.id) : pricedLines;
  if (orderId) {
    let selectedOrder = await getRegistrationInscriptionOrderRecordByIdAndCurp(db, orderId, curp);
    if ((academyId && selectedOrder.academy_id !== academyId)
      || (event && !inscriptionOrderMatchesEvent(selectedOrder, event))) {
      throwHttpError("registration_inscription_lookup_forbidden", "No tienes acceso a esa inscripción", 403);
    }
    let selectedLines = parseRegistrationOrderLineItems(selectedOrder.line_items_json);
    const acquisitionClosed = eventClosed || getRegistrationLineVenues(selectedLines, getRegistrationDanceVenueKey(selectedOrder))
      .some((venue) => acquisitionsClosedVenues.includes(venue));
    if (!acquisitionClosed) {
      selectedOrder = await refreshRegistrationOrdinaryInscriptionPrice(db, selectedOrder);
      selectedLines = parseRegistrationOrderLineItems(selectedOrder.line_items_json);
    }
    const currency = getRegistrationOrderCurrency(selectedLines);
    const selectedEventId = getRegistrationDanceEventId(selectedOrder);
    const selectedVenueKey = getRegistrationDanceVenueKey(selectedOrder);
    return {
      curp,
      academyId: selectedOrder.academy_id,
      participantName: selectedOrder.participant_name,
      academyName: selectedOrder.academy_name,
      venue: selectedVenueKey,
      eventId: selectedEventId,
      reference: selectedOrder.reference,
      paymentReference: buildRegistrationInscriptionPaymentReference(curp, {
        academyId: selectedOrder.academy_id,
        isInternational: currency === "USD",
        orderReference: selectedOrder.reference,
        venue: selectedVenueKey,
      }),
      currency,
      pricingMode: currency === "USD" ? "international" : "mexico",
      registrations: registrationRows.filter((row) => row.academy_id === selectedOrder.academy_id)
        .map(serializeRegistrationStudentRecord),
      lines: selectedLines,
      mediaLines: allLines,
      subtotal: Number(selectedOrder.amount || 0),
      orderSnapshotOnly: true,
      acquisitionClosed,
      order: await serializeRegistrationInscriptionOrderWithProof(db, selectedOrder),
    };
  }
  const primaryRegistration = registrationRows[0];
  const participantOrders = await getRegistrationInscriptionOrdersByParticipant(db, curp, primaryRegistration.academy_id);
  const orders = event ? participantOrders.filter((order) => inscriptionOrderMatchesEvent(order, event)) : participantOrders;
  const orderHasClosedAcquisition = (candidate) => eventClosed || getRegistrationLineVenues(
    parseRegistrationOrderLineItems(candidate.line_items_json),
    getRegistrationDanceVenueKey(candidate),
  ).some((venue) => acquisitionsClosedVenues.includes(venue));
  const orderBelongsToActiveEvent = (candidate) => isRegistrationEventCurrentOrFuture(
    getRegistrationDanceEventId(candidate),
  );
  const openOrder = orders.find((candidate) => (
    candidate.status !== "paid"
    && orderBelongsToActiveEvent(candidate)
    && !orderHasClosedAcquisition(candidate)
  )) || null;
  const closedOpenOrder = orders.find((candidate) => candidate.status !== "paid" && orderHasClosedAcquisition(candidate)) || null;
  const paidOrder = orders.find((candidate) => (
    candidate.status === "paid"
    && (orderBelongsToActiveEvent(candidate) || orderHasClosedAcquisition(candidate))
  )) || null;
  const paidLineIds = getRegistrationInscriptionOrderLineIds(orders.filter((order) => order.status === "paid"));
  const allUnpaidLines = allLines.filter((line) => !paidLineIds.has(line.id));
  const activeUnpaidLines = allUnpaidLines.filter((line) => (
    isRegistrationEventCurrentOrFuture(line.eventId)
    && !acquisitionsClosedVenues.includes(line.venue)
  ));
  const selectedActiveEventId = getRegistrationDanceEventId(openOrder) || [...new Set(activeUnpaidLines.map((line) => line.eventId))]
    .sort((left, right) => (
      Date.parse(registrationEvents[left]?.date || "9999-12-31")
      - Date.parse(registrationEvents[right]?.date || "9999-12-31")
    ))[0] || "";
  const unpaidLines = activeUnpaidLines.filter((line) => line.eventId === selectedActiveEventId);
  const closedUnpaidLines = allUnpaidLines.filter((line) => acquisitionsClosedVenues.includes(line.venue));
  const primaryVenue = event?.venueKey ||
    (openOrder && getRegistrationDanceVenueKey(openOrder)) || unpaidLines[0]?.venue
    || (closedOpenOrder && getRegistrationDanceVenueKey(closedOpenOrder))
    || (paidOrder && getRegistrationDanceVenueKey(paidOrder))
    || allLines[0]?.venue || getRegistrationDanceVenueKey(danceRows[0]) || defaultRegistrationEventVenue;
  const primaryEventId = event?.id || selectedActiveEventId
    || getRegistrationDanceEventId(closedOpenOrder)
    || getRegistrationDanceEventId(paidOrder)
    || closedUnpaidLines[0]?.eventId
    || allLines[0]?.eventId
    || getRegistrationDanceEventId(danceRows[0]);
  const baseReference = buildRegistrationInscriptionReference(curp, primaryVenue, {
    academyId: primaryRegistration.academy_id,
    isInternational,
  });
  let lines = unpaidLines;
  let order = openOrder;
  let reference = openOrder?.reference || getNextRegistrationInscriptionReference(baseReference, participantOrders);
  let acquisitionClosed = eventClosed;

  if (openOrder?.status === "payment_reported") {
    lines = parseRegistrationOrderLineItems(openOrder.line_items_json);
  } else if (!openOrder && unpaidLines.length === 0 && closedOpenOrder) {
    order = closedOpenOrder;
    reference = closedOpenOrder.reference;
    lines = parseRegistrationOrderLineItems(closedOpenOrder.line_items_json);
    acquisitionClosed = true;
  } else if (!openOrder && unpaidLines.length === 0 && paidOrder) {
    order = paidOrder;
    reference = paidOrder.reference;
    lines = parseRegistrationOrderLineItems(paidOrder.line_items_json);
    acquisitionClosed = orderHasClosedAcquisition(paidOrder);
  } else if (!openOrder && unpaidLines.length === 0 && closedUnpaidLines.length > 0) {
    acquisitionClosed = true;
  }

  // References are unique across academies. Two academies may own a registration
  // for the same participant, so skip occupied suffixes without fetching other order details.
  if (event && !order && !acquisitionClosed && lines.length > 0) {
    const { results: occupied } = await db.prepare(`
      SELECT reference FROM registration_inscription_orders
      WHERE (reference = ? OR reference LIKE ?) AND (academy_id IS NOT ? OR curp <> ?)
    `).bind(baseReference, `${baseReference}-%`, primaryRegistration.academy_id, curp).all();
    if (occupied.some((row) => row.reference.toUpperCase() === reference.toUpperCase())) {
      reference = getNextRegistrationInscriptionReference(baseReference, [...participantOrders, ...occupied]);
    }
  }

  const subtotal = order?.status === "payment_reported" || order?.status === "paid"
    ? Number(order.amount || 0)
    : lines.reduce((total, line) => total + Number(line.amount || 0), 0);
  const serializedOrder = order ? await serializeRegistrationInscriptionOrderWithProof(db, order) : null;

  return {
    curp,
    academyId: primaryRegistration.academy_id,
    participantName: primaryRegistration.full_name,
    academyName: primaryRegistration.academy_name,
    venue: primaryVenue,
    eventId: primaryEventId,
    reference,
    paymentReference: buildRegistrationInscriptionPaymentReference(curp, {
      academyId: primaryRegistration.academy_id,
      isInternational,
      orderReference: reference,
      venue: primaryVenue,
    }),
    currency: getRegistrationInscriptionCurrency(isInternational),
    pricingMode: isInternational ? "international" : "mexico",
    registrations: registrationRows.map(serializeRegistrationStudentRecord),
    lines,
    // Media purchases use every owned dance, independently of payment order coverage.
    mediaLines: allLines,
    subtotal,
    acquisitionClosed,
    order: serializedOrder,
  };
}

async function createOrUpdateRegistrationInscriptionOrder(
  db,
  curp,
  buyerPhoneContact = null,
  { academyId = null, event = null, skipEmpty = false, acquisitionsClosedVenues = [] } = {},
) {
  const lookup = await getRegistrationInscriptionLookup(db, curp, { academyId, event, acquisitionsClosedVenues });

  if (lookup.acquisitionClosed) {
    const closedVenue = getRegistrationLineVenues(lookup.lines, lookup.venue)
      .find((venue) => acquisitionsClosedVenues.includes(venue)) || acquisitionsClosedVenues[0];
    assertRegistrationAcquisitionOpen(closedVenue, acquisitionsClosedVenues);
  }

  if (skipEmpty && lookup.lines.length === 0) {
    return {
      ...lookup,
      order: null,
    };
  }

  if (lookup.lines.length === 0 && !lookup.order) {
    return { ...lookup, order: null };
  }

  const existingOrder = await getRegistrationInscriptionOrderByReference(db, lookup.reference);
  const lookupEvent = getRegistrationEventDefinition(lookup.eventId, lookup.venue);
  if (existingOrder && (existingOrder.academy_id !== lookup.academyId || existingOrder.curp !== lookup.curp
    || getRegistrationDanceEventId(existingOrder) !== lookupEvent.id
    || (event && !inscriptionOrderMatchesEvent(existingOrder, event)))) {
    throwHttpError("registration_inscription_order_changed", "La referencia no corresponde a esta inscripción.", 409);
  }
  const lineItemsJson = JSON.stringify(lookup.lines);
  const buyerPhoneCountryCode = buyerPhoneContact?.countryCode || null;
  const buyerPhoneNumber = buyerPhoneContact?.number || null;
  const buyerPhone = buyerPhoneContact?.phone || null;
  const isCourtesyOrder = lookup.subtotal === 0;

  if (existingOrder?.status === "paid") {
    return lookup;
  }

  if (existingOrder?.status === "payment_reported") {
    await db
      .prepare(
        `
          UPDATE registration_inscription_orders
          SET
            buyer_phone_country_code = COALESCE(?, buyer_phone_country_code),
            buyer_phone_number = COALESCE(?, buyer_phone_number),
            buyer_phone = COALESCE(?, buyer_phone),
            updated_at = datetime('now')
          WHERE reference = ?
        `,
      )
      .bind(buyerPhoneCountryCode, buyerPhoneNumber, buyerPhone, lookup.reference)
      .run();

    const reportedOrder = await getRegistrationInscriptionOrderByReference(db, lookup.reference);

    return {
      ...lookup,
      order: reportedOrder ? await serializeRegistrationInscriptionOrderWithProof(db, reportedOrder) : lookup.order,
    };
  }

  if (existingOrder) {
    await db
      .prepare(
        `
          UPDATE registration_inscription_orders
          SET
            curp = ?,
            participant_name = ?,
            academy_id = ?,
            academy_name = ?,
            venue = ?,
            event_id = ?,
            amount = ?,
            line_items_json = ?,
            status = CASE
              WHEN ? THEN 'paid'
              ELSE status
            END,
            paid_amount = CASE
              WHEN ? THEN 0
              ELSE paid_amount
            END,
            paid_at = CASE
              WHEN ? THEN COALESCE(paid_at, datetime('now'))
              ELSE paid_at
            END,
            buyer_phone_country_code = COALESCE(?, buyer_phone_country_code),
            buyer_phone_number = COALESCE(?, buyer_phone_number),
            buyer_phone = COALESCE(?, buyer_phone),
            updated_at = datetime('now')
          WHERE reference = ?
        `,
      )
      .bind(
        lookup.curp,
        lookup.participantName,
        lookup.academyId || null,
        lookup.academyName,
        lookupEvent.venue,
        lookupEvent.id,
        lookup.subtotal,
        lineItemsJson,
        isCourtesyOrder ? 1 : 0,
        isCourtesyOrder ? 1 : 0,
        isCourtesyOrder ? 1 : 0,
        buyerPhoneCountryCode,
        buyerPhoneNumber,
        buyerPhone,
        lookup.reference,
      )
      .run();
  } else {
    await db
      .prepare(
        `
          INSERT INTO registration_inscription_orders (
            id,
            curp,
            participant_name,
            academy_id,
            academy_name,
            venue,
            event_id,
            reference,
            amount,
            status,
            paid_at,
            payment_method,
            buyer_phone_country_code,
            buyer_phone_number,
            buyer_phone,
            line_items_json
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CASE WHEN ? THEN datetime('now') ELSE NULL END, 'bank_transfer', ?, ?, ?, ?)
        `,
      )
      .bind(
        crypto.randomUUID(),
        lookup.curp,
        lookup.participantName,
        lookup.academyId || null,
        lookup.academyName,
        lookupEvent.venue,
        lookupEvent.id,
        lookup.reference,
        lookup.subtotal,
        isCourtesyOrder ? "paid" : "pending_payment",
        isCourtesyOrder ? 1 : 0,
        buyerPhoneCountryCode,
        buyerPhoneNumber,
        buyerPhone,
        lineItemsJson,
      )
      .run();
  }

  const order = await getRegistrationInscriptionOrderByReference(db, lookup.reference);
  const serializedOrder = order ? await serializeRegistrationInscriptionOrderWithProof(db, order) : null;

  return {
    ...lookup,
    order: serializedOrder,
  };
}

async function createRegistrationShopOrder(db, {
  buyerContact, buyerPhoneContact, curp, discountCode, items, ticketCatalog, previousOrderId, previousAccessToken,
}) {
  const normalizedCart = normalizeRegistrationShopCart(items, discountCode, ticketCatalog);
  const ticketSalesEndsAt = ticketCatalog ? Date.parse(ticketCatalog.salesEndsAt) : 0;
  const ticketSalesEndsAtUnixSeconds = Math.floor(ticketSalesEndsAt / 1000);
  const isCurrentTicketPurchase = Boolean(ticketCatalog && ticketCatalog.eventId !== ticketEvent.eventId);
  const hasMediaLineItems = normalizedCart.lineItems.some((lineItem) => lineItem.itemType === "media");
  const hasTicketLineItems = normalizedCart.lineItems.some((lineItem) => lineItem.itemType === "ticket");
  const participant = isCurrentTicketPurchase && !hasMediaLineItems
    ? null
    : await getRegistrationShopParticipantByCurp(db, curp, { required: hasMediaLineItems });
  const participantSnapshot = getRegistrationShopParticipantSnapshot(participant, buyerContact);

  normalizedCart.lineItems = await validateRegistrationShopMediaLineItems(db, curp, normalizedCart.lineItems);
  const lineEventIds = [...new Set(normalizedCart.lineItems.map((line) => optionalString(line.eventId)).filter(Boolean))];
  if (lineEventIds.length > 1) {
    throwHttpError(
      "shop_multiple_events",
      "Realiza una compra separada para cada edición de Levitate.",
      400,
    );
  }
  const shopEvent = getRegistrationEventDefinition(
    lineEventIds[0] || participantSnapshot.eventId,
    participantSnapshot.venueKey,
  );
  Object.assign(normalizedCart, getRegistrationShopCartTotals(normalizedCart.lineItems, discountCode));
  let reusableCandidate = null;
  if (isCurrentTicketPurchase) {
    if (previousOrderId || previousAccessToken) {
      if (!previousOrderId || !previousAccessToken) {
        throwHttpError("registration_shop_order_not_found", "No pudimos abrir esa orden de tienda", 404);
      }
      reusableCandidate = await getRegistrationShopOrderRecordByIdAndAccessToken(db, previousOrderId, previousAccessToken, { refreshPrices: false });
      if (reusableCandidate.event_id !== shopEvent.id || reusableCandidate.curp !== curp) {
        throwHttpError("shop_order_mismatch", "La orden no corresponde a este evento y comprador.", 400);
      }
    }
  } else {
    reusableCandidate = await getReusableRegistrationShopOrderWithoutProof(db, curp, shopEvent.id);
  }
  const reusableOrder = reusableCandidate && !(
    hasMediaLineItems
    && parseRegistrationOrderLineItems(reusableCandidate.line_items_json).some(isRegistrationShopTicketPaymentLineItem)
  ) ? reusableCandidate : null;

  if (reusableOrder) {
    const result = await db
      .prepare(
        `
          UPDATE registration_shop_orders
          SET participant_name = ?,
            academy_id = ?,
            academy_name = ?,
            venue = ?,
            event_id = ?,
            amount = ?,
            status = 'pending_payment',
            buyer_name = ?,
            buyer_email = ?,
            buyer_phone_country_code = ?,
            buyer_phone_number = ?,
            buyer_phone = ?,
            discount_code = ?,
            discount_amount = ?,
            line_items_json = ?,
            paid_at = NULL,
            reviewed_by = NULL,
            reviewed_at = NULL,
            rejection_reason = NULL,
            rejection_message = NULL,
            access_token = ?,
            updated_at = datetime('now')
          WHERE id = ? AND status = ? AND status IN ('pending_payment', 'rejected')
            AND amount = ? AND line_items_json = ? AND access_token IS ?
            AND (? = 0 OR unixepoch('now') < ?)
            AND NOT EXISTS (SELECT 1 FROM registration_shop_payment_proofs WHERE order_id = registration_shop_orders.id)
            AND NOT EXISTS (SELECT 1 FROM registration_event_tickets
              WHERE source_order_type = 'shop' AND source_order_id = registration_shop_orders.id)
        `,
      )
      .bind(
        participantSnapshot.participantName,
        participantSnapshot.academyId,
        participantSnapshot.academyName,
        shopEvent.venue,
        shopEvent.id,
        normalizedCart.amount,
        buyerContact.name,
        buyerContact.email,
        buyerPhoneContact.countryCode,
        buyerPhoneContact.number,
        buyerPhoneContact.phone,
        normalizedCart.discountCode || null,
        normalizedCart.discountAmount,
        JSON.stringify(normalizedCart.lineItems),
        crypto.randomUUID(),
        reusableOrder.id,
        reusableOrder.status,
        reusableOrder.amount,
        reusableOrder.line_items_json,
        reusableOrder.access_token ?? null,
        hasTicketLineItems ? 1 : 0,
        ticketSalesEndsAtUnixSeconds,
      )
      .run();
    if (Number(result.meta?.changes || 0) !== 1) {
      if (hasTicketLineItems && Date.now() >= ticketSalesEndsAt) {
        throwTicketSalesClosed();
      }
      throwHttpError("registration_shop_order_changed", "La orden cambió mientras actualizabas el carrito. Actualiza e inténtalo de nuevo.", 409);
    }

    return getRegistrationShopOrderRecordById(db, reusableOrder.id);
  }

  const reference = await createRegistrationShopReference(db, curp, normalizedCart.lineItems);
  const orderId = crypto.randomUUID();

  const result = await db
    .prepare(
      `
        INSERT INTO registration_shop_orders (
          id,
          curp,
          participant_name,
          academy_id,
          academy_name,
          venue,
          event_id,
          reference,
          access_token,
          amount,
          payment_method,
          buyer_name,
          buyer_email,
          buyer_phone_country_code,
          buyer_phone_number,
          buyer_phone,
          discount_code,
          discount_amount,
          line_items_json
        )
        SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'bank_transfer', ?, ?, ?, ?, ?, ?, ?, ?
        WHERE (? = 0 OR unixepoch('now') < ?)
      `,
    )
    .bind(
      orderId,
      curp,
      participantSnapshot.participantName,
      participantSnapshot.academyId,
      participantSnapshot.academyName,
      shopEvent.venue,
      shopEvent.id,
      reference,
      crypto.randomUUID(),
      normalizedCart.amount,
      buyerContact.name,
      buyerContact.email,
      buyerPhoneContact.countryCode,
      buyerPhoneContact.number,
      buyerPhoneContact.phone,
      normalizedCart.discountCode || null,
      normalizedCart.discountAmount,
      JSON.stringify(normalizedCart.lineItems),
      hasTicketLineItems ? 1 : 0,
      ticketSalesEndsAtUnixSeconds,
    )
    .run();

  if (Number(result.meta?.changes || 0) !== 1) {
    if (hasTicketLineItems && Date.now() >= ticketSalesEndsAt) {
      throwTicketSalesClosed();
    }
    throwHttpError("registration_shop_order_changed", "La orden cambió mientras generabas el checkout. Actualiza e inténtalo de nuevo.", 409);
  }

  return getRegistrationShopOrderRecordById(db, orderId);
}

async function getRegistrationShopParticipantByCurp(db, curp, { required = true } = {}) {
  const participant = await db
    .prepare(
      `
        SELECT
          registration_participants.*,
          registration_academies.name AS academy_name,
          COALESCE(
            (
              SELECT registration_dances.venue
              FROM registration_dance_participants
              INNER JOIN registration_dances
                ON registration_dances.id = registration_dance_participants.dance_id
              WHERE registration_dance_participants.participant_id = registration_participants.id
              ORDER BY registration_dances.created_at DESC
              LIMIT 1
            ),
            '${defaultRegistrationEventVenue}'
          ) AS venue
          ,(
              SELECT registration_dances.event_id
              FROM registration_dance_participants
              INNER JOIN registration_dances
                ON registration_dances.id = registration_dance_participants.dance_id
              WHERE registration_dance_participants.participant_id = registration_participants.id
              ORDER BY registration_dances.created_at DESC
              LIMIT 1
            ) AS event_id
        FROM registration_participants
        INNER JOIN registration_academies
          ON registration_academies.id = registration_participants.academy_id
        WHERE registration_participants.curp = ?
        ORDER BY registration_participants.created_at DESC
        LIMIT 1
      `,
    )
    .bind(curp)
    .first();

  if (!participant) {
    if (!required) {
      return null;
    }

    throwHttpError("registration_participant_not_found", "No encontramos un registro para esa CURP.", 404);
  }

  return participant;
}

function getRegistrationShopParticipantSnapshot(participant, buyerContact) {
  const eventId = getRegistrationDanceEventId(participant);
  return {
    academyId: participant?.academy_id || null,
    academyName: participant?.academy_name || "Registro pendiente",
    participantName: participant?.full_name || buyerContact.name,
    venue: participant?.venue || defaultRegistrationEventVenue,
    venueKey: getRegistrationDanceVenueKey(participant),
    eventId,
  };
}

async function syncRegistrationShopOrdersForDanceParticipants(db, participantIds) {
  if (!Array.isArray(participantIds) || participantIds.length === 0) {
    return;
  }

  const curps = new Set();

  for (const participantId of participantIds) {
    const participant = await db
      .prepare(
        `
          SELECT curp
          FROM registration_participants
          WHERE id = ?
          LIMIT 1
        `,
      )
      .bind(participantId)
      .first();

    if (participant?.curp) {
      curps.add(participant.curp);
    }
  }

  for (const curp of curps) {
    await syncRegistrationShopOrdersForParticipantCurp(db, curp, { includeLinked: true });
  }
}

async function syncRegistrationShopOrdersForParticipantCurp(db, curp, { includeLinked = false } = {}) {
  const participant = await getRegistrationShopParticipantByCurp(db, curp, { required: false });

  if (!participant) {
    return;
  }

  const academyClause = includeLinked
    ? "AND (academy_id IS NULL OR academy_id = ?)"
    : "AND academy_id IS NULL";
  const bindings = includeLinked ? [curp, participant.academy_id] : [curp];
  const { results = [] } = await db
    .prepare(
      `
        SELECT *
        FROM registration_shop_orders
        WHERE curp = ?
          ${academyClause}
      `,
    )
    .bind(...bindings)
    .all();

  for (const order of results) {
    const lineItems = parseRegistrationOrderLineItems(order.line_items_json);
    const hasMediaLineItems = lineItems.some(isRegistrationShopMediaPaymentLineItem);

    if (order.academy_id && hasMediaLineItems) {
      continue;
    }

    await db
      .prepare(
        `
          UPDATE registration_shop_orders
          SET participant_name = ?,
            academy_id = ?,
            academy_name = ?,
            updated_at = datetime('now')
          WHERE id = ?
        `,
      )
      .bind(
        participant.full_name,
        participant.academy_id || null,
        participant.academy_name,
        order.id,
      )
      .run();
  }
}

function normalizeRegistrationShopCart(rawItems, discountCode, ticketCatalog) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throwHttpError("shop_cart_empty", "Agrega al menos un producto para generar la orden.", 400);
  }

  const groupedItems = new Map();

  for (const rawItem of rawItems) {
    const productId = optionalString(rawItem?.productId ?? rawItem?.id);
    const product = registrationShopProducts.get(productId);

    if (!product) {
      throwHttpError("shop_product_not_found", "Uno de los productos de la tienda ya no está disponible.", 400);
    }

    const quantity = optionalInteger(rawItem?.quantity ?? rawItem?.qty ?? rawItem?.count ?? 1, "quantity") ?? 1;

    if (quantity < 1 || quantity > 100) {
      throwHttpError("shop_quantity_invalid", "La cantidad de un producto no es válida.", 400);
    }

    const passType = getRegistrationTicketPassType(product.id);
    const requestedEvent = optionalString(rawItem?.eventId);
    if (passType && requestedEvent && requestedEvent !== ticketCatalog.eventId) {
      throwHttpError("shop_multiple_events", "Realiza una compra separada para cada edición de Levitate.", 400);
    }
    const optionId = passType === "full" ? "" : optionalString(rawItem?.optionId);
    let optionLabel = passType ? "" : optionalString(rawItem?.optionLabel);

    if (passType === "block") {
      if (!optionId) {
        throwHttpError("shop_ticket_block_required", "Selecciona el bloque de tu boleto.", 400);
      }

      const block = ticketCatalog.blocks.find((item) => item.id === optionId);

      if (!block) {
        throwHttpError("shop_ticket_block_invalid", "El bloque seleccionado no es válido.", 400);
      }

      optionLabel = block.label;
    }
    if (passType === "day") {
      if (!optionId) throwHttpError("shop_ticket_day_required", "Selecciona el día de tu Day pass.", 400);
      const day = ticketCatalog.days.find((item) => item.id === optionId);
      if (!day) throwHttpError("shop_ticket_day_invalid", "El día seleccionado no es válido.", 400);
      optionLabel = day.label;
    }
    const danceId = passType ? "" : optionalString(rawItem?.danceId);
    const danceTitle = passType ? "" : optionalString(rawItem?.danceTitle);
    const groupKey = [product.id, optionId, danceId].filter(Boolean).join(":");
    const existingItem = groupedItems.get(groupKey) || {
      danceId,
      danceTitle,
      groupKey,
      optionId,
      optionLabel,
      product,
      quantity: 0,
    };

    existingItem.quantity += quantity;
    if (existingItem.quantity > 100) {
      throwHttpError("shop_quantity_invalid", "La cantidad de un producto no es válida.", 400);
    }
    groupedItems.set(groupKey, existingItem);
  }

  const lineItems = Array.from(groupedItems.values()).map((groupedItem) => {
    const { danceId, danceTitle, groupKey, optionId, optionLabel, product, quantity } = groupedItem;
    const unitPrice = getRegistrationTicketPassType(product.id) === "block"
      ? getSinglePassPrice(Date.now(), ticketCatalog.eventId)
      : product.price;
    const amount = unitPrice * quantity;
    const title = [product.name, optionLabel || danceTitle].filter(Boolean).join(" · ");

    return {
      id: groupKey,
      danceId: danceId || undefined,
      danceTitle: danceTitle || undefined,
      optionId: optionId || undefined,
      eventId: product.itemType === "ticket" ? ticketCatalog.eventId : undefined,
      optionLabel: optionLabel || undefined,
      productId: product.id,
      productName: product.name,
      title,
      category: product.category,
      productCategory: product.category,
      itemType: product.itemType,
      visual: product.visual,
      quantity,
      unitPrice,
      amount,
    };
  });
  const totals = getRegistrationShopCartTotals(lineItems, discountCode);

  return {
    ...totals,
    lineItems,
  };
}

function getRegistrationShopCartTotals(lineItems, discountCode) {
  const subtotal = lineItems.reduce((total, lineItem) => total + lineItem.amount, 0);
  const mediaSubtotal = lineItems.reduce(
    (total, lineItem) => (lineItem.productCategory === "Fotografía y video" ? total + lineItem.amount : total),
    0,
  );
  const normalizedDiscountCode = optionalString(discountCode).toUpperCase();
  const appliedDiscountCode =
    normalizedDiscountCode === registrationShopDiscountCode && mediaSubtotal > 0 ? registrationShopDiscountCode : "";
  const discountAmount = appliedDiscountCode ? Math.round(mediaSubtotal * registrationShopDiscountRate) : 0;

  return {
    amount: Math.max(0, subtotal - discountAmount),
    discountAmount,
    discountCode: appliedDiscountCode,
    subtotal,
  };
}

async function validateRegistrationShopMediaLineItems(db, curp, lineItems) {
  const mediaLineItems = lineItems.filter((lineItem) => lineItem.itemType === "media");

  if (mediaLineItems.length === 0) {
    return lineItems;
  }

  const lookup = await getRegistrationInscriptionLookup(db, curp);
  const mediaLines = lookup.mediaLines || lookup.lines;
  const dancesById = new Map();

  mediaLines.forEach((line, index) => {
    dancesById.set(line.id, line);
    dancesById.set(`concepto-${index + 1}`, line);
  });

  return lineItems.map((lineItem) => {
    if (lineItem.itemType !== "media") {
      return lineItem;
    }

    const product = registrationShopProducts.get(lineItem.productId);
    const expectedDanceType = product?.mediaDanceType || "";
    const danceId = optionalString(lineItem.danceId);
    const danceTitle = optionalString(lineItem.danceTitle);

    if (!danceId) {
      throwHttpError("shop_media_dance_required", "Selecciona una coreografía compatible para cada paquete de foto y video.", 400);
    }

    const dance = getRegistrationShopMediaDanceForLine(mediaLines, dancesById, danceId, danceTitle, expectedDanceType);

    if (!dance) {
      throwHttpError("shop_media_dance_not_found", "La coreografía seleccionada no está vinculada a esa CURP.", 400);
    }

    const actualDanceType = normalizeRegistrationMediaDanceType(dance.category);

    if (!expectedDanceType || expectedDanceType !== actualDanceType) {
      throwHttpError(
        "shop_media_dance_mismatch",
        `El paquete ${lineItem.productName} solo puede asignarse a coreografías de ${getRegistrationMediaDanceTypeLabel(expectedDanceType)}.`,
        400,
      );
    }

    const participantCount = getRegistrationMediaDanceParticipantCount(dance);
    const unitPrice = getRegistrationShopMediaUnitPrice(product, participantCount);

    return {
      ...lineItem,
      amount: unitPrice * lineItem.quantity,
      id: [lineItem.productId, lineItem.optionId, dance.id].filter(Boolean).join(":"),
      danceId: dance.id,
      danceTitle: dance.title || lineItem.danceTitle,
      danceCategory: dance.category,
      danceDivision: dance.division,
      eventId: dance.eventId,
      participantCount,
      title: [lineItem.productName, dance.title || lineItem.danceTitle].filter(Boolean).join(" · "),
      unitPrice,
      venue: dance.venue,
    };
  });
}

function getRegistrationShopMediaDanceForLine(lines, dancesById, danceId, danceTitle, expectedDanceType) {
  const dance = dancesById.get(danceId);

  if (!danceTitle) {
    return dance;
  }

  const normalizedDanceTitle = normalizeRegistrationMediaDanceTitle(danceTitle);

  if (
    dance &&
    normalizeRegistrationMediaDanceTitle(dance.title) === normalizedDanceTitle &&
    normalizeRegistrationMediaDanceType(dance.category) === expectedDanceType
  ) {
    return dance;
  }

  return lines.find((line) => (
    normalizeRegistrationMediaDanceTitle(line.title) === normalizedDanceTitle &&
    normalizeRegistrationMediaDanceType(line.category) === expectedDanceType
  )) || null;
}

function normalizeRegistrationMediaDanceTitle(title) {
  return String(title || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function getRegistrationMediaDanceParticipantCount(dance) {
  const participantCount = Number(dance?.participantCount ?? dance?.participant_count ?? 0);
  return Number.isFinite(participantCount) && participantCount > 0 ? participantCount : 0;
}

function getRegistrationShopMediaUnitPrice(product, participantCount) {
  if (product?.mediaDanceType !== "group") {
    return product?.price || 0;
  }

  const extraParticipantCount = Math.max(0, participantCount - registrationMediaGroupBaseParticipantCount);
  return product.price + extraParticipantCount * registrationMediaGroupExtraParticipantPrice;
}

function normalizeRegistrationMediaDanceType(category) {
  const normalizedCategory = String(category || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

  if (["solo", "solos", "solista", "individual"].includes(normalizedCategory)) {
    return "solo";
  }

  if (["duo", "duos", "dueto", "duetos", "dupla", "duplas", "dupla_1_aparato", "duo_2_aparatos"].includes(normalizedCategory)) {
    return "duo";
  }

  if (["trio", "trios", "terna", "ternas", "terna_1_aparato", "trio_3_aparatos"].includes(normalizedCategory)) {
    return "trio";
  }

  if (["grupo", "grupos", "group", "groups", "grupal"].includes(normalizedCategory)) {
    return "group";
  }

  return "";
}

function getRegistrationMediaDanceTypeLabel(danceType) {
  return {
    duo: "dúo",
    group: "grupo",
    solo: "solo",
    trio: "trío",
  }[danceType] || "esa categoría";
}

async function createRegistrationShopReference(db, curp, lineItems = []) {
  const prefix = getRegistrationShopPaymentReferencePrefix(lineItems);
  const curpPrefix = getRegistrationPaymentCurpPrefix(curp);

  for (let attempt = 0; attempt < 8; attempt += 1) {
    const reference = `${prefix}-${curpPrefix}${randomRegistrationTicketSegment(4)}`;
    const existingOrder = await getRegistrationShopOrderByReference(db, reference);

    if (!existingOrder) {
      return reference;
    }
  }

  return `${prefix}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
}

function buildRegistrationInscriptionPaymentReference(
  curp,
  { academyId = "", isInternational = false, orderReference = "", venue = "" } = {},
) {
  const basePaymentReference = isInternational
    ? `INS-${getRegistrationInternationalPaymentCode(curp, academyId, venue)}`
    : `INS-${getRegistrationPaymentCurpCode(curp)}`;
  const sequence = optionalString(orderReference).match(/-(\d{2})$/)?.[1];

  return sequence ? `${basePaymentReference}-${sequence}` : basePaymentReference;
}

function buildRegistrationShopPaymentReference(order) {
  const lineItems = parseRegistrationOrderLineItems(order.line_items_json);
  const prefix = getRegistrationShopPaymentReferencePrefix(lineItems);
  const normalizedReference = optionalString(order.reference).toUpperCase();
  const compactMatch = normalizedReference.match(/^(?:FV|BOL|SHOP)-([A-Z0-9]{4,16})$/);

  if (compactMatch) {
    return `${prefix}-${compactMatch[1].slice(0, 8)}`;
  }

  const referenceParts = normalizedReference
    .split("-")
    .map((part) => part.replace(/[^A-Z0-9]/g, ""))
    .filter(Boolean);
  const trailingCode = referenceParts[referenceParts.length - 1]?.slice(-4) || normalizedReference.replace(/[^A-Z0-9]/g, "").slice(-4);

  return `${prefix}-${getRegistrationPaymentCurpPrefix(order.curp)}${trailingCode || "0000"}`;
}

function getRegistrationPaymentCurpCode(curp) {
  const normalizedCurp = normalizeCurp(curp);
  const curpPrefix = normalizedCurp.slice(0, 4);
  const curpTail = normalizedCurp.slice(-4);
  const code = `${curpPrefix}${curpTail}`.replace(/[^A-Z0-9]/g, "");

  return code || "PAGO";
}

function getRegistrationInternationalPaymentCode(curp, academyId = "", venue = "") {
  const documentCode = normalizeRegistrationDocument(curp).replace(/[^A-Z0-9]/g, "");
  const readablePrefix = documentCode.slice(0, 4) || "DOC";
  const stableCode = getRegistrationStableReferenceCode([academyId, curp, venue].join("|"));

  return `${readablePrefix}${stableCode}`;
}

function getRegistrationStableReferenceCode(value) {
  const normalizedValue = String(value || "").trim().toUpperCase();
  const firstHash = getRegistrationStableHashSegment(normalizedValue, 0x811c9dc5);
  const secondHash = getRegistrationStableHashSegment(normalizedValue, 0x27d4eb2d);

  return `${firstHash}${secondHash}`.slice(0, 10);
}

function getRegistrationStableHashSegment(value, seed) {
  let hash = seed >>> 0;

  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }

  return hash.toString(36).toUpperCase().padStart(7, "0");
}

function getRegistrationPaymentCurpPrefix(curp) {
  const normalizedCurp = normalizeCurp(curp);
  const curpPrefix = normalizedCurp.slice(0, 4).replace(/[^A-Z0-9]/g, "");

  return curpPrefix || "PAGO";
}

function getRegistrationShopPaymentReferencePrefix(lineItems = []) {
  const hasMedia = lineItems.some(isRegistrationShopMediaPaymentLineItem);
  const hasTicket = lineItems.some(isRegistrationShopTicketPaymentLineItem);

  if (hasMedia && !hasTicket) {
    return "FV";
  }

  if (hasTicket && !hasMedia) {
    return "BOL";
  }

  return "SHOP";
}

function isRegistrationShopMediaPaymentLineItem(lineItem) {
  const productId = optionalString(lineItem?.productId);
  const itemType = optionalString(lineItem?.itemType).toLowerCase();
  const productCategory = optionalString(lineItem?.productCategory ?? lineItem?.category).toLowerCase();

  return itemType === "media" || productCategory.includes("fotograf") || productId.startsWith("photo-");
}

function isRegistrationShopTicketPaymentLineItem(lineItem) {
  const productId = optionalString(lineItem?.productId);
  const itemType = optionalString(lineItem?.itemType).toLowerCase();
  const productCategory = optionalString(lineItem?.productCategory ?? lineItem?.category).toLowerCase();

  return itemType === "ticket"
    || productCategory.includes("boleto")
    || productId.startsWith("ticket-")
    || Boolean(getRegistrationTicketPassType(productId));
}

async function getRegistrationInscriptionOrderByReference(db, reference) {
  try {
    return await db
      .prepare(
        `
          SELECT *
          FROM registration_inscription_orders
          WHERE reference = ?
          LIMIT 1
        `,
      )
      .bind(reference)
      .first();
  } catch (error) {
    if (isMissingRegistrationInscriptionOrdersTable(error)) {
      return null;
    }

    throw error;
  }
}

async function getRegistrationInscriptionOrdersByParticipant(db, curp, academyId) {
  try {
    const { results = [] } = await db
      .prepare(
        `
          SELECT *
          FROM registration_inscription_orders
          WHERE curp = ?
            AND academy_id = ?
          ORDER BY created_at DESC, rowid DESC
        `,
      )
      .bind(curp, academyId)
      .all();

    return results;
  } catch (error) {
    if (isMissingRegistrationInscriptionOrdersTable(error)) {
      return [];
    }

    throw error;
  }
}

function getRegistrationInscriptionOrderLineIds(orders) {
  return new Set(
    orders.flatMap((order) => parseRegistrationOrderLineItems(order.line_items_json).map((line) => optionalString(line.id)).filter(Boolean)),
  );
}

function getNextRegistrationInscriptionReference(baseReference, orders) {
  const existingReferences = new Set(orders.map((order) => optionalString(order.reference).toUpperCase()).filter(Boolean));

  if (existingReferences.size === 0) {
    return baseReference;
  }

  for (let sequence = Math.max(2, orders.length + 1); sequence < 100; sequence += 1) {
    const candidate = `${baseReference}-${String(sequence).padStart(2, "0")}`;

    if (!existingReferences.has(candidate.toUpperCase())) {
      return candidate;
    }
  }

  return `${baseReference}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
}

async function getRegistrationShopOrderByReference(db, reference) {
  try {
    return await db
      .prepare(
        `
          SELECT *
          FROM registration_shop_orders
          WHERE reference = ?
          LIMIT 1
        `,
      )
      .bind(reference)
      .first();
  } catch (error) {
    if (isMissingRegistrationShopOrdersTable(error)) {
      return null;
    }

    throw error;
  }
}

async function getRegistrationInscriptionOrderById(db, orderId, academyId) {
  const order = await db
    .prepare(
      `
        SELECT *
        FROM registration_inscription_orders
        WHERE id = ?
          AND academy_id = ?
        LIMIT 1
      `,
    )
    .bind(orderId, academyId)
    .first();

  if (!order) {
    throwHttpError("registration_inscription_order_not_found", "Orden de inscripción no encontrada", 404);
  }

  return serializeRegistrationInscriptionOrderWithProof(db, order);
}

async function getRegistrationShopOrderRecordById(db, orderId) {
  const order = await db
    .prepare(
      `
        SELECT *
        FROM registration_shop_orders
        WHERE id = ?
        LIMIT 1
      `,
    )
    .bind(orderId)
    .first();

  if (!order) {
    throwHttpError("registration_shop_order_not_found", "Orden de tienda no encontrada", 404);
  }

  return refreshSinglePassPrices(db, { order });
}

async function getReusableRegistrationShopOrderWithoutProof(db, curp, eventId) {
  try {
    return await db
      .prepare(
        `
          SELECT registration_shop_orders.*
          FROM registration_shop_orders
          WHERE registration_shop_orders.curp = ?
            AND (
              registration_shop_orders.event_id = ?
              OR (registration_shop_orders.event_id IS NULL AND ? = ?)
            )
            AND registration_shop_orders.status IN ('pending_payment', 'rejected')
            AND NOT EXISTS (
              SELECT 1 FROM registration_event_tickets
              WHERE source_order_type = 'shop' AND source_order_id = registration_shop_orders.id
            )
            AND NOT EXISTS (
              SELECT 1
              FROM registration_shop_payment_proofs
              WHERE registration_shop_payment_proofs.order_id = registration_shop_orders.id
            )
          ORDER BY registration_shop_orders.updated_at DESC, registration_shop_orders.created_at DESC
          LIMIT 1
        `,
      )
      .bind(curp, eventId, eventId, ticketEvent.eventId)
      .first();
  } catch (error) {
    if (isMissingRegistrationShopPaymentProofsTable(error)) {
      return null;
    }

    throw error;
  }
}

async function getRegistrationInscriptionOrderRecordById(db, orderId) {
  await refreshRegistrationRelevePrices(db, { orderId });
  const order = await db
    .prepare(
      `
        SELECT *
        FROM registration_inscription_orders
        WHERE id = ?
        LIMIT 1
      `,
    )
    .bind(orderId)
    .first();

  if (!order) {
    throwHttpError("registration_inscription_order_not_found", "Orden de inscripción no encontrada", 404);
  }

  return order;
}

async function getRegistrationShopOrderRecordByIdAndAccessToken(db, orderId, accessToken, { refreshPrices = true } = {}) {
  const order = await db
    .prepare(
      `
        SELECT *
        FROM registration_shop_orders
        WHERE id = ?
          AND access_token = ?
        LIMIT 1
      `,
    )
    .bind(orderId, accessToken)
    .first();

  if (!order) {
    throwHttpError("registration_shop_order_not_found", "No pudimos abrir esa orden de tienda", 404);
  }

  return refreshPrices ? refreshSinglePassPrices(db, { order }) : order;
}

async function getRegistrationInscriptionOrderRecordByIdAndCurp(db, orderId, curp) {
  const order = await db
    .prepare(
      `
        SELECT *
        FROM registration_inscription_orders
        WHERE id = ?
          AND curp = ?
        LIMIT 1
      `,
    )
    .bind(orderId, curp)
    .first();

  if (!order) {
    throwHttpError("registration_inscription_order_not_found", "Orden de inscripción no encontrada para esa CURP", 404);
  }

  return curp.startsWith("RELEVE:") ? getRegistrationInscriptionOrderRecordById(db, order.id) : order;
}

async function updateRegistrationInscriptionOrderStatus(db, {
  academyId,
  notes,
  orderId,
  paidAmount,
  rejectionMessage,
  rejectionReason,
  reviewedBy,
  status,
}) {
  const existingOrder = await getRegistrationInscriptionOrderRecordForStatusUpdate(db, orderId, academyId);
  const nextPaidAmount = paidAmount == null ? Number(existingOrder.paid_amount || 0) : paidAmount;
  const hasProof = Boolean(await getLatestRegistrationPaymentProof(db, orderId));
  const nextReviewedBy = reviewedBy || "Admin";
  const nextRejectionReason = status === "rejected" ? rejectionReason : "";
  const nextRejectionMessage = status === "rejected" ? optionalString(rejectionMessage) : "";

  if (status === "paid") {
    if (!hasProof) {
      throwHttpError("payment_proof_required", "No se puede aprobar una orden sin comprobante.", 400);
    }

    if (nextPaidAmount < Number(existingOrder.amount || 0)) {
      throwHttpError("payment_amount_incomplete", "No se puede aprobar un pago menor al monto esperado.", 400);
    }
  }

  if (status === "rejected") {
    if (!nextRejectionReason) {
      throwHttpError("rejection_reason_required", "Selecciona el motivo del rechazo.", 400);
    }

    if (!nextRejectionMessage) {
      throwHttpError("rejection_message_required", "Escribe qué debe corregirse para aprobar el pago.", 400);
    }
  }

  const academyClause = academyId ? "AND academy_id = ?" : "";
  const bindings = [
    status,
    nextPaidAmount,
    notes || null,
    status,
    status,
    status === "paid" || status === "rejected" ? nextReviewedBy : null,
    status,
    status === "rejected" ? nextRejectionReason : null,
    status === "rejected" ? nextRejectionMessage : null,
    orderId,
  ];

  if (academyId) {
    bindings.push(academyId);
  }

  await db
    .prepare(
      `
        UPDATE registration_inscription_orders
        SET
          status = ?,
          paid_amount = ?,
          notes = ?,
          paid_at = CASE
            WHEN ? = 'paid' THEN COALESCE(paid_at, datetime('now'))
            ELSE NULL
          END,
          reviewed_at = CASE
            WHEN ? IN ('paid', 'rejected') THEN datetime('now')
            ELSE NULL
          END,
          reviewed_by = ?,
          rejection_reason = CASE
            WHEN ? = 'rejected' THEN ?
            ELSE NULL
          END,
          rejection_message = ?,
          updated_at = datetime('now')
        WHERE id = ?
          ${academyClause}
      `,
    )
    .bind(...bindings)
    .run();
}

async function updateRegistrationShopOrderStatus(db, {
  notes,
  orderId,
  paidAmount,
  rejectionMessage,
  rejectionReason,
  reviewedBy,
  status,
}) {
  const cancelled = await hasOnlyCancelledShopTickets(db, orderId);
  let existingOrder = await getRegistrationShopOrderRecordForStatusUpdate(db, orderId);
  let proof = await getLatestShopProofMetadata(db, orderId);
  if (repriceSinglePassOrder(existingOrder, Date.now(), proof)) {
    existingOrder = await refreshSinglePassPrices(db, { order: existingOrder });
    proof = await getLatestShopProofMetadata(db, orderId);
  }
  const hasProof = Boolean(proof);
  const nextPaidAmount = paidAmount == null ? Number(existingOrder.paid_amount || 0) : paidAmount;
  const nextNotes = preserveSinglePassPricingAudit(notes, existingOrder.notes);
  const nextReviewedBy = reviewedBy || "Admin";
  const nextRejectionReason = status === "rejected" ? rejectionReason : "";
  const nextRejectionMessage = status === "rejected" ? optionalString(rejectionMessage) : "";
  const ticketLineItems = parseRegistrationOrderLineItems(existingOrder.line_items_json)
    .filter(isRegistrationShopTicketPaymentLineItem);
  const ticketEventIds = new Set(ticketLineItems.map((line) => (
    optionalString(line.eventId) || optionalString(existingOrder.event_id) || ticketEvent.eventId
  )));

  if (status === "paid") {
    const orderEventId = existingOrder.event_id || ticketEvent.eventId;
    if (ticketLineItems.length && (ticketEventIds.size !== 1 || !ticketEventIds.has(orderEventId) || !getTicketEvent(orderEventId))) {
      throwHttpError(
        "ticket_event_not_available",
        "La edición de estos boletos aún no tiene un catálogo de acceso habilitado.",
        409,
      );
    }
    if (ticketLineItems.length && orderEventId !== ticketEvent.eventId) {
      const specs = getRegistrationEventTicketSpecs(existingOrder);
      if (!specs.length || specs.some((spec) => !getRegistrationTicketCoverage(spec).length)) {
        throwHttpError("ticket_access_invalid", "Revisa el bloque o día de los boletos antes de aprobar el pago.", 409);
      }
    }
    if (cancelled) {
      throwHttpError("ticket_order_cancelled", "Los boletos de esta orden están cancelados y no pueden volver a aprobarse.", 409);
    }
    if (!hasProof) {
      throwHttpError("payment_proof_required", "No se puede aprobar una orden sin comprobante.", 400);
    }

    if (nextPaidAmount < Number(existingOrder.amount || 0)) {
      throwHttpError("payment_amount_incomplete", "No se puede aprobar un pago menor al monto esperado.", 400);
    }
  }

  if (status === "rejected") {
    if (!nextRejectionReason) {
      throwHttpError("rejection_reason_required", "Selecciona el motivo del rechazo.", 400);
    }

    if (!nextRejectionMessage) {
      throwHttpError("rejection_message_required", "Escribe qué debe corregir la familia para aprobar el pago.", 400);
    }
  }

  // D1's clock closes the last race between validation and committing an old-price approval.
  const singlePassPricing = getSinglePassPricingForOrder(existingOrder);
  const presaleApproval = status === "paid" && existingOrder.status !== "paid" && singlePassPricing
    && Boolean(repriceSinglePassOrder(existingOrder, singlePassPricing.presaleEndsAt));
  const validCampaignProofSql = getValidEarlyShopProofSql(singlePassPricing?.eventId);
  const singlePassCutoffUnixSeconds = Math.floor(
    (singlePassPricing?.presaleEndsAt ?? registrationSinglePassPricing.presaleEndsAt) / 1000,
  );
  // Link a public purchase to an existing participant only during an
  // authenticated review. The buyer-facing receipt uses the supplied contact.
  const shouldLinkParticipant = status === "paid" && ticketLineItems.length > 0
    && existingOrder.event_id && existingOrder.event_id !== ticketEvent.eventId && !existingOrder.academy_id;
  const participant = shouldLinkParticipant
    ? await getRegistrationShopParticipantByCurp(db, existingOrder.curp, { required: false })
    : null;
  const result = await db
    .prepare(
      `
        UPDATE registration_shop_orders
        SET
          status = ?,
          academy_id = COALESCE(academy_id, ?),
          academy_name = CASE WHEN academy_id IS NULL THEN COALESCE(?, academy_name) ELSE academy_name END,
          participant_name = CASE WHEN academy_id IS NULL THEN COALESCE(?, participant_name) ELSE participant_name END,
          paid_amount = ?,
          notes = ?,
          paid_at = CASE
            WHEN ? = 'paid' THEN COALESCE(paid_at, datetime('now'))
            ELSE NULL
          END,
          reviewed_at = CASE
            WHEN ? IN ('paid', 'rejected') THEN datetime('now')
            ELSE NULL
          END,
          reviewed_by = ?,
          rejection_reason = CASE
            WHEN ? = 'rejected' THEN ?
            ELSE NULL
          END,
          rejection_message = ?,
          updated_at = datetime('now')
        WHERE id = ? AND status = ? AND amount = ? AND line_items_json = ?
          AND (? != 'paid' OR ? >= amount)
          AND ${latestShopProofSnapshotSql} IS ?
          AND (? = 0 OR unixepoch('now') < ? OR ${validCampaignProofSql})
          AND (? != 'paid' OR NOT (
            EXISTS (SELECT 1 FROM registration_event_tickets t
              WHERE t.source_order_type = 'shop' AND t.source_order_id = registration_shop_orders.id)
            AND NOT EXISTS (SELECT 1 FROM registration_event_tickets t
              WHERE t.source_order_type = 'shop' AND t.source_order_id = registration_shop_orders.id AND t.status != 'cancelled')
          ))
      `,
    )
    .bind(
      status,
      participant?.academy_id ?? null,
      participant?.academy_name ?? null,
      participant?.full_name ?? null,
      nextPaidAmount,
      nextNotes,
      status,
      status,
      status === "paid" || status === "rejected" ? nextReviewedBy : null,
      status,
      status === "rejected" ? nextRejectionReason : null,
      status === "rejected" ? nextRejectionMessage : null,
      orderId,
      existingOrder.status,
      existingOrder.amount,
      existingOrder.line_items_json,
      status,
      nextPaidAmount,
      getSinglePassProofSnapshot(proof),
      presaleApproval ? 1 : 0,
      singlePassCutoffUnixSeconds,
      status,
    )
    .run();
  if (Number(result.meta?.changes || 0) !== 1) {
    await refreshSinglePassPrices(db, { orderId });
    throwHttpError("registration_shop_order_changed", "La orden cambió durante la revisión. Actualiza el importe antes de aprobarla.", 409);
  }
}

async function getRegistrationInscriptionOrderRecordForStatusUpdate(db, orderId, academyId) {
  await refreshRegistrationRelevePrices(db, { orderId, academyId });
  const academyClause = academyId ? "AND academy_id = ?" : "";
  const bindings = academyId ? [orderId, academyId] : [orderId];
  const order = await db
    .prepare(
      `
        SELECT *
        FROM registration_inscription_orders
        WHERE id = ?
          ${academyClause}
        LIMIT 1
      `,
    )
    .bind(...bindings)
    .first();

  if (!order) {
    throwHttpError("registration_inscription_order_not_found", "Orden de inscripción no encontrada", 404);
  }

  return refreshRegistrationOrdinaryInscriptionPrice(db, order);
}

async function getRegistrationShopOrderRecordForStatusUpdate(db, orderId) {
  const order = await db
    .prepare(
      `
        SELECT *
        FROM registration_shop_orders
        WHERE id = ?
        LIMIT 1
      `,
    )
    .bind(orderId)
    .first();

  if (!order) {
    throwHttpError("registration_shop_order_not_found", "Orden de tienda no encontrada", 404);
  }

  return refreshSinglePassPrices(db, { order });
}

async function ensureRegistrationEventTicketsForOrder(db, order, sourceOrderType = "registration") {
  const ticketSpecs = getRegistrationEventTicketSpecs(order);

  if (ticketSpecs.length === 0) {
    return [];
  }

  try {
    const existingTickets = await getRegistrationEventTicketsForSource(db, sourceOrderType, order.id);

    if (existingTickets.length >= ticketSpecs.length) {
      return existingTickets;
    }

    for (let index = existingTickets.length; index < ticketSpecs.length; index += 1) {
      const ticketSpec = ticketSpecs[index];
      const ticketCode = await createRegistrationEventTicketCode(db);

      await db
        .prepare(
          `
            INSERT INTO registration_event_tickets (
              id,
              event_id,
              source_order_type,
              source_order_id,
              ticket_code,
              ticket_number,
              ticket_label,
              holder_name,
              qr_payload
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(source_order_type, source_order_id, ticket_number) DO NOTHING
          `,
        )
        .bind(
          crypto.randomUUID(),
          ticketSpec.eventId,
          sourceOrderType,
          order.id,
          ticketCode,
          index + 1,
          ticketSpec.label,
          sourceOrderType === "shop" && ticketSpec.eventId !== ticketEvent.eventId ? order.buyer_name : order.participant_name,
          buildRegistrationTicketQrPayload(ticketCode),
        )
        .run();
    }

    return getRegistrationEventTicketsForSource(db, sourceOrderType, order.id);
  } catch (error) {
    if (isMissingRegistrationEventTicketsTable(error)) {
      return [];
    }

    throw error;
  }
}

async function createRegistrationEventTicketCode(db) {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const code = `LV-${randomRegistrationTicketSegment(4)}-${randomRegistrationTicketSegment(4)}`;
    const existingTicket = await getRegistrationEventTicketByCode(db, code);

    if (!existingTicket) {
      return code;
    }
  }

  return `LV-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
}

function randomRegistrationTicketSegment(size) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(size);
  crypto.getRandomValues(bytes);

  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
}

async function getRegistrationEventTicketByCode(db, ticketCode) {
  try {
    return await db
      .prepare(
        `
          SELECT *
          FROM registration_event_tickets
          WHERE ticket_code = ?
          LIMIT 1
        `,
      )
      .bind(ticketCode)
      .first();
  } catch (error) {
    if (isMissingRegistrationEventTicketsTable(error)) {
      return null;
    }

    throw error;
  }
}

function buildRegistrationTicketQrPayload(ticketCode) {
  return `LEVITATE:TICKET:${ticketCode}`;
}

function parseRegistrationTicketScanValue(value) {
  const normalizedValue = requireString(value, "qrPayload").trim().toUpperCase();
  const ticketCode = normalizedValue.startsWith("LEVITATE:TICKET:")
    ? normalizedValue.slice("LEVITATE:TICKET:".length)
    : normalizedValue;

  if (!/^LV-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(ticketCode) && !/^LV-[A-Z0-9-]{8,36}$/.test(ticketCode)) {
    throwHttpError("invalid_ticket_qr", "El código escaneado no tiene un formato válido", 400);
  }

  return ticketCode;
}

function registrationScannerInstaller(env) {
  try {
    const value = JSON.parse(env.REGISTRATION_SCANNER_INSTALLER || 'null');
    if (value?.version === 1 && typeof value.tokenHash === 'string' && /^[a-f0-9]{64}$/.test(value.tokenHash)
      && typeof value.issuedByUserId === 'string' && value.issuedByUserId.trim()) return value;
  } catch { /* An absent or malformed installer never authorizes a device. */ }
  return null;
}

function parseRegistrationScannerPairingValue(value) {
  const normalizedValue = requireString(value, "pairingPayload").trim();
  const prefix = "LEVITATE:SCANNER-PAIR:";

  if (normalizedValue.slice(0, prefix.length).toUpperCase() !== prefix) {
    throwHttpError("registration_scanner_pairing_invalid", "El QR no corresponde a Levitate Entrada.", 400);
  }

  const pairingToken = normalizedValue.slice(prefix.length).trim();

  if (!/^[A-Za-z0-9_-]{32,128}$/.test(pairingToken)) {
    throwHttpError("registration_scanner_pairing_invalid", "El QR de vinculación no tiene un formato válido.", 400);
  }

  return pairingToken;
}

async function getRegistrationEventTicketsForSource(db, sourceOrderType, sourceOrderId) {
  try {
    const { results = [] } = await db
      .prepare(
        `
          SELECT *
          FROM registration_event_tickets
          WHERE source_order_type = ?
            AND source_order_id = ?
          ORDER BY ticket_number ASC, created_at ASC
        `,
      )
      .bind(sourceOrderType, sourceOrderId)
      .all();

    return results.map(serializeRegistrationEventTicket);
  } catch (error) {
    if (isMissingRegistrationEventTicketsTable(error)) {
      return [];
    }

    throw error;
  }
}

async function getRegistrationEventTicketsBySourceOrder(db, sourceOrderType) {
  const ticketsByOrder = new Map();

  try {
    const { results = [] } = await db
      .prepare(
        `
          SELECT *
          FROM registration_event_tickets
          WHERE source_order_type = ?
          ORDER BY source_order_id ASC, ticket_number ASC, created_at ASC
        `,
      )
      .bind(sourceOrderType)
      .all();

    for (const ticket of results) {
      const tickets = ticketsByOrder.get(ticket.source_order_id) || [];
      tickets.push(serializeRegistrationEventTicket(ticket));
      ticketsByOrder.set(ticket.source_order_id, tickets);
    }

    return ticketsByOrder;
  } catch (error) {
    if (isMissingRegistrationEventTicketsTable(error)) {
      return ticketsByOrder;
    }

    throw error;
  }
}

async function getRegistrationEventTicketsForCurp(db, curp, eventId) {
  const normalizedCurp = String(curp || "").trim();

  if (!normalizedCurp) {
    return [];
  }

  try {
    const { results = [] } = await db
      .prepare(
        `
          SELECT
            tickets.*,
            source_order.order_reference AS source_order_reference,
            source_order.order_status AS source_order_status,
            source_order.order_created_at AS source_order_created_at
          FROM registration_event_tickets AS tickets
          INNER JOIN (
            SELECT
              'registration' AS source_order_type,
              id AS source_order_id,
              reference AS order_reference,
              status AS order_status,
              created_at AS order_created_at
            FROM registration_inscription_orders
            WHERE curp = ? COLLATE NOCASE

            UNION ALL

            SELECT
              'shop' AS source_order_type,
              id AS source_order_id,
              reference AS order_reference,
              status AS order_status,
              created_at AS order_created_at
            FROM registration_shop_orders
            WHERE curp = ? COLLATE NOCASE
          ) AS source_order
            ON source_order.source_order_type = tickets.source_order_type
            AND source_order.source_order_id = tickets.source_order_id
          WHERE tickets.event_id = ?
          ORDER BY
            source_order.order_created_at DESC,
            tickets.source_order_type ASC,
            tickets.source_order_id ASC,
            tickets.ticket_number ASC,
            tickets.created_at ASC
        `,
      )
      .bind(normalizedCurp, normalizedCurp, eventId)
      .all();

    return results.map((ticket) => ({
      ...serializeRegistrationEventTicket(ticket),
      sourceOrderReference: ticket.source_order_reference,
      sourceOrderStatus: ticket.source_order_status,
      sourceOrderCreatedAt: ticket.source_order_created_at,
    }));
  } catch (error) {
    if (isMissingRegistrationEventTicketsTable(error)) {
      return [];
    }

    throw error;
  }
}

async function getRegistrationInscriptionOrders(db, academyId, options) {
  try {
    await refreshRegistrationRelevePrices(db, { academyId });
    await refreshRegistrationOrdinaryInscriptionPrices(db, { academyId });
    const { results = [] } = await db
      .prepare(
        `
          SELECT *
          FROM registration_inscription_orders
          WHERE academy_id = ?
          ORDER BY updated_at DESC, created_at DESC
        `,
      )
      .bind(academyId)
      .all();

    const orders = options?.currentOnly ? currentAcademyRecords(results) : results;
    return Promise.all(orders.map((order) => serializeRegistrationInscriptionOrderWithProof(db, order, options)));
  } catch (error) {
    if (isMissingRegistrationInscriptionOrdersTable(error)) {
      return [];
    }

    throw error;
  }
}

async function getAllRegistrationInscriptionOrders(db) {
  try {
    await refreshRegistrationRelevePrices(db);
    await refreshRegistrationOrdinaryInscriptionPrices(db);
    const { results = [] } = await db
      .prepare(
        `
          SELECT
            registration_inscription_orders.*,
            payment_proof.id AS proof_id,
            payment_proof.file_name AS proof_file_name,
            payment_proof.content_type AS proof_content_type,
            payment_proof.file_size AS proof_file_size,
            '' AS proof_data_url,
            payment_proof.status AS proof_status,
            payment_proof.uploaded_at AS proof_uploaded_at
          FROM registration_inscription_orders
          LEFT JOIN registration_inscription_payment_proofs AS payment_proof
            ON payment_proof.id = (
              SELECT latest_proof.id
              FROM registration_inscription_payment_proofs AS latest_proof
              WHERE latest_proof.order_id = registration_inscription_orders.id
              ORDER BY latest_proof.uploaded_at DESC, latest_proof.created_at DESC, latest_proof.rowid DESC
              LIMIT 1
            )
          ORDER BY updated_at DESC, created_at DESC
        `,
      )
      .all();

    const ticketsByOrder = results.length ? await getRegistrationEventTicketsBySourceOrder(db, "registration") : new Map();
    return results.map((order) => serializeRegistrationInscriptionOrderWithJoinedProof(
      order, ticketsByOrder.get(order.id) || [], { includeInternalNotes: true },
    ));
  } catch (error) {
    if (isMissingRegistrationInscriptionOrdersTable(error)) {
      return [];
    }

    throw error;
  }
}

async function getAllRegistrationShopOrders(db) {
  try {
    await refreshSinglePassPrices(db);
    const { results = [] } = await db
      .prepare(
        `
          SELECT
            registration_shop_orders.*,
            payment_proof.id AS proof_id,
            payment_proof.file_name AS proof_file_name,
            payment_proof.content_type AS proof_content_type,
            payment_proof.file_size AS proof_file_size,
            '' AS proof_data_url,
            payment_proof.status AS proof_status,
            payment_proof.uploaded_at AS proof_uploaded_at
          FROM registration_shop_orders
          LEFT JOIN registration_shop_payment_proofs AS payment_proof
            ON payment_proof.id = (
              SELECT latest_proof.id
              FROM registration_shop_payment_proofs AS latest_proof
              WHERE latest_proof.order_id = registration_shop_orders.id
              ORDER BY latest_proof.uploaded_at DESC, latest_proof.created_at DESC, latest_proof.rowid DESC
              LIMIT 1
            )
          ORDER BY updated_at DESC, created_at DESC
        `,
      )
      .all();

    const ticketsByOrder = results.length ? await getRegistrationEventTicketsBySourceOrder(db, "shop") : new Map();
    return results.map((order) => serializeRegistrationShopOrderWithJoinedProof(
      order, ticketsByOrder.get(order.id) || [], { includeInternalNotes: true },
    ));
  } catch (error) {
    if (isMissingRegistrationShopOrdersTable(error)) {
      return [];
    }

    throw error;
  }
}

function compareRegistrationOrdersByUpdatedAt(firstOrder, secondOrder) {
  const firstDate = Date.parse(firstOrder.updatedAt || firstOrder.createdAt || "");
  const secondDate = Date.parse(secondOrder.updatedAt || secondOrder.createdAt || "");

  return (Number.isNaN(secondDate) ? 0 : secondDate) - (Number.isNaN(firstDate) ? 0 : firstDate);
}

function getRegistrationInscriptionOrderTotals(orders) {
  return orders.reduce(
    (totals, order) => {
      totals.count += 1;
      totals.amount += Number(order.amount || 0);
      totals.paidAmount += Number(order.paidAmount || 0);

      if (order.proof) {
        totals.withProof += 1;
      }

      if (order.status === "pending_payment") {
        totals.pending += 1;
      } else if (order.status === "payment_reported") {
        totals.reported += 1;
      } else if (order.status === "paid") {
        totals.paid += 1;
      } else if (order.status === "rejected") {
        totals.rejected += 1;
      }

      return totals;
    },
    {
      amount: 0,
      count: 0,
      paid: 0,
      paidAmount: 0,
      pending: 0,
      rejected: 0,
      reported: 0,
      withProof: 0,
    },
  );
}

async function getRegistrationParticipants(db, academyId) {
  const { results = [] } = await db
    .prepare(
      `
        SELECT *
        FROM registration_participants
        WHERE academy_id = ?
        ORDER BY full_name ASC
      `,
    )
    .bind(academyId)
    .all();

  return results.map(serializeRegistrationParticipant);
}

async function getAllRegistrationAdminParticipants(db) {
  const { results = [] } = await db
    .prepare(
      `
        SELECT
          registration_participants.*,
          registration_academies.name AS academy_name,
          COALESCE(
            (
              SELECT GROUP_CONCAT(DISTINCT registration_dances.venue)
              FROM registration_dance_participants
              INNER JOIN registration_dances
                ON registration_dances.id = registration_dance_participants.dance_id
              WHERE registration_dance_participants.participant_id = registration_participants.id
            ),
            ''
          ) AS event_venues,
          registration_academies.contact_name AS academy_contact_name,
          registration_academies.email AS academy_email,
          registration_academies.phone AS academy_phone,
          registration_academies.origin_type AS academy_origin_type,
          registration_academies.origin_state AS academy_origin_state,
          registration_academies.origin_country AS academy_origin_country
        FROM registration_participants
        INNER JOIN registration_academies
          ON registration_academies.id = registration_participants.academy_id
        ORDER BY registration_academies.name ASC, registration_participants.full_name ASC
      `,
    )
    .all();

  return results.map(serializeRegistrationAdminParticipant);
}

async function getAllRegistrationAdminChoreographers(db) {
  const { results = [] } = await db
    .prepare(
      `
        WITH ranked_dances AS (
          SELECT
            dance_choreographers.choreographer_id,
            dance_choreographers.dance_id,
            dances.venue,
            dances.title,
            dances.created_at,
            ROW_NUMBER() OVER (
              PARTITION BY dance_choreographers.choreographer_id
              ORDER BY dances.created_at DESC, dances.id DESC
            ) AS latest_rank
          FROM registration_dance_choreographers AS dance_choreographers
          LEFT JOIN registration_dances AS dances
            ON dances.id = dance_choreographers.dance_id
        ),
        dance_summary AS (
          SELECT
            choreographer_id,
            COUNT(DISTINCT dance_id) AS dance_count,
            GROUP_CONCAT(DISTINCT venue) AS event_venues,
            MAX(CASE WHEN latest_rank = 1 THEN title END) AS latest_dance_title,
            MAX(CASE WHEN latest_rank = 1 THEN created_at END) AS latest_dance_at
          FROM ranked_dances
          GROUP BY choreographer_id
        )
        SELECT
          registration_choreographers.*,
          registration_academies.name AS academy_name,
          COALESCE(dance_summary.dance_count, 0) AS dance_count,
          dance_summary.event_venues,
          dance_summary.latest_dance_title,
          dance_summary.latest_dance_at
        FROM registration_choreographers
        INNER JOIN registration_academies
          ON registration_academies.id = registration_choreographers.academy_id
        LEFT JOIN dance_summary
          ON dance_summary.choreographer_id = registration_choreographers.id
        ORDER BY registration_academies.name ASC, registration_choreographers.full_name ASC
      `,
    )
    .all();

  return results.map(serializeRegistrationAdminChoreographer);
}

async function getAllRegistrationAdminAcademies(db) {
  const { results = [] } = await db
    .prepare(
      `
        SELECT
          registration_academies.*,
          registration_users.name AS user_name,
          registration_users.username,
          registration_users.email AS user_email,
          registration_users.status AS user_status,
          COALESCE(
            (
              SELECT GROUP_CONCAT(DISTINCT registration_dances.venue)
              FROM registration_dances
              WHERE registration_dances.academy_id = registration_academies.id
            ),
            ''
          ) AS event_venues,
          (
            SELECT COUNT(*)
            FROM registration_participants
            WHERE registration_participants.academy_id = registration_academies.id
          ) AS participant_count,
          (
            SELECT COUNT(*)
            FROM registration_choreographers
            WHERE registration_choreographers.academy_id = registration_academies.id
          ) AS choreographer_count,
          (
            SELECT COUNT(*)
            FROM registration_dances
            WHERE registration_dances.academy_id = registration_academies.id
          ) AS dance_count,
          (
            SELECT COUNT(*)
            FROM registration_inscription_orders
            WHERE registration_inscription_orders.academy_id = registration_academies.id
          ) AS inscription_order_count,
          (
            SELECT COUNT(*)
            FROM registration_shop_orders
            WHERE registration_shop_orders.academy_id = registration_academies.id
          ) AS shop_order_count,
          (
            SELECT COUNT(*)
            FROM registration_music_uploads
            WHERE registration_music_uploads.academy_id = registration_academies.id
          ) AS music_upload_count
        FROM registration_academies
        LEFT JOIN registration_users
          ON registration_users.academy_id = registration_academies.id
          AND registration_users.role = 'academy'
        WHERE NOT EXISTS (
          SELECT 1
          FROM registration_users AS admin_users
          WHERE admin_users.academy_id = registration_academies.id
            AND admin_users.role = 'admin'
        )
        ORDER BY registration_academies.created_at DESC, registration_academies.name ASC
      `,
    )
    .all();

  return results.map(serializeRegistrationAdminAcademy);
}

async function getRegistrationChoreographers(db, academyId) {
  const { results = [] } = await db
    .prepare(
      `
        SELECT *
        FROM registration_choreographers
        WHERE academy_id = ?
        ORDER BY full_name ASC
      `,
    )
    .bind(academyId)
    .all();

  return results.map(serializeRegistrationChoreographer);
}

async function getRegistrationDances(db, academyId) {
  const { results: dances = [] } = await db
    .prepare(
      `
        SELECT *
        FROM registration_dances
        WHERE academy_id = ?
        ORDER BY created_at DESC
      `,
    )
    .bind(academyId)
    .all();

  return serializeRegistrationDances(db, academyId, currentAcademyRecords(dances));
}

function currentAcademyRecords(records) {
  const activeIds = new Set(Object.keys(registrationEvents).filter((id) => isRegistrationEventCurrentOrFuture(id)));
  return records.filter((record) => activeIds.has(getRegistrationDanceEventId(record)));
}

async function getRegistrationAcademyDanceCount(db, academyId) {
  const row = await db
    .prepare(
      `
        SELECT COUNT(*) AS total
        FROM registration_dances
        WHERE academy_id = ?
      `,
    )
    .bind(academyId)
    .first();

  return Number(row?.total || 0);
}

async function assertRegistrationReleveTeacherEligibility(db, academyId) {
  const danceCount = await getRegistrationAcademyDanceCount(db, academyId);

  if (danceCount >= registrationReleveTeacherMinimumDances) {
    return;
  }

  throwHttpError(
    "releve_teacher_requires_dances",
    `Para registrar un Maestro Relevé, tu academia debe tener al menos ${registrationReleveTeacherMinimumDances} coreografías inscritas. Actualmente tiene ${danceCount}.`,
    400,
  );
}

async function getAllRegistrationProgramDances(db) {
  try {
    const { results: dances = [] } = await db
      .prepare(
        `
          SELECT
            registration_dances.*,
            registration_academies.name AS academy_name,
            registration_academies.origin_type AS academy_origin_type,
            registration_academies.origin_state AS academy_origin_state,
            registration_academies.origin_country AS academy_origin_country
          FROM registration_dances
          INNER JOIN registration_academies
            ON registration_academies.id = registration_dances.academy_id
          ORDER BY registration_dances.created_at DESC
        `,
      )
      .all();

    return serializeRegistrationProgramDances(db, dances);
  } catch (error) {
    if (isMissingRegistrationDancesTable(error)) {
      return [];
    }

    throw error;
  }
}

async function getRegistrationDanceById(db, academyId, danceId) {
  const dance = await db
    .prepare(
      `
        SELECT *
        FROM registration_dances
        WHERE academy_id = ? AND id = ?
        LIMIT 1
      `,
    )
    .bind(academyId, danceId)
    .first();

  if (!dance) {
    throwHttpError("registration_dance_not_found", "Baile no encontrado", 404);
  }

  const [serializedDance] = await serializeRegistrationDances(db, academyId, [dance]);
  return serializedDance;
}

async function assertRegistrationParticipantHasNoDances(db, participantId) {
  const linkedDance = await db
    .prepare(
      `
        SELECT registration_dances.title
        FROM registration_dance_participants
        INNER JOIN registration_dances
          ON registration_dances.id = registration_dance_participants.dance_id
        WHERE registration_dance_participants.participant_id = ?
        ORDER BY registration_dances.created_at DESC, registration_dances.title ASC
        LIMIT 1
      `,
    )
    .bind(participantId)
    .first();

  if (linkedDance) {
    throwHttpError(
      "registration_participant_has_dances",
      `No puedes eliminar este participante porque está vinculado a la coreografía “${linkedDance.title}”. Primero elimina la coreografía asociada.`,
      409,
    );
  }
}

async function deleteRegistrationParticipant(db, academyId, participantId) {
  await assertRegistrationIdsBelongToAcademy(
    db,
    "registration_participants",
    academyId,
    [participantId],
    "Participante no encontrado",
  );

  await assertRegistrationParticipantHasNoDances(db, participantId);
  await db.prepare("DELETE FROM registration_participants WHERE academy_id = ? AND id = ?").bind(academyId, participantId).run();
}

async function deleteRegistrationChoreographer(db, academyId, choreographerId) {
  await assertRegistrationIdsBelongToAcademy(
    db,
    "registration_choreographers",
    academyId,
    [choreographerId],
    "Coreógrafo no encontrado",
  );

  await db.batch([
    db.prepare("DELETE FROM registration_dance_choreographers WHERE choreographer_id = ?").bind(choreographerId),
    db.prepare("DELETE FROM registration_choreographers WHERE academy_id = ? AND id = ?").bind(academyId, choreographerId),
  ]);
}

async function deleteRegistrationDance(db, academyId, danceId) {
  await assertRegistrationDanceBelongsToAcademy(db, academyId, danceId);

  const releveOrder = await db.prepare("SELECT id FROM registration_inscription_orders WHERE academy_id = ? AND curp = ? LIMIT 1")
    .bind(academyId, `RELEVE:${danceId}`).first();
  if (releveOrder) {
    await deleteRegistrationAdminInscriptionOrder(db, { academyId, orderId: releveOrder.id });
  }

  await db.batch([
    db.prepare("DELETE FROM registration_music_uploads WHERE academy_id = ? AND dance_id = ?").bind(academyId, danceId),
    db.prepare("DELETE FROM registration_dance_choreographers WHERE dance_id = ?").bind(danceId),
    db.prepare("DELETE FROM registration_dance_participants WHERE dance_id = ?").bind(danceId),
    db.prepare("DELETE FROM registration_dances WHERE academy_id = ? AND id = ?").bind(academyId, danceId),
  ]);
}

async function deleteRegistrationAdminParticipant(db, { participantId }) {
  const participant = await db
    .prepare(
      `
        SELECT id
        FROM registration_participants
        WHERE id = ?
        LIMIT 1
      `,
    )
    .bind(participantId)
    .first();

  if (!participant) {
    throwHttpError("registration_participant_not_found", "Participante no encontrado", 404);
  }

  await assertRegistrationParticipantHasNoDances(db, participantId);
  await db.prepare("DELETE FROM registration_participants WHERE id = ?").bind(participantId).run();
}

async function deleteRegistrationAdminChoreographer(db, { choreographerId }) {
  const choreographer = await db
    .prepare(
      `
        SELECT id
        FROM registration_choreographers
        WHERE id = ?
        LIMIT 1
      `,
    )
    .bind(choreographerId)
    .first();

  if (!choreographer) {
    throwHttpError("registration_choreographer_not_found", "Coreógrafo no encontrado", 404);
  }

  await db.batch([
    db.prepare("DELETE FROM registration_dance_choreographers WHERE choreographer_id = ?").bind(choreographerId),
    db.prepare("DELETE FROM registration_choreographers WHERE id = ?").bind(choreographerId),
  ]);
}

async function deleteRegistrationAdminDance(db, { danceId }) {
  const dance = await db
    .prepare(
      `
        SELECT id
        FROM registration_dances
        WHERE id = ?
        LIMIT 1
      `,
    )
    .bind(danceId)
    .first();

  if (!dance) {
    throwHttpError("registration_dance_not_found", "Coreografía no encontrada", 404);
  }

  const releveOrder = await db.prepare("SELECT id FROM registration_inscription_orders WHERE curp = ? LIMIT 1")
    .bind(`RELEVE:${danceId}`).first();
  if (releveOrder) {
    await deleteRegistrationAdminInscriptionOrder(db, { orderId: releveOrder.id });
  }

  await db.batch([
    db.prepare("DELETE FROM registration_music_uploads WHERE dance_id = ?").bind(danceId),
    db.prepare("DELETE FROM registration_dance_choreographers WHERE dance_id = ?").bind(danceId),
    db.prepare("DELETE FROM registration_dance_participants WHERE dance_id = ?").bind(danceId),
    db.prepare("DELETE FROM registration_dances WHERE id = ?").bind(danceId),
  ]);
}

async function deleteRegistrationAdminMusicUpload(db, { academyId = "", danceId }) {
  const academyClause = academyId ? "AND academy_id = ?" : "";
  const bindings = academyId ? [danceId, academyId] : [danceId];
  const upload = await db
    .prepare(
      `
        SELECT id
        FROM registration_music_uploads
        WHERE dance_id = ?
          ${academyClause}
        LIMIT 1
      `,
    )
    .bind(...bindings)
    .first();

  if (!upload) {
    throwHttpError("registration_music_upload_not_found", "Música no encontrada", 404);
  }

  await db
    .prepare(
      `
        DELETE FROM registration_music_uploads
        WHERE dance_id = ?
          ${academyClause}
      `,
    )
    .bind(...bindings)
    .run();
}

async function deleteRegistrationAdminInscriptionOrder(db, { academyId = "", orderId }) {
  await getRegistrationInscriptionOrderRecordForStatusUpdate(db, orderId, academyId || undefined);
  await deleteRegistrationAdminEventTicketsForSource(db, "registration", orderId);
  await deleteRegistrationAdminTableRowsByColumn(db, "registration_inscription_payment_proofs", "order_id", orderId);
  await db
    .prepare(
      `
        DELETE FROM registration_inscription_orders
        WHERE id = ?
          ${academyId ? "AND academy_id = ?" : ""}
      `,
    )
    .bind(...(academyId ? [orderId, academyId] : [orderId]))
    .run();
}

async function deleteRegistrationAdminShopOrder(db, { orderId }) {
  await getRegistrationShopOrderRecordForStatusUpdate(db, orderId);
  await deleteRegistrationAdminEventTicketsForSource(db, "shop", orderId);
  await deleteRegistrationAdminTableRowsByColumn(db, "registration_shop_payment_proofs", "order_id", orderId);
  await db.prepare("DELETE FROM registration_shop_orders WHERE id = ?").bind(orderId).run();
}

async function deleteRegistrationAdminOrder(db, { orderId, orderType }) {
  if (orderType === "shop") {
    await deleteRegistrationAdminShopOrder(db, { orderId });
    return;
  }

  await deleteRegistrationAdminInscriptionOrder(db, { orderId });
}

async function deleteRegistrationAdminAcademy(db, { academyId }) {
  const academy = await db
    .prepare(
      `
        SELECT id
        FROM registration_academies
        WHERE id = ?
        LIMIT 1
      `,
    )
    .bind(academyId)
    .first();

  if (!academy) {
    throwHttpError("registration_academy_not_found", "Academia no encontrada", 404);
  }

  const orderTargets = await getRegistrationAdminOrderDeleteTargetsForAcademy(db, academyId);

  for (const target of orderTargets) {
    await deleteRegistrationAdminOrder(db, target);
  }

  await db.prepare("DELETE FROM registration_academies WHERE id = ?").bind(academyId).run();
}

async function getRegistrationAdminOrderDeleteTargetsForAcademy(db, academyId) {
  const targets = [];

  try {
    const { results = [] } = await db
      .prepare(
        `
          SELECT id
          FROM registration_inscription_orders
          WHERE academy_id = ?
        `,
      )
      .bind(academyId)
      .all();

    targets.push(...results.map((order) => ({ orderId: order.id, orderType: "registration" })));
  } catch (error) {
    if (!isMissingRegistrationInscriptionOrdersTable(error)) {
      throw error;
    }
  }

  try {
    const { results = [] } = await db
      .prepare(
        `
          SELECT id
          FROM registration_shop_orders
          WHERE academy_id = ?
        `,
      )
      .bind(academyId)
      .all();

    targets.push(...results.map((order) => ({ orderId: order.id, orderType: "shop" })));
  } catch (error) {
    if (!isMissingRegistrationShopOrdersTable(error)) {
      throw error;
    }
  }

  return targets;
}

async function deleteRegistrationAdminEventTicketsForSource(db, sourceOrderType, sourceOrderId) {
  try {
    await db
      .prepare(
        `
          DELETE FROM registration_event_tickets
          WHERE source_order_type = ?
            AND source_order_id = ?
        `,
      )
      .bind(sourceOrderType, sourceOrderId)
      .run();
  } catch (error) {
    if (!isMissingRegistrationEventTicketsTable(error)) {
      throw error;
    }
  }
}

async function deleteRegistrationAdminTableRowsByColumn(db, tableName, columnName, value) {
  const allowedDeletes = new Map([
    ["registration_inscription_payment_proofs", new Set(["order_id"])],
    ["registration_shop_payment_proofs", new Set(["order_id"])],
  ]);
  const allowedColumns = allowedDeletes.get(tableName);

  if (!allowedColumns?.has(columnName)) {
    throwHttpError("registration_invalid_table", "Tabla de registro inválida", 500);
  }

  try {
    await db.prepare(`DELETE FROM ${tableName} WHERE ${columnName} = ?`).bind(value).run();
  } catch (error) {
    const isMissingTable =
      tableName === "registration_inscription_payment_proofs"
        ? isMissingRegistrationPaymentProofsTable(error)
        : isMissingRegistrationShopPaymentProofsTable(error);

    if (!isMissingTable) {
      throw error;
    }
  }
}

async function assertRegistrationDanceBelongsToAcademy(db, academyId, danceId) {
  const dance = await db
    .prepare(
      `
        SELECT id
        FROM registration_dances
        WHERE academy_id = ? AND id = ?
        LIMIT 1
      `,
    )
    .bind(academyId, danceId)
    .first();

  if (!dance) {
    throwHttpError("registration_dance_not_found", "Coreografía no encontrada", 404);
  }
}

function parseRegistrationDanceProgram(value) {
  if (!value) return null;
  try {
    const program = JSON.parse(value);
    if (!program || typeof program !== "object" || Array.isArray(program)
      || typeof program.eventId !== "string" || !program.eventId
      || typeof program.blockId !== "string" || !program.blockId
      || typeof program.blockTitle !== "string"
      || !Number.isInteger(program.blockOrder) || program.blockOrder < 1
      || !Number.isInteger(program.position) || program.position < 1
      || typeof program.division !== "string" || !program.division) return null;
    return program;
  } catch {
    return null;
  }
}

async function serializeRegistrationDances(db, academyId, dances) {
  if (dances.length === 0) {
    return [];
  }

  const danceIds = new Set(dances.map((dance) => dance.id));
  const { results: choreographers = [] } = await db
    .prepare(
      `
        SELECT
          registration_dance_choreographers.dance_id,
          registration_choreographers.id,
          registration_choreographers.full_name,
          registration_choreographers.is_releve_teacher
        FROM registration_dance_choreographers
        INNER JOIN registration_dances
          ON registration_dances.id = registration_dance_choreographers.dance_id
        INNER JOIN registration_choreographers
          ON registration_choreographers.id = registration_dance_choreographers.choreographer_id
        WHERE registration_dances.academy_id = ?
      `,
    )
    .bind(academyId)
    .all();
  const { results: participants = [] } = await db
    .prepare(
      `
        SELECT
          registration_dance_participants.dance_id,
          registration_participants.id,
          registration_participants.full_name,
          registration_participants.birth_date,
          registration_participants.age,
          registration_participants.division,
          registration_participants.shirt_size,
          registration_participants.is_releve_teacher
        FROM registration_dance_participants
        INNER JOIN registration_dances
          ON registration_dances.id = registration_dance_participants.dance_id
        INNER JOIN registration_participants
          ON registration_participants.id = registration_dance_participants.participant_id
        WHERE registration_dances.academy_id = ?
      `,
    )
    .bind(academyId)
    .all();
  const choreographersByDance = groupRegistrationRelations(choreographers, danceIds);
  const eventIdsByDance = new Map(dances.map((dance) => [dance.id, getRegistrationDanceEventId(dance)]));
  const participantsByDance = groupRegistrationRelations(participants, danceIds, eventIdsByDance);
  const musicUploadsByDance = await getRegistrationMusicUploadsByDance(db, academyId, danceIds);

  return dances.map((dance) => ({
    id: dance.id,
    title: dance.title,
    genre: dance.genre,
    subgenre: dance.subgenre,
    subgenreDetail: dance.subgenre_detail || null,
    program: parseRegistrationDanceProgram(dance.program_json),
    isReleve: Boolean(Number(dance.is_releve || 0)),
    category: dance.category,
    level: dance.level,
    venue: getRegistrationDanceVenueKey(dance),
    eventId: getRegistrationDanceEventId(dance),
    createdAt: dance.created_at,
    choreographers: choreographersByDance.get(dance.id) || [],
    participants: participantsByDance.get(dance.id) || [],
    musicUpload: musicUploadsByDance.get(dance.id) || null,
  }));
}

async function serializeRegistrationProgramDances(db, dances) {
  if (dances.length === 0) {
    return [];
  }

  const danceIds = new Set(dances.map((dance) => dance.id));
  const { results: choreographers = [] } = await db
    .prepare(
      `
        SELECT
          registration_dance_choreographers.dance_id,
          registration_choreographers.id,
          registration_choreographers.full_name,
          registration_choreographers.is_releve_teacher
        FROM registration_dance_choreographers
        INNER JOIN registration_choreographers
          ON registration_choreographers.id = registration_dance_choreographers.choreographer_id
      `,
    )
    .all();
  const { results: participants = [] } = await db
    .prepare(
      `
        SELECT
          registration_dance_participants.dance_id,
          registration_participants.id,
          registration_participants.full_name,
          registration_participants.birth_date,
          registration_participants.age,
          registration_participants.division,
          registration_participants.shirt_size,
          registration_participants.is_releve_teacher
        FROM registration_dance_participants
        INNER JOIN registration_participants
          ON registration_participants.id = registration_dance_participants.participant_id
      `,
    )
    .all();
  const choreographersByDance = groupRegistrationRelations(choreographers, danceIds);
  const eventIdsByDance = new Map(dances.map((dance) => [dance.id, getRegistrationDanceEventId(dance)]));
  const participantsByDance = groupRegistrationRelations(participants, danceIds, eventIdsByDance);
  const musicUploadsByDance = await getRegistrationProgramMusicUploadsByDance(db, danceIds);

  return dances.map((dance) => ({
    academyId: dance.academy_id,
    academyName: dance.academy_name,
    academyOriginType: dance.academy_origin_type || "mexico",
    academyOriginState: dance.academy_origin_state || null,
    academyOriginCountry: dance.academy_origin_country || "México",
    id: dance.id,
    title: dance.title,
    genre: dance.genre,
    subgenre: dance.subgenre,
    subgenreDetail: dance.subgenre_detail || null,
    program: parseRegistrationDanceProgram(dance.program_json),
    isReleve: Boolean(Number(dance.is_releve || 0)),
    category: dance.category,
    level: dance.level,
    venue: getRegistrationDanceVenueKey(dance),
    eventId: getRegistrationDanceEventId(dance),
    createdAt: dance.created_at,
    choreographers: choreographersByDance.get(dance.id) || [],
    participants: participantsByDance.get(dance.id) || [],
    musicUpload: musicUploadsByDance.get(dance.id) || null,
  }));
}

async function attachRegistrationDanceParticipants(db, dances) {
  if (dances.length === 0) {
    return dances;
  }

  const danceIds = new Set(dances.map((dance) => dance.id).filter(Boolean));

  if (danceIds.size === 0) {
    return dances.map((dance) => ({ ...dance, participants: [] }));
  }

  const placeholders = Array.from(danceIds, () => "?").join(", ");
  const { results: participants = [] } = await db
    .prepare(
      `
        SELECT
          registration_dance_participants.dance_id,
          registration_participants.id,
          registration_participants.full_name,
          registration_participants.birth_date,
          registration_participants.age,
          registration_participants.division,
          registration_participants.shirt_size,
          registration_participants.is_releve_teacher
        FROM registration_dance_participants
        INNER JOIN registration_participants
          ON registration_participants.id = registration_dance_participants.participant_id
        WHERE registration_dance_participants.dance_id IN (${placeholders})
      `,
    )
    .bind(...Array.from(danceIds))
    .all();
  const eventIdsByDance = new Map(dances.map((dance) => [dance.id, getRegistrationDanceEventId(dance)]));
  const participantsByDance = groupRegistrationRelations(participants, danceIds, eventIdsByDance);

  return dances.map((dance) => ({
    ...dance,
    participants: participantsByDance.get(dance.id) || [],
  }));
}

async function getRegistrationProgramMusicUploadsByDance(db, danceIds) {
  const uploadsByDance = new Map();

  if (danceIds.size === 0) {
    return uploadsByDance;
  }

  try {
    // Program exports need metadata only; keep MP3 bytes and private Drive
    // identifiers out of both the query result and the admin response.
    const { results: uploads = [] } = await db
      .prepare(
        `
          SELECT id, dance_id, file_name, content_type, file_size,
            duration_seconds, storage_provider, uploaded_at
          FROM registration_music_uploads
        `,
      )
      .all();

    for (const upload of uploads) {
      if (danceIds.has(upload.dance_id)) {
        uploadsByDance.set(upload.dance_id, serializeRegistrationMusicUpload(upload, { metadataOnly: true }));
      }
    }
  } catch (error) {
    if (!isMissingRegistrationMusicUploadsTable(error)) {
      throw error;
    }
  }

  return uploadsByDance;
}

async function getRegistrationMusicUploadsByDance(db, academyId, danceIds) {
  const uploadsByDance = new Map();

  if (danceIds.size === 0) {
    return uploadsByDance;
  }

  try {
    const { results: uploads = [] } = await db
      .prepare(
        `
          SELECT registration_music_uploads.*
          FROM registration_music_uploads
          INNER JOIN registration_dances
            ON registration_dances.id = registration_music_uploads.dance_id
          WHERE registration_dances.academy_id = ?
          ORDER BY registration_music_uploads.uploaded_at DESC, registration_music_uploads.created_at DESC
        `,
      )
      .bind(academyId)
      .all();

    for (const upload of uploads) {
      if (danceIds.has(upload.dance_id) && !uploadsByDance.has(upload.dance_id)) {
        uploadsByDance.set(upload.dance_id, serializeRegistrationMusicUpload(upload));
      }
    }
  } catch (error) {
    if (!isMissingRegistrationMusicUploadsTable(error)) {
      throw error;
    }
  }

  return uploadsByDance;
}

async function getRegistrationMusicUploadByDanceId(db, academyId, danceId) {
  const upload = await db
    .prepare(
      `
        SELECT registration_music_uploads.*
        FROM registration_music_uploads
        INNER JOIN registration_dances
          ON registration_dances.id = registration_music_uploads.dance_id
        WHERE registration_dances.academy_id = ?
          AND registration_music_uploads.dance_id = ?
        LIMIT 1
      `,
    )
    .bind(academyId, danceId)
    .first();

  return upload ? serializeRegistrationMusicUpload(upload) : null;
}

function groupRegistrationRelations(rows, danceIds, eventIdsByDance = null) {
  const grouped = new Map();

  for (const row of rows) {
    if (!danceIds.has(row.dance_id)) {
      continue;
    }

    const eventId = eventIdsByDance?.get(row.dance_id) || "";
    const relation = eventId ? classifyRegistrationParticipantForEvent(row, eventId) : row;
    const current = grouped.get(row.dance_id) || [];
    current.push({
      age: relation.age == null ? null : Number(relation.age),
      division: relation.division,
      id: relation.id,
      fullName: relation.full_name,
      isReleveTeacher: Boolean(Number(relation.is_releve_teacher || 0)),
      shirtSize: relation.shirt_size,
    });
    grouped.set(row.dance_id, current);
  }

  return grouped;
}

async function assertRegistrationIdsBelongToAcademy(db, tableName, academyId, ids, message) {
  const allowedTables = new Set(["registration_choreographers", "registration_participants"]);

  if (!allowedTables.has(tableName)) {
    throwHttpError("registration_invalid_table", "Tabla de registro inválida", 500);
  }

  if (ids.length === 0) {
    return [];
  }

  const placeholders = ids.map(() => "?").join(", ");

  const { results = [] } = await db
    .prepare(
      `
        SELECT *
        FROM ${tableName}
        WHERE academy_id = ?
          AND id IN (${placeholders})
      `,
    )
    .bind(academyId, ...ids)
    .all();
  const existingIds = new Set(results.map((row) => row.id));
  const allExist = ids.every((id) => existingIds.has(id));

  if (!allExist) {
    throwHttpError("registration_relation_not_found", message, 404);
  }

  return results;
}

function serializeRegistrationSession(row) {
  return {
    user: {
      id: row.user_id,
      name: row.user_name,
      username: row.username,
      email: row.user_email,
      role: registrationUserRoles.has(row.user_role) ? row.user_role : "academy",
      emailConfirmedAt: row.email_confirmed_at || null,
    },
    academy: {
      id: row.academy_id,
      name: row.academy_name,
      contactName: row.contact_name,
      email: row.academy_email,
      phone: row.phone,
      originType: row.academy_origin_type || "mexico",
      originState: row.academy_origin_state || null,
      originCountry: row.academy_origin_country || "México",
    },
  };
}

function serializeRegistrationParticipant(participant) {
  return {
    id: participant.id,
    fullName: participant.full_name,
    curp: participant.curp,
    birthDate: participant.birth_date,
    age: participant.age,
    division: participant.division,
    shirtSize: participant.shirt_size,
    isInternational: Boolean(participant.is_international),
    isReleveTeacher: Boolean(participant.is_releve_teacher),
    createdAt: participant.created_at,
  };
}

function serializeRegistrationAdminParticipant(participant) {
  return {
    ...serializeRegistrationParticipant(participant),
    academyId: participant.academy_id,
    academyName: participant.academy_name,
    eventVenues: String(participant.event_venues || "")
      .split(",")
      .map((venue) => venue.trim())
      .filter(Boolean),
    academyContactName: participant.academy_contact_name,
    academyEmail: participant.academy_email,
    academyPhone: participant.academy_phone,
    academyOriginType: participant.academy_origin_type || "mexico",
    academyOriginState: participant.academy_origin_state || null,
    academyOriginCountry: participant.academy_origin_country || "México",
  };
}

function serializeRegistrationAdminChoreographer(choreographer) {
  return {
    ...serializeRegistrationChoreographer(choreographer),
    academyId: choreographer.academy_id,
    academyName: choreographer.academy_name,
    danceCount: Number(choreographer.dance_count || 0),
    eventVenues: String(choreographer.event_venues || "")
      .split(",")
      .map((venue) => venue.trim())
      .filter(Boolean),
    latestDanceTitle: choreographer.latest_dance_title || null,
    latestDanceAt: choreographer.latest_dance_at || null,
  };
}

function serializeRegistrationAdminAcademy(academy) {
  return {
    id: academy.id,
    name: academy.name,
    contactName: academy.contact_name,
    email: academy.email,
    phone: academy.phone,
    originType: academy.origin_type || "mexico",
    originState: academy.origin_state || null,
    originCountry: academy.origin_country || "México",
    eventVenues: String(academy.event_venues || "")
      .split(",")
      .map((venue) => venue.trim())
      .filter(Boolean),
    userName: academy.user_name || null,
    username: academy.username || null,
    userEmail: academy.user_email || null,
    userStatus: academy.user_status || null,
    participantCount: Number(academy.participant_count || 0),
    choreographerCount: Number(academy.choreographer_count || 0),
    danceCount: Number(academy.dance_count || 0),
    inscriptionOrderCount: Number(academy.inscription_order_count || 0),
    shopOrderCount: Number(academy.shop_order_count || 0),
    musicUploadCount: Number(academy.music_upload_count || 0),
    createdAt: academy.created_at,
    updatedAt: academy.updated_at,
  };
}

function serializeRegistrationStudentRecord(participant) {
  return {
    id: participant.id,
    fullName: participant.full_name,
    curp: participant.curp,
    academyName: participant.academy_name,
    division: participant.division,
    shirtSize: participant.shirt_size,
  };
}

function serializeRegistrationStudentDance(dance) {
  return {
    id: dance.id,
    title: dance.title,
    category: dance.category,
    level: dance.level,
    venue: getRegistrationDanceVenueKey(dance),
    eventId: getRegistrationDanceEventId(dance),
    academyName: dance.academy_name,
  };
}

function serializeRegistrationInscriptionLine(dance, { isInternational = false, priceAt = Date.now() } = {}) {
  const currency = getRegistrationInscriptionCurrency(isInternational);
  const baseAmount = getRegistrationInscriptionAmount(dance, { isInternational, priceAt });

  return {
    id: dance.id,
    title: dance.title,
    genre: dance.genre,
    subgenre: dance.subgenre,
    subgenreDetail: dance.subgenre_detail || null,
    category: dance.category,
    division: getRegistrationMusicDriveDivision(dance),
    level: dance.level,
    participantCount: Number(dance.participant_count || 0),
    venue: getRegistrationDanceVenueKey(dance),
    eventId: getRegistrationDanceEventId(dance),
    academyName: dance.academy_name,
    baseAmount,
    currency,
    discountAmount: 0,
    discountRate: 0,
    isCourtesy: false,
    pricingPosition: 0,
    pricingType: isInternational ? "international" : "mexico",
    amount: baseAmount,
  };
}

function buildRegistrationInscriptionLines(dances, { isInternational = false, priceAt = Date.now() } = {}) {
  return dances
    .map((dance) => serializeRegistrationInscriptionLine(dance, { isInternational, priceAt }))
    .sort((firstLine, secondLine) => {
      const amountDifference = isInternational
        ? firstLine.baseAmount - secondLine.baseAmount
        : secondLine.baseAmount - firstLine.baseAmount;

      if (amountDifference !== 0) {
        return amountDifference;
      }

      return firstLine.title.localeCompare(secondLine.title, "es");
    })
    .map((line, index) => {
      const pricingPosition = index + 1;
      const isCourtesy = isInternational && pricingPosition <= 2;
      const discountRate = isCourtesy ? 1 : pricingPosition % 2 === 0 ? 0.5 : 0;
      const discountAmount = Math.round(line.baseAmount * discountRate);

      return {
        ...line,
        discountAmount,
        discountRate,
        isCourtesy,
        pricingPosition,
        pricingType: isCourtesy ? "international_courtesy" : line.pricingType,
        amount: line.baseAmount - discountAmount,
      };
    });
}

function getRegistrationInscriptionAmount(dance, { isInternational = false, priceAt = Date.now() } = {}) {
  const priceTable = isInternational ? registrationInternationalInscriptionPrices : registrationInscriptionPrices;
  const priceKey = getRegistrationInscriptionPriceKey(dance);

  if (priceKey === "releve" && isRegistrationReleveHotPresaleActive(priceAt)) {
    return getRegistrationReleveHotPresaleAmount(isInternational);
  }

  const presaleEndsAt = getRegistrationInscriptionPresaleEndsAt(dance, priceKey);
  const prices = priceAt < presaleEndsAt
    ? priceTable.presale
    : priceTable.normal;

  return prices[priceKey] ?? prices.grupo;
}

function getRegistrationInscriptionPresaleEndsAt(dance, priceKey) {
  const eventId = getRegistrationDanceEventId(dance);
  if (eventId === "cdmx-2027") {
    return registrationCdmx2027InscriptionPresaleEndsAt;
  }
  if (eventId === "orizaba-2027") {
    return registrationOrizabaInscriptionPresaleEndsAt;
  }
  if (priceKey === "releve") {
    return registrationRelevePresaleEndsAt;
  }

  return registrationInscriptionPresaleEndsAt;
}

function isRegistrationReleveHotPresaleActive(now = Date.now()) {
  return now >= registrationReleveHotPresaleStartsAt && now < registrationReleveHotPresaleEndsAt;
}

function getRegistrationReleveHotPresaleAmount(isInternational = false) {
  const priceTable = isInternational ? registrationInternationalInscriptionPrices : registrationInscriptionPrices;
  return Math.round(priceTable.presale.releve * (1 - registrationReleveHotPresaleDiscountRate));
}

function getRegistrationInscriptionCurrency(isInternational = false) {
  return isInternational ? registrationInscriptionCurrencies.international : registrationInscriptionCurrencies.mexico;
}

function getRegistrationInscriptionPriceKey(dance) {
  if (isRegistrationReleveDance(dance)) {
    return "releve";
  }

  const categoryPriceKeys = {
    duo: "duo",
    duo_2_aparatos: "duo",
    dupla_1_aparato: "duo",
    grupo: "grupo",
    solo: "solo",
    terna_1_aparato: "trio",
    trio: "trio",
    trio_3_aparatos: "trio",
  };

  return categoryPriceKeys[dance.category] ?? "grupo";
}

function isRegistrationReleveDance(dance) {
  return Boolean(Number(dance.is_releve || 0)) || dance.isReleve === true;
}

function buildRegistrationInscriptionReference(curp, venue, { academyId = "", isInternational = false } = {}) {
  const venueCode = String(venue || "sede").toUpperCase();

  if (isInternational) {
    return `LEV-${venueCode}-INT-${getRegistrationInternationalPaymentCode(curp, academyId, venue)}`;
  }

  return `LEV-${venueCode}-${curp.slice(0, 4)}-${curp.slice(-4)}`;
}

function getRegistrationBuyerPhoneContact(body) {
  const countryCode = normalizePhoneCountryCode(
    optionalString(body.buyerPhoneCountryCode ?? body.phoneCountryCode ?? body.countryCode),
  );
  const explicitPhone = normalizePhoneNumber(optionalString(body.buyerPhone));
  const countryDigits = countryCode.replace(/\D/g, "");
  let number = normalizePhoneNumber(optionalString(body.buyerPhoneNumber ?? body.phoneNumber ?? body.phone));

  if (!number && explicitPhone) {
    number = explicitPhone.startsWith(countryDigits) ? explicitPhone.slice(countryDigits.length) : explicitPhone;
  }

  if (!number) {
    throwHttpError("invalid_buyer_phone", "Ingresa un número de WhatsApp para avisos de pago", 400);
  }

  const phoneDigits = `${countryDigits}${number}`;

  if (number.length < 7 || phoneDigits.length < 8 || phoneDigits.length > 15) {
    throwHttpError("invalid_buyer_phone", "Ingresa un número de WhatsApp válido", 400);
  }

  return {
    countryCode,
    number,
    phone: `${countryCode}${number}`,
  };
}

function getRegistrationShopBuyerContact(body) {
  const name = optionalString(body.buyerName ?? body.name ?? body.buyerFullName);
  const email = optionalEmail(body.buyerEmail ?? body.email);

  if (!name) {
    throwHttpError("invalid_buyer_name", "Ingresa el nombre del titular o responsable.", 400);
  }

  if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
    throwHttpError("invalid_buyer_email", "Ingresa un correo válido.", 400);
  }

  return {
    email,
    name,
  };
}

async function createRegistrationAcademy(db, {
  academyId,
  academyName,
  academyOriginCountry,
  academyOriginState,
  academyOriginType,
  contactName,
  email,
  phone,
}) {
  // Older databases still require venue on INSERT; schema preparation preserves that column.
  const { results = [] } = await db.prepare("PRAGMA table_info(registration_academies)").all();
  const hasLegacyVenueColumn = results.some((column) => column.name === "venue");

  if (hasLegacyVenueColumn) {
    await db
      .prepare(
        `
          INSERT INTO registration_academies (
            id,
            name,
            venue,
            contact_name,
            email,
            phone,
            origin_type,
            origin_state,
            origin_country
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
      )
      .bind(
        academyId,
        academyName,
        defaultRegistrationEventVenue,
        contactName,
        email,
        phone || null,
        academyOriginType,
        academyOriginState,
        academyOriginCountry,
      )
      .run();
    return;
  }

  await db
    .prepare(
      `
        INSERT INTO registration_academies (
          id,
          name,
          contact_name,
          email,
          phone,
          origin_type,
          origin_state,
          origin_country
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `,
    )
    .bind(academyId, academyName, contactName, email, phone || null, academyOriginType, academyOriginState, academyOriginCountry)
    .run();
}

function normalizePhoneCountryCode(value) {
  const digits = String(value || "").replace(/\D/g, "");
  return digits ? `+${digits.slice(0, 4)}` : "+52";
}

function normalizePhoneNumber(value) {
  return String(value || "").replace(/\D/g, "").slice(0, 15);
}

function serializeRegistrationInscriptionOrder(order, { includeInternalNotes = false } = {}) {
  const lineItems = parseRegistrationOrderLineItems(order.line_items_json);
  const currency = getRegistrationOrderCurrency(lineItems);
  const isInternational = currency === registrationInscriptionCurrencies.international;
  const isReleve = String(order.curp || "").startsWith("RELEVE:");
  const eventId = getRegistrationDanceEventId(order);
  const venueKey = getRegistrationDanceVenueKey(order);

  return {
    orderType: "registration",
    id: order.id,
    curp: order.curp,
    participantName: order.participant_name,
    academyId: order.academy_id,
    academyName: order.academy_name,
    venue: venueKey,
    eventId,
    reference: order.reference,
    paymentReference: isReleve ? order.reference : buildRegistrationInscriptionPaymentReference(order.curp, {
      academyId: order.academy_id,
      isInternational,
      orderReference: order.reference,
      venue: venueKey,
    }),
    amount: Number(order.amount || 0),
    paidAmount: Number(order.paid_amount || 0),
    currency,
    status: order.status,
    paymentMethod: order.payment_method,
    lineItems,
    buyerName: order.buyer_name,
    buyerEmail: order.buyer_email,
    buyerPhoneCountryCode: order.buyer_phone_country_code,
    buyerPhoneNumber: order.buyer_phone_number,
    buyerPhone: order.buyer_phone,
    ...(includeInternalNotes ? { notes: order.notes } : {}),
    paidAt: order.paid_at,
    reviewedBy: order.reviewed_by,
    reviewedAt: order.reviewed_at,
    rejectionReason: order.rejection_reason,
    rejectionMessage: order.rejection_message,
    createdAt: order.created_at,
    updatedAt: order.updated_at,
  };
}

function serializeRegistrationShopOrder(order, { includeInternalNotes = false } = {}) {
  const lineItems = parseRegistrationOrderLineItems(order.line_items_json);
  const eventId = getRegistrationDanceEventId(order);

  return {
    orderType: "shop",
    id: order.id,
    curp: order.curp,
    participantName: order.participant_name,
    academyId: order.academy_id,
    academyName: order.academy_name,
    venue: getRegistrationDanceVenueKey(order),
    eventId,
    reference: order.reference,
    accessToken: order.access_token,
    paymentReference: buildRegistrationShopPaymentReference(order),
    amount: Number(order.amount || 0),
    paidAmount: Number(order.paid_amount || 0),
    currency: getRegistrationOrderCurrency(lineItems),
    status: order.status,
    paymentMethod: order.payment_method,
    lineItems,
    buyerName: order.buyer_name,
    buyerEmail: order.buyer_email,
    buyerPhoneCountryCode: order.buyer_phone_country_code,
    buyerPhoneNumber: order.buyer_phone_number,
    buyerPhone: order.buyer_phone,
    discountCode: order.discount_code,
    discountAmount: Number(order.discount_amount || 0),
    ...(includeInternalNotes ? { notes: order.notes } : {}),
    paidAt: order.paid_at,
    reviewedBy: order.reviewed_by,
    reviewedAt: order.reviewed_at,
    rejectionReason: order.rejection_reason,
    rejectionMessage: order.rejection_message,
    createdAt: order.created_at,
    updatedAt: order.updated_at,
  };
}

async function serializeRegistrationInscriptionOrderWithProof(db, order, options) {
  return {
    ...serializeRegistrationInscriptionOrder(order, options),
    proof: await getLatestRegistrationPaymentProof(db, order.id),
    tickets: await getRegistrationEventTicketsForSource(db, "registration", order.id),
  };
}

function serializeRegistrationInscriptionOrderWithJoinedProof(order, tickets, options) {
  return {
    ...serializeRegistrationInscriptionOrder(order, options),
    proof: serializeJoinedRegistrationPaymentProof(order),
    tickets,
  };
}

async function serializeRegistrationShopOrderWithProof(db, order, options) {
  return {
    ...serializeRegistrationShopOrder(order, options),
    proof: await getLatestRegistrationShopPaymentProof(db, order.id),
    tickets: await getRegistrationEventTicketsForSource(db, "shop", order.id),
  };
}

async function serializePublicRegistrationShopOrderWithProof(db, order) {
  const proof = await getLatestRegistrationShopPaymentProof(db, order.id);
  const serialized = serializeRegistrationShopOrder(order);
  const isCurrentTicketOrder = serialized.eventId !== ticketEvent.eventId
    && serialized.lineItems.some(isRegistrationShopTicketPaymentLineItem);

  return {
    ...serialized,
    ...(isCurrentTicketOrder ? { participantName: order.buyer_name, academyId: null, academyName: "" } : {}),
    proof: proof
      ? {
          id: proof.id,
          fileName: proof.fileName,
          contentType: proof.contentType,
          fileSize: proof.fileSize,
          status: proof.status,
          uploadedAt: proof.uploadedAt,
        }
      : null,
    tickets: await getRegistrationEventTicketsForSource(db, "shop", order.id),
  };
}

function serializeRegistrationShopOrderWithJoinedProof(order, tickets, options) {
  return {
    ...serializeRegistrationShopOrder(order, options),
    proof: serializeJoinedRegistrationPaymentProof(order),
    tickets,
  };
}

async function serializeRegistrationAdminOrderDetail(db, orderType, order) {
  const serializedOrder = orderType === "shop"
    ? await serializeRegistrationShopOrderWithProof(db, order, { includeInternalNotes: true })
    : await serializeRegistrationInscriptionOrderWithProof(db, order, { includeInternalNotes: true });

  return {
    ...serializedOrder,
    participantTickets: await getRegistrationEventTicketsForCurp(db, order.curp, serializedOrder.eventId),
  };
}

function serializeRegistrationEventTicket(ticket) {
  return {
    id: ticket.id,
    eventId: ticket.event_id,
    sourceOrderType: ticket.source_order_type,
    sourceOrderId: ticket.source_order_id,
    ticketCode: ticket.ticket_code,
    ticketNumber: Number(ticket.ticket_number || 0),
    ticketLabel: ticket.ticket_label,
    holderName: ticket.holder_name,
    qrPayload: ticket.qr_payload,
    status: ticket.status,
    usedAt: ticket.used_at,
    usedBy: ticket.used_by,
    createdAt: ticket.created_at,
    updatedAt: ticket.updated_at,
  };
}

function serializeRegistrationScannerDevice(device) {
  return {
    id: device.id,
    name: device.name,
    status: device.status,
    activatedAt: device.activated_at,
    lastSeenAt: device.last_seen_at,
    lastScanAt: device.last_scan_at,
  };
}

async function getLatestRegistrationPaymentProof(db, orderId) {
  try {
    const proof = await db
      .prepare(
        `
          SELECT *
          FROM registration_inscription_payment_proofs
          WHERE order_id = ?
          ORDER BY uploaded_at DESC, created_at DESC, rowid DESC
          LIMIT 1
        `,
      )
      .bind(orderId)
      .first();

    return proof ? serializeRegistrationPaymentProof(proof) : null;
  } catch (error) {
    if (isMissingRegistrationPaymentProofsTable(error)) {
      return null;
    }

    throw error;
  }
}

async function getLatestRegistrationShopPaymentProof(db, orderId) {
  try {
    const proof = await db
      .prepare(
        `
          SELECT *
          FROM registration_shop_payment_proofs
          WHERE order_id = ?
          ORDER BY uploaded_at DESC, created_at DESC, rowid DESC
          LIMIT 1
        `,
      )
      .bind(orderId)
      .first();

    return proof ? serializeRegistrationPaymentProof(proof) : null;
  } catch (error) {
    if (isMissingRegistrationShopPaymentProofsTable(error)) {
      return null;
    }

    throw error;
  }
}

function serializeRegistrationPaymentProof(proof) {
  return {
    id: proof.id,
    fileName: proof.file_name,
    contentType: proof.content_type,
    fileSize: Number(proof.file_size || 0),
    dataUrl: proof.data_url,
    status: proof.status,
    uploadedAt: proof.uploaded_at,
  };
}

function serializeJoinedRegistrationPaymentProof(row) {
  if (!row.proof_id) {
    return null;
  }

  return {
    id: row.proof_id,
    fileName: row.proof_file_name,
    contentType: row.proof_content_type,
    fileSize: Number(row.proof_file_size || 0),
    dataUrl: row.proof_data_url,
    status: row.proof_status,
    uploadedAt: row.proof_uploaded_at,
  };
}

function serializePublicRegistrationInscriptionLookup(lookup) {
  const { academyId, order, ...publicLookup } = lookup;

  return {
    ...publicLookup,
    order: order ? serializePublicRegistrationInscriptionOrder(order) : null,
  };
}

function serializePublicRegistrationInscriptionPaymentLookup(lookup) {
  return {
    curp: lookup.curp,
    participantName: lookup.participantName,
    academyName: lookup.academyName,
    venue: lookup.venue,
    eventId: lookup.eventId,
    reference: lookup.reference,
    paymentReference: lookup.paymentReference || buildRegistrationInscriptionPaymentReference(lookup.curp),
    currency: lookup.currency || getRegistrationInscriptionCurrency(lookup.pricingMode === "international"),
    pricingMode: lookup.pricingMode || "mexico",
    registrations: [],
    lines: lookup.lines.map((line, index) => ({
      ...line,
      id: `concepto-${index + 1}`,
    })),
    mediaLines: lookup.mediaLines || lookup.lines,
    orderSnapshotOnly: Boolean(lookup.orderSnapshotOnly),
    acquisitionClosed: Boolean(lookup.acquisitionClosed),
    subtotal: lookup.subtotal,
    order: lookup.order ? serializePublicRegistrationInscriptionPaymentOrder(lookup.order) : null,
  };
}

function serializePublicRegistrationInscriptionOrder(order) {
  const { academyId, notes, ...publicOrder } = order;
  return publicOrder;
}

function serializePublicRegistrationInscriptionPaymentOrder(order) {
  return {
    id: order.id,
    curp: order.curp,
    participantName: order.participantName,
    academyName: order.academyName,
    venue: order.venue,
    eventId: order.eventId,
    reference: order.reference,
    paymentReference: order.paymentReference || buildRegistrationInscriptionPaymentReference(order.curp),
    amount: order.amount,
    lineItems: (order.lineItems || []).map((line, index) => ({ ...line, id: `concepto-${index + 1}` })),
    paidAmount: order.paidAmount,
    currency: order.currency || getRegistrationOrderCurrency(order.lineItems),
    status: order.status,
    paymentMethod: order.paymentMethod,
    buyerPhoneCountryCode: order.buyerPhoneCountryCode,
    buyerPhoneNumber: order.buyerPhoneNumber,
    buyerPhone: order.buyerPhone,
    paidAt: order.paidAt,
    reviewedAt: order.reviewedAt,
    rejectionMessage: order.rejectionMessage,
    proof: order.proof ?? null,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  };
}

function parseRegistrationOrderLineItems(value) {
  try {
    const parsed = JSON.parse(value || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function getRegistrationOrderCurrency(lineItems = []) {
  const currency = lineItems.find((lineItem) => lineItem?.currency)?.currency;

  return currency || registrationInscriptionCurrencies.mexico;
}

function isMissingRegistrationInscriptionOrdersTable(error) {
  return String(error?.message || error).includes("registration_inscription_orders");
}

function isMissingRegistrationShopOrdersTable(error) {
  return String(error?.message || error).includes("registration_shop_orders");
}

function isMissingRegistrationDancesTable(error) {
  return String(error?.message || error).includes("registration_dances");
}

function isMissingRegistrationInscriptionOrderReviewColumns(error) {
  const message = String(error?.message || error);
  return ["reviewed_by", "reviewed_at", "rejection_reason", "rejection_message"].some((column) => message.includes(column));
}

function isMissingRegistrationEventTicketsTable(error) {
  return String(error?.message || error).includes("registration_event_tickets");
}

function isMissingRegistrationPaymentProofsTable(error) {
  return String(error?.message || error).includes("registration_inscription_payment_proofs");
}

function isMissingRegistrationShopPaymentProofsTable(error) {
  return String(error?.message || error).includes("registration_shop_payment_proofs");
}

function isMissingRegistrationMusicUploadsTable(error) {
  return String(error?.message || error).includes("registration_music_uploads");
}

function serializeRegistrationMusicUpload(upload, { metadataOnly = false } = {}) {
  const storageProvider = upload.storage_provider || (upload.drive_file_id ? "google_drive" : "d1");
  const parsedDuration = Number(upload.duration_seconds);
  const metadata = {
    id: upload.id,
    danceId: upload.dance_id,
    fileName: upload.file_name,
    contentType: upload.content_type,
    fileSize: Number(upload.file_size || 0),
    durationSeconds: Number.isFinite(parsedDuration) && parsedDuration > 0 ? parsedDuration : null,
    storageProvider,
    uploadedAt: upload.uploaded_at,
  };

  return metadataOnly ? metadata : {
    ...metadata,
    dataUrl: upload.data_url || null,
    driveFileId: null,
    driveUrl: null,
  };
}

async function storeRegistrationMusicUpload({ dance, env, musicUpload, session }) {
  const driveConfig = getRegistrationMusicDriveConfig(env);

  if (!driveConfig) {
    return {
      dataUrl: musicUpload.dataUrl,
      driveFileId: null,
      driveWebContentLink: null,
      driveWebViewLink: null,
      storageProvider: "d1",
    };
  }

  const driveFile = await uploadRegistrationMusicToGoogleDrive({
    config: driveConfig,
    dance,
    musicUpload,
    session,
  });

  return {
    dataUrl: "",
    driveFileId: driveFile.id,
    driveWebContentLink: driveFile.webContentLink || null,
    driveWebViewLink: driveFile.webViewLink || null,
    storageProvider: "google_drive",
  };
}

function getParticipantMediaStorage(env, options = {}) {
  if (!hasParticipantPhotoDriveConfig(env)) return getParticipantLegacyMediaStorage(env, options);
  return getParticipantMediaStorageRouter({
    photoConfigured: true,
    getLegacyStore: () => getParticipantLegacyMediaStorage(env, options),
    getPhotoStore: () => getParticipantDriveStorage({
      db: env.DB,
      getConfig: () => getParticipantPhotoDriveConfig(env),
      getAccessToken: (config, { signal } = {}) => getGoogleDriveAccessToken(config, {
        authFailureCode: "portal_drive_auth_failed",
        authFailureMessage: "No pudimos comprobar el acceso al Drive de fotografías.",
        signal,
      }),
      expectedEmail: env.PARTICIPANT_PHOTO_DRIVE_ACCOUNT_EMAIL,
      ...options,
    }),
  });
}

function getParticipantLegacyMediaStorage(env, options = {}) {
  return getParticipantDriveStorage({
    db: env.DB,
    getConfig: () => getRegistrationDriveAuthConfig(env),
    getAccessToken: (config, { signal } = {}) => getGoogleDriveAccessToken(config, {
      authFailureCode: "portal_drive_auth_failed",
      authFailureMessage: "No pudimos comprobar el acceso a Drive.",
      signal,
    }),
    expectedEmail: env.PARTICIPANT_MEDIA_DRIVE_ACCOUNT_EMAIL,
    ...options,
  });
}

function getParticipantPhotoDiscovery(env) {
  const dedicatedPhotos = hasParticipantPhotoDriveConfig(env);
  return getParticipantDriveDiscovery({
    getConfig: () => dedicatedPhotos ? getParticipantPhotoDriveConfig(env) : getRegistrationDriveAuthConfig(env),
    getAccessToken: (config, { signal } = {}) => getGoogleDriveAccessToken(config, {
      authFailureCode: 'portal_drive_auth_failed', authFailureMessage: 'No pudimos comprobar el acceso a Drive.', signal,
    }),
    expectedEmail: dedicatedPhotos ? env.PARTICIPANT_PHOTO_DRIVE_ACCOUNT_EMAIL : env.PARTICIPANT_MEDIA_DRIVE_ACCOUNT_EMAIL,
    ...(dedicatedPhotos ? { layout: "presentation_number" } : {}),
  });
}

function getRegistrationMusicDriveConfig(env) {
  const folderId = optionalString(env.REGISTRATION_MUSIC_DRIVE_FOLDER_ID || env.GOOGLE_DRIVE_MUSIC_FOLDER_ID);
  const authConfig = getRegistrationDriveAuthConfig(env);
  if (!folderId && !authConfig) return null;
  if (!folderId || !authConfig) {
    throwHttpError("registration_music_drive_not_configured", "Faltan variables de Google Drive para subir música.", 500);
  }
  return { ...authConfig, folderId };
}

// The legacy authorization is retained for music, PDFs and historical assets.
// New photos use their own optional configuration without replacing these keys.
function getRegistrationDriveAuthConfig(env) {
  const oauthClientId = optionalString(env.GOOGLE_DRIVE_OAUTH_CLIENT_ID || env.GMAIL_OAUTH_CLIENT_ID);
  const oauthClientSecret = optionalString(env.GOOGLE_DRIVE_OAUTH_CLIENT_SECRET || env.GMAIL_OAUTH_CLIENT_SECRET);
  const oauthRefreshToken = optionalString(env.GOOGLE_DRIVE_OAUTH_REFRESH_TOKEN);
  const hasAnyDriveOauthConfig = Boolean(
    optionalString(env.GOOGLE_DRIVE_OAUTH_CLIENT_ID) ||
      optionalString(env.GOOGLE_DRIVE_OAUTH_CLIENT_SECRET) ||
      oauthRefreshToken,
  );
  const clientEmail = optionalString(env.GOOGLE_DRIVE_CLIENT_EMAIL);
  const privateKey = optionalString(env.GOOGLE_DRIVE_PRIVATE_KEY);
  const hasAnyDriveConfig = Boolean(hasAnyDriveOauthConfig || clientEmail || privateKey);

  if (!hasAnyDriveConfig) {
    return null;
  }

  if (hasAnyDriveOauthConfig) {
    if (!oauthClientId || !oauthClientSecret || !oauthRefreshToken) {
      throwHttpError(
        "registration_music_drive_not_configured",
        "Faltan variables de Google Drive OAuth para subir música.",
        500,
      );
    }

    return {
      authType: "oauth_refresh_token",
      clientId: oauthClientId,
      clientSecret: oauthClientSecret,
      refreshToken: oauthRefreshToken,
    };
  }

  if (!clientEmail || !privateKey) {
    throwHttpError(
      "registration_music_drive_not_configured",
      "Faltan variables de Google Drive para subir música.",
      500,
    );
  }

  return {
    authType: "service_account",
    clientEmail,
    privateKey,
  };
}

async function uploadRegistrationMusicToGoogleDrive({ config, dance, musicUpload, session }) {
  const accessToken = await getGoogleDriveAccessToken(config);
  const fileBytes = dataUrlToUint8Array(musicUpload.dataUrl, musicUpload.contentType);
  const uploadUrl = new URL("https://www.googleapis.com/upload/drive/v3/files");
  uploadUrl.searchParams.set("uploadType", "resumable");
  uploadUrl.searchParams.set("fields", "id,webViewLink,webContentLink");

  const metadata = {
    mimeType: musicUpload.contentType,
    name: buildRegistrationMusicDriveFileName({ dance, session }),
    parents: [config.folderId],
  };
  const startResponse = await fetch(uploadUrl.toString(), {
    body: JSON.stringify(metadata),
    headers: {
      authorization: `Bearer ${accessToken}`,
      "content-type": "application/json; charset=UTF-8",
      "x-upload-content-length": String(fileBytes.byteLength),
      "x-upload-content-type": musicUpload.contentType,
    },
    method: "POST",
  });

  if (!startResponse.ok) {
    const detail = await startResponse.text().catch(() => "");
    console.warn("Google Drive music upload session failed", {
      detail,
      status: startResponse.status,
    });
    throwHttpError("registration_music_drive_upload_failed", "No pudimos iniciar la subida a Google Drive.", 502);
  }

  const resumableUrl = startResponse.headers.get("location");

  if (!resumableUrl) {
    throwHttpError("registration_music_drive_upload_failed", "Google Drive no devolvió URL de subida.", 502);
  }

  const uploadResponse = await fetch(resumableUrl, {
    body: fileBytes,
    headers: {
      "content-type": musicUpload.contentType,
    },
    method: "PUT",
  });

  if (!uploadResponse.ok) {
    const detail = await uploadResponse.text().catch(() => "");
    console.warn("Google Drive music upload failed", {
      detail,
      status: uploadResponse.status,
    });
    throwHttpError("registration_music_drive_upload_failed", "No pudimos subir la música a Google Drive.", 502);
  }

  const payload = await uploadResponse.json().catch(() => ({}));

  if (!payload.id) {
    throwHttpError("registration_music_drive_upload_failed", "Google Drive no devolvió el archivo creado.", 502);
  }

  return payload;
}

async function getGoogleDriveAccessToken(config, {
  authFailureCode = "registration_music_drive_auth_failed",
  authFailureMessage = "No pudimos autenticar Google Drive.",
  signal,
} = {}) {
  if (config.authType === "oauth_refresh_token") {
    return getGoogleOAuthAccessToken({
      authFailureCode,
      authFailureMessage,
      config,
      signal,
    });
  }

  return getGoogleAccessToken({
    authFailureCode,
    authFailureMessage,
    config,
    scope: registrationGoogleDriveScope,
    signal,
  });
}

async function getGoogleOAuthAccessToken({ authFailureCode, authFailureMessage, config, signal }) {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    body: new URLSearchParams({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      grant_type: "refresh_token",
      refresh_token: config.refreshToken,
    }),
    headers: {
      "content-type": "application/x-www-form-urlencoded",
    },
    method: "POST",
    redirect: "manual",
    signal,
  });

  if (!response.ok) {
    console.warn("Google OAuth auth failed", {
      status: response.status,
    });
    throwHttpError(authFailureCode, authFailureMessage, 502);
  }

  const payload = await response.json().catch(() => ({}));

  if (!payload.access_token) {
    throwHttpError(authFailureCode, "Google no devolvió token de acceso.", 502);
  }

  return payload.access_token;
}

async function getGoogleAccessToken({ authFailureCode, authFailureMessage, config, scope, subject = "", signal }) {
  const assertion = await createGoogleServiceAccountAssertion({ config, scope, subject });
  const response = await fetch("https://oauth2.googleapis.com/token", {
    body: new URLSearchParams({
      assertion,
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
    }),
    headers: {
      "content-type": "application/x-www-form-urlencoded",
    },
    method: "POST",
    redirect: "manual",
    signal,
  });

  if (!response.ok) {
    console.warn("Google auth failed", {
      scope,
      status: response.status,
      subject: subject || null,
    });
    throwHttpError(authFailureCode, authFailureMessage, 502);
  }

  const payload = await response.json().catch(() => ({}));

  if (!payload.access_token) {
    throwHttpError(authFailureCode, "Google no devolvió token de acceso.", 502);
  }

  return payload.access_token;
}

async function createGoogleServiceAccountAssertion({ config, scope, subject = "" }) {
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    aud: "https://oauth2.googleapis.com/token",
    exp: now + 3600,
    iat: now,
    iss: config.clientEmail,
    scope,
  };

  if (subject) {
    payload.sub = subject;
  }

  const unsignedToken = [
    base64UrlEncodeJson({ alg: "RS256", typ: "JWT" }),
    base64UrlEncodeJson(payload),
  ].join(".");
  const privateKey = await importGoogleServiceAccountPrivateKey(config.privateKey);
  const signature = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    privateKey,
    new TextEncoder().encode(unsignedToken),
  );

  return `${unsignedToken}.${base64UrlEncodeBytes(new Uint8Array(signature))}`;
}

async function importGoogleServiceAccountPrivateKey(privateKey) {
  const normalizedPrivateKey = privateKey
    .replace(/\\n/g, "\n")
    .replace(/-----BEGIN PRIVATE KEY-----/g, "")
    .replace(/-----END PRIVATE KEY-----/g, "")
    .replace(/\s+/g, "");

  return crypto.subtle.importKey(
    "pkcs8",
    base64ToUint8Array(normalizedPrivateKey),
    {
      hash: "SHA-256",
      name: "RSASSA-PKCS1-v1_5",
    },
    false,
    ["sign"],
  );
}

function buildRegistrationMusicDriveFileName({ dance, session }) {
  const modalityAndGenre = [
    getRegistrationDriveOptionLabel(registrationDriveGenreLabels, dance.genre),
    getRegistrationDriveSubgenreLabel(dance),
  ]
    .filter(Boolean)
    .join(" ");
  const division = getRegistrationMusicDriveDivision(dance);
  const parts = [
    dance.title,
    session.academy.name,
    modalityAndGenre,
    getRegistrationDriveOptionLabel(registrationDriveCategoryLabels, dance.category),
    registrationDriveDivisionLabels[division] || "Sin division",
  ].map(sanitizeRegistrationDriveFileNamePart);
  const name = parts.filter(Boolean).join(" - ");

  return `${name || "Levitate musica"}.mp3`;
}

function getRegistrationDriveSubgenreLabel(dance) {
  if (dance.subgenre === "open_otro" && dance.subgenreDetail) {
    return `OPEN ${dance.subgenreDetail}`;
  }

  if (dance.subgenre === "open_otro" && dance.subgenre_detail) {
    return `OPEN ${dance.subgenre_detail}`;
  }

  return getRegistrationDriveOptionLabel(registrationDriveSubgenreLabels, dance.subgenre);
}

function getRegistrationMusicDriveDivision(dance) {
  if (isRegistrationReleveDance(dance)) {
    return "releve";
  }

  const participants = Array.isArray(dance.participants)
    ? dance.participants.filter((participant) => Boolean(participant.division))
    : [];

  if (participants.length === 0) {
    return "";
  }

  const participantsByAge = [...participants].sort(compareRegistrationDriveParticipantsByAge);
  if (dance.category === "grupo") {
    return getRegistrationDriveGroupDivision(participantsByAge);
  }

  return normalizeRegistrationDriveDivision(participantsByAge[0]?.division || "");
}

function assertRegistrationMusicDurationAllowed(dance, durationSeconds) {
  const division = getRegistrationMusicDriveDivision(dance);
  const limit = registrationMusicDurationLimitsByDivision[division];

  if (!limit) {
    throwHttpError(
      "registration_music_duration_division_missing",
      "No pudimos determinar la división de la coreografía para validar el tiempo del reglamento.",
      400,
    );
  }

  const checkedDurationSeconds = Math.max(0, Math.round(Number(durationSeconds) || 0));
  const overageSeconds = Math.max(0, checkedDurationSeconds - limit.maximumSeconds);

  if (overageSeconds >= registrationMusicDurationGraceSeconds + 1) {
    const allowedRange = `${formatRegistrationMusicDuration(limit.minimumSeconds)} a ${formatRegistrationMusicDuration(limit.maximumSeconds)}`;

    throwHttpError(
      "registration_music_duration_exceeded",
      `No es posible recibir el archivo porque excede por ${overageSeconds} segundos el tiempo permitido (${allowedRange}).`,
      400,
    );
  }
}

function formatRegistrationMusicDuration(seconds) {
  const safeSeconds = Math.max(0, Math.round(Number(seconds) || 0));
  const minutes = Math.floor(safeSeconds / 60);
  const remainingSeconds = safeSeconds % 60;

  return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
}

function compareRegistrationDriveParticipantsByAge(left, right) {
  const leftAge = typeof left.age === "number" ? left.age : getRegistrationDriveDivisionFallbackAge(left.division);
  const rightAge = typeof right.age === "number" ? right.age : getRegistrationDriveDivisionFallbackAge(right.division);

  if (rightAge !== leftAge) {
    return rightAge - leftAge;
  }

  return getRegistrationDriveDivisionRank(right.division) - getRegistrationDriveDivisionRank(left.division);
}

function getRegistrationDriveGroupDivision(participants) {
  const divisionCounts = participants.reduce((counts, participant) => {
    const division = normalizeRegistrationDriveDivision(participant.division);

    if (!division) {
      return counts;
    }

    counts.set(division, (counts.get(division) || 0) + 1);
    return counts;
  }, new Map());
  const divisionsByPrevalence = Array.from(divisionCounts.keys()).sort((left, right) => {
    const countDiff = (divisionCounts.get(right) || 0) - (divisionCounts.get(left) || 0);

    if (countDiff !== 0) {
      return countDiff;
    }

    return getRegistrationDriveDivisionRank(right) - getRegistrationDriveDivisionRank(left);
  });
  const predominantDivision = divisionsByPrevalence[0] || "";
  const predominantRank = getRegistrationDriveDivisionRank(predominantDivision);
  const higherDivisions = Array.from(divisionCounts.keys()).filter((division) => (
    getRegistrationDriveDivisionRank(division) > predominantRank
  ));
  const higherParticipantCount = higherDivisions.reduce((total, division) => total + (divisionCounts.get(division) || 0), 0);

  if (!predominantDivision || higherParticipantCount <= 1) {
    return predominantDivision;
  }

  const repeatedHigherDivision = higherDivisions
    .filter((division) => (divisionCounts.get(division) || 0) >= 2)
    .sort((left, right) => getRegistrationDriveDivisionRank(right) - getRegistrationDriveDivisionRank(left))[0];

  if (repeatedHigherDivision) {
    return repeatedHigherDivision;
  }

  return registrationDriveDivisionOrder[predominantRank + 1] || predominantDivision;
}

function getRegistrationDriveDivisionFallbackAge(division) {
  return {
    baby: 6,
    petite: 10,
    junior: 13,
    teen: 17,
    senior: 39,
    legacy: 40,
    releve: 100,
  }[normalizeRegistrationDriveDivision(division)] ?? -1;
}

function getRegistrationDriveDivisionRank(division) {
  const index = registrationDriveDivisionOrder.indexOf(normalizeRegistrationDriveDivision(division));
  return index === -1 ? 999 : index;
}

function normalizeRegistrationDriveDivision(division) {
  const value = String(division || "").trim();
  return registrationDriveLegacyDivisionMap[value] || value;
}

function getRegistrationDriveOptionLabel(labels, value) {
  const key = String(value || "").trim();
  return labels[key] || key.replace(/_/g, " ");
}

function sanitizeRegistrationDriveFileNamePart(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\\/:*?"<>|#%{}~&]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

function dataUrlToUint8Array(dataUrl, contentType) {
  const prefix = `data:${contentType};base64,`;

  if (!dataUrl.startsWith(prefix)) {
    throwHttpError("invalid_music_file", "La canción no coincide con el formato MP3", 400);
  }

  return base64ToUint8Array(dataUrl.slice(prefix.length));
}

function base64ToUint8Array(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return bytes;
}

function base64UrlEncodeJson(value) {
  return base64UrlEncodeBytes(new TextEncoder().encode(JSON.stringify(value)));
}

function base64UrlEncodeBytes(bytes) {
  let binary = "";
  const chunkSize = 0x8000;

  for (let index = 0; index < bytes.length; index += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunkSize));
  }

  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function serializeRegistrationStudentResource(resource) {
  return {
    id: resource.id,
    type: resource.resource_type,
    title: resource.title,
    url: resource.url,
    status: resource.status,
  };
}

function serializeRegistrationChoreographer(choreographer) {
  return {
    id: choreographer.id,
    fullName: choreographer.full_name,
    email: choreographer.email,
    phone: choreographer.phone,
    shirtSize: choreographer.shirt_size || "m",
    isReleveTeacher: Boolean(Number(choreographer.is_releve_teacher || 0)),
    createdAt: choreographer.created_at,
  };
}

function requireRegistrationEvent(value, fieldName = "eventId") {
  const eventId = requireString(value, fieldName);
  const event = registrationEvents[eventId];

  if (!Object.hasOwn(registrationEvents, eventId)) {
    throwHttpError("validation_error", `${fieldName} is invalid`, 400);
  }

  return { ...event, id: eventId };
}

function getRegistrationEventDefinition(eventId, venueKey = "") {
  const normalizedEventId = String(eventId || "").trim();
  if (normalizedEventId && registrationEvents[normalizedEventId]) {
    return { ...registrationEvents[normalizedEventId], id: normalizedEventId };
  }

  const match = Object.entries(registrationEvents)
    .find(([, event]) => event.venueKey === String(venueKey || "").trim());
  if (match) {
    return { ...match[1], id: match[0] };
  }

  throwHttpError("registration_event_missing", "No pudimos identificar la edición de esta inscripción.", 409);
}

function getRegistrationDanceEventId(dance) {
  const storedEventId = String(dance?.event_id || dance?.eventId || "").trim();

  if (storedEventId && registrationEvents[storedEventId]) {
    return storedEventId;
  }

  return legacyRegistrationEventIdByVenue[String(dance?.venue || "").trim()] || "";
}

function getRegistrationDanceVenueKey(dance) {
  const eventId = getRegistrationDanceEventId(dance);
  return registrationEvents[eventId]?.venueKey || String(dance?.venue || "").trim();
}

function isRegistrationEventCurrentOrFuture(eventId, now = Date.now()) {
  const event = registrationEvents[eventId];
  if (!event) return false;

  const dateParts = new Intl.DateTimeFormat("en-US", {
    day: "2-digit",
    month: "2-digit",
    timeZone: "America/Mexico_City",
    year: "numeric",
  }).formatToParts(new Date(now)).reduce((parts, part) => {
    if (part.type !== "literal") parts[part.type] = part.value;
    return parts;
  }, {});
  const currentDate = `${dateParts.year}-${dateParts.month}-${dateParts.day}`;

  return currentDate <= (event.endsOn || event.date);
}

function getRegistrationAgeAtDate(birthDate, referenceDate) {
  if (
    typeof birthDate !== "string"
    || typeof referenceDate !== "string"
    || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)
    || !/^\d{4}-\d{2}-\d{2}$/.test(referenceDate)
  ) {
    return null;
  }

  const born = new Date(`${birthDate}T00:00:00Z`);
  const eventDate = new Date(`${referenceDate}T00:00:00Z`);
  if (
    !Number.isFinite(born.getTime())
    || !Number.isFinite(eventDate.getTime())
    || born.toISOString().slice(0, 10) !== birthDate
    || eventDate.toISOString().slice(0, 10) !== referenceDate
    || born > eventDate
  ) {
    return null;
  }

  const [birthYear, birthMonth, birthDay] = birthDate.split("-").map(Number);
  const [eventYear, eventMonth, eventDay] = referenceDate.split("-").map(Number);
  const hasNotHadBirthday = eventMonth < birthMonth || (eventMonth === birthMonth && eventDay < birthDay);
  const age = eventYear - birthYear - Number(hasNotHadBirthday);

  return age >= 0 && age <= 120 ? age : null;
}

function getRegistrationDivisionFromAge(age) {
  if (age <= 6) return "baby";
  if (age <= 10) return "petite";
  if (age <= 13) return "junior";
  if (age <= 17) return "teen";
  if (age >= 40) return "legacy";
  return "senior";
}

function getRegistrationParticipantEventClassification(participant, eventId) {
  const event = registrationEvents[eventId];
  const birthDate = participant?.birth_date || participant?.birthDate;
  const age = event ? getRegistrationAgeAtDate(birthDate, event.date) : null;

  return age == null ? null : { age, division: getRegistrationDivisionFromAge(age) };
}

function classifyRegistrationParticipantForEvent(participant, eventId) {
  const classification = getRegistrationParticipantEventClassification(participant, eventId);
  return classification ? { ...participant, ...classification } : participant;
}

function requireRegistrationChoice(value, fieldName, allowedValues) {
  const text = requireString(value, fieldName);

  if (!allowedValues.has(text)) {
    throwHttpError("validation_error", `${fieldName} is invalid`, 400);
  }

  return text;
}

function optionalRegistrationChoice(value, allowedValues) {
  const text = optionalString(value);

  if (!text) {
    return "";
  }

  if (!allowedValues.has(text)) {
    throwHttpError("validation_error", "rejectionReason is invalid", 400);
  }

  return text;
}

function requireRegistrationSubgenre(genre, value) {
  const allowedValues = registrationSubgenresByGenre[genre];

  if (!allowedValues) {
    throwHttpError("validation_error", "genre is invalid", 400);
  }

  return requireRegistrationChoice(value, "subgenre", allowedValues);
}

function normalizeRegistrationSubgenreDetail(subgenre, value) {
  if (subgenre !== "open_otro") {
    return null;
  }

  const detail = optionalString(value).replace(/\s+/g, " ");

  if (!detail) {
    throwHttpError("missing_subgenre_detail", "Escribe qué aparato usarán en OPEN: Otro", 400);
  }

  if (detail.length > registrationCustomSubgenreMaxLength) {
    throwHttpError(
      "invalid_subgenre_detail",
      `El aparato de OPEN: Otro debe tener máximo ${registrationCustomSubgenreMaxLength} caracteres`,
      400,
    );
  }

  return detail;
}

function requireRegistrationCategory(genre, value) {
  const allowedValues = registrationCategoriesByGenre[genre];

  if (!allowedValues) {
    throwHttpError("validation_error", "genre is invalid", 400);
  }

  return requireRegistrationChoice(value, "category", allowedValues);
}

function requireRegistrationLevel(genre, value, division = "") {
  if (genre === "motion") {
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      throwHttpError("validation_error", "Motion no tiene niveles", 400);
    }

    return null;
  }

  if (normalizeRegistrationDriveDivision(division) === "baby") {
    return null;
  }

  return requireRegistrationChoice(value, "level", registrationLevels);
}

function getRegistrationPaymentProofInput(body) {
  const fileName = requireString(body.fileName, "fileName").slice(0, 140);
  const contentType = requireRegistrationChoice(body.contentType, "contentType", registrationPaymentProofContentTypes);
  const dataUrl = requireString(body.dataUrl, "dataUrl");
  const estimatedFileSize = estimateBase64DataUrlSize(dataUrl);
  const providedFileSize = optionalInteger(body.fileSize, "fileSize");
  const fileSize = providedFileSize || estimatedFileSize;

  if (!dataUrl.startsWith(`data:${contentType};base64,`)) {
    throwHttpError("invalid_payment_proof", "El comprobante no coincide con el tipo de archivo permitido", 400);
  }

  if (!Number.isInteger(fileSize) || fileSize <= 0 || fileSize > maxRegistrationPaymentProofBytes) {
    throwHttpError("payment_proof_too_large", "El comprobante debe pesar menos de 1.8 MB", 400);
  }

  if (estimatedFileSize > maxRegistrationPaymentProofBytes || dataUrl.length > maxRegistrationPaymentProofBytes * 1.45) {
    throwHttpError("payment_proof_too_large", "El comprobante debe pesar menos de 1.8 MB", 400);
  }

  return {
    contentType,
    dataUrl,
    fileName,
    fileSize,
  };
}

function getRegistrationMusicUploadInput(body) {
  const fileName = requireString(body.fileName, "fileName").slice(0, 180);
  const contentType = requireRegistrationChoice(body.contentType || "audio/mpeg", "contentType", registrationMusicUploadContentTypes);
  const dataUrl = requireString(body.dataUrl, "dataUrl");
  const estimatedFileSize = estimateBase64DataUrlSize(dataUrl);
  const providedFileSize = optionalInteger(body.fileSize, "fileSize");
  const fileSize = providedFileSize || estimatedFileSize;
  const durationSeconds = Number(body.durationSeconds);

  if (!fileName.toLowerCase().endsWith(".mp3")) {
    throwHttpError("invalid_music_file", "La canción debe estar en formato MP3", 400);
  }

  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
    throwHttpError("invalid_music_duration", "No pudimos verificar la duración del archivo de música", 400);
  }

  if (!dataUrl.startsWith(`data:${contentType};base64,`)) {
    throwHttpError("invalid_music_file", "La canción no coincide con el formato MP3", 400);
  }

  if (!Number.isInteger(fileSize) || fileSize <= 0 || fileSize > maxRegistrationMusicUploadBytes) {
    throwHttpError("music_file_too_large", "La canción debe pesar menos de 12 MB", 400);
  }

  if (estimatedFileSize > maxRegistrationMusicUploadBytes || dataUrl.length > maxRegistrationMusicUploadBytes * 1.45) {
    throwHttpError("music_file_too_large", "La canción debe pesar menos de 12 MB", 400);
  }

  return {
    contentType,
    dataUrl,
    durationSeconds,
    fileName,
    fileSize,
  };
}

function estimateBase64DataUrlSize(dataUrl) {
  const base64 = String(dataUrl).split(",")[1] || "";
  const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
  return Math.max(0, Math.floor((base64.length * 3) / 4) - padding);
}

function requireStringArray(value, fieldName) {
  if (!Array.isArray(value)) {
    throwHttpError("validation_error", `${fieldName} must be an array`, 400);
  }

  return [...new Set(value.map((item) => (typeof item === "string" ? item.trim() : "")).filter(Boolean))];
}

function optionalString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function optionalBoolean(value) {
  return value === true || value === 1 || value === "1" || value === "true" || value === "on";
}

function optionalEmail(value) {
  const email = optionalString(value);
  return email ? normalizeEmail(email) : "";
}

function optionalInteger(value, fieldName) {
  if (value === "" || value == null) {
    return null;
  }

  const number = Number(value);

  if (!Number.isInteger(number) || number < 0) {
    throwHttpError("validation_error", `${fieldName} must be a positive integer`, 400);
  }

  return number;
}

function normalizeUsername(value) {
  return value.trim().toLowerCase();
}

function normalizeEmail(value) {
  return value.trim().toLowerCase();
}

function normalizeCurp(value) {
  return value.trim().toUpperCase();
}

function normalizeRegistrationDocument(value) {
  return value.trim().toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 32);
}

function normalizeRegistrationLookupIdentifier(value) {
  const normalized = normalizeCurp(value);

  return normalized.length === 18 ? normalized : normalizeRegistrationDocument(value);
}

function assertRegistrationLookupIdentifier(value) {
  if (value.length === 18 || value.length >= 3) {
    return;
  }

  throwHttpError("invalid_registration_identifier", "Ingresa una CURP o número de documento válido", 400);
}

async function hashPassword(password) {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const iterations = 100000;
  const hash = await derivePasswordHash(password, salt, iterations);

  return `pbkdf2_sha256$${iterations}$${base64Url(salt)}$${base64Url(hash)}`;
}

async function verifyPassword(password, storedHash) {
  try {
    const [algorithm, rawIterations, rawSalt, rawHash] = String(storedHash || "").split("$");

    if (algorithm !== "pbkdf2_sha256" || !rawIterations || !rawSalt || !rawHash) {
      return false;
    }

    const iterations = Number(rawIterations);

    if (!Number.isInteger(iterations) || iterations <= 0) {
      return false;
    }

    const expectedHash = base64UrlToBytes(rawHash);
    const actualHash = await derivePasswordHash(password, base64UrlToBytes(rawSalt), iterations);

    return timingSafeEqual(actualHash, expectedHash);
  } catch {
    return false;
  }
}

async function derivePasswordHash(password, salt, iterations) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt,
      iterations,
    },
    key,
    256,
  );

  return new Uint8Array(bits);
}

function base64UrlToBytes(value) {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(value.length / 4) * 4, "=");
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return bytes;
}

function timingSafeEqual(left, right) {
  if (left.length !== right.length) {
    return false;
  }

  let result = 0;

  for (let index = 0; index < left.length; index += 1) {
    result |= left[index] ^ right[index];
  }

  return result === 0;
}

function isLocalRequest(request) {
  const host = new URL(request.url).host;
  return host.startsWith("localhost") || host.startsWith("127.0.0.1");
}

function buildRegistrationSessionCookie(request, token) {
  const isLocal = isLocalRequest(request);
  const secure = isLocal ? "" : "; Secure";
  return `${registrationSessionCookieName}=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${sessionMaxAgeSeconds}${secure}`;
}

function expireRegistrationSessionCookie(request) {
  const isLocal = isLocalRequest(request);
  const secure = isLocal ? "" : "; Secure";
  return `${registrationSessionCookieName}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0${secure}`;
}

function buildRegistrationStudentSessionCookie(request, token) {
  const isLocal = isLocalRequest(request);
  const secure = isLocal ? "" : "; Secure";
  return `${registrationStudentSessionCookieName}=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${sessionMaxAgeSeconds}${secure}`;
}

function expireRegistrationStudentSessionCookie(request) {
  const isLocal = isLocalRequest(request);
  const secure = isLocal ? "" : "; Secure";
  return `${registrationStudentSessionCookieName}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0${secure}`;
}

function sendRegistrationError(error) {
  if (isMissingRegistrationSchemaError(error)) {
    return sendJson(
      {
        error: {
          code: "registration_schema_missing",
          message: "No pudimos consultar el registro en este momento. Intenta nuevamente en unos minutos.",
        },
      },
      503,
    );
  }

  if (isUniqueConstraintError(error)) {
    return sendJson(
      {
        error: {
          code: "registration_duplicate",
          message: "Ese registro ya existe",
        },
      },
      409,
    );
  }

  return sendHttpError(error);
}

function isMissingRegistrationSchemaError(error) {
  return /no such table: registration_/i.test(String(error?.message || error));
}

function isUniqueConstraintError(error) {
  return /unique constraint failed/i.test(String(error?.message || error));
}

async function claimPassport({ db, token, participant, request }) {
  const passport = await getPassportByClaimToken(db, token);

  if (!passport) {
    throwHttpError("passport_token_not_found", "Pasaporte no encontrado", 404);
  }

  if (passport.status === "disabled") {
    throwHttpError("passport_disabled", "Este pasaporte está deshabilitado", 409);
  }

  if (passport.status === "claimed") {
    throwHttpError("passport_already_claimed", "Este pasaporte ya fue activado", 409);
  }

  const updateResult = await db
    .prepare(
      `
        UPDATE passports
        SET
          status = 'claimed',
          participant_name = ?,
          academy = ?,
          category = ?,
          contact = ?,
          claimed_at = datetime('now'),
          updated_at = datetime('now')
        WHERE id = ?
          AND status = 'available'
      `,
    )
    .bind(
      participant.name,
      participant.academy,
      participant.category || null,
      participant.contact || null,
      passport.id,
    )
    .run();

  if (!updateResult.meta?.changes) {
    throwHttpError("passport_already_claimed", "Este pasaporte ya fue activado", 409);
  }

  const sessionToken = await createPassportSession(db, passport.id, request);

  const state = await getPassportStateByPassportId(db, passport.id);
  return { sessionToken, state };
}

async function recoverPassport({ db, token, request }) {
  const passport = await getPassportByClaimToken(db, token);

  if (!passport) {
    throwHttpError("passport_token_not_found", "Pasaporte no encontrado", 404);
  }

  if (passport.status === "disabled") {
    throwHttpError("passport_disabled", "Este pasaporte está deshabilitado", 409);
  }

  if (passport.status === "available") {
    return { status: "available" };
  }

  const sessionToken = await createPassportSession(db, passport.id, request);
  const state = await getPassportStateByPassportId(db, passport.id);

  return {
    status: "claimed",
    sessionToken,
    state,
  };
}

async function getPassportByClaimToken(db, token) {
  const claimTokenHash = await hashToken(token);

  return db
    .prepare(
      `
        SELECT
          passports.*,
          passport_events.slug AS event_slug
        FROM passports
        INNER JOIN passport_events ON passport_events.id = passports.event_id
        WHERE passports.claim_token_hash = ?
        LIMIT 1
      `,
    )
    .bind(claimTokenHash)
    .first();
}

async function createPassportSession(db, passportId, request) {
  const sessionToken = createSessionToken();
  const sessionTokenHash = await hashToken(sessionToken);
  const userAgent = request.headers.get("user-agent");

  await db
    .prepare(
      `
        INSERT INTO passport_sessions (
          id,
          passport_id,
          session_token_hash,
          user_agent,
          expires_at
        )
        VALUES (?, ?, ?, ?, datetime('now', '+30 days'))
      `,
    )
    .bind(crypto.randomUUID(), passportId, sessionTokenHash, userAgent)
    .run();

  return sessionToken;
}

async function getPassportStateFromRequest({ db, request }) {
  const sessionToken = readCookie(request, passportSessionCookieName);

  if (!sessionToken) {
    throwHttpError("passport_session_missing", "Activa tu pasaporte para continuar", 401);
  }

  return getPassportStateBySessionToken(db, sessionToken);
}

async function getPassportStateBySessionToken(db, sessionToken) {
  const sessionTokenHash = await hashToken(sessionToken);
  const session = await db
    .prepare(
      `
        SELECT passport_id
        FROM passport_sessions
        WHERE session_token_hash = ?
          AND expires_at > datetime('now')
        LIMIT 1
      `,
    )
    .bind(sessionTokenHash)
    .first();

  if (!session) {
    throwHttpError("passport_session_invalid", "Tu sesión de pasaporte expiró o no existe", 401);
  }

  await db
    .prepare(
      `
        UPDATE passport_sessions
        SET last_seen_at = datetime('now')
        WHERE session_token_hash = ?
      `,
    )
    .bind(sessionTokenHash)
    .run();

  return getPassportStateByPassportId(db, session.passport_id);
}

async function scanStation({ db, request, eventSlug, stationSlug }) {
  const sessionToken = readCookie(request, passportSessionCookieName);

  if (!sessionToken) {
    throwHttpError("passport_session_missing", "Activa tu pasaporte para desbloquear sellos", 401);
  }

  const sessionTokenHash = await hashToken(sessionToken);
  const row = await db
    .prepare(
      `
        SELECT
          passport_sessions.passport_id,
          passports.event_id
        FROM passport_sessions
        INNER JOIN passports ON passports.id = passport_sessions.passport_id
        INNER JOIN passport_events ON passport_events.id = passports.event_id
        WHERE passport_sessions.session_token_hash = ?
          AND passport_sessions.expires_at > datetime('now')
          AND passport_events.slug = ?
        LIMIT 1
      `,
    )
    .bind(sessionTokenHash, eventSlug)
    .first();

  if (!row) {
    throwHttpError("passport_session_invalid", "Este pasaporte no corresponde a este evento", 401);
  }

  const station = await db
    .prepare(
      `
        SELECT passport_stations.*
        FROM passport_stations
        INNER JOIN passport_events ON passport_events.id = passport_stations.event_id
        WHERE passport_events.slug = ?
          AND passport_stations.slug = ?
        LIMIT 1
      `,
    )
    .bind(eventSlug, stationSlug)
    .first();

  if (!station) {
    throwHttpError("passport_station_not_found", "Estación no encontrada", 404);
  }

  await db
    .prepare(
      `
        INSERT OR IGNORE INTO station_scans (
          event_id,
          passport_id,
          station_id,
          metadata
        )
        VALUES (?, ?, ?, ?)
      `,
    )
    .bind(
      row.event_id,
      row.passport_id,
      station.id,
      JSON.stringify({
        userAgent: request.headers.get("user-agent"),
      }),
    )
    .run();

  const state = await getPassportStateByPassportId(db, row.passport_id);
  return { state, station: serializeStation(station) };
}

async function getPassportAdminSummary(db, eventSlug) {
  const event = await getPassportEventBySlug(db, eventSlug);
  const stationCount = await getPassportStationCount(db, event.id);
  const totalsRow = await db
    .prepare(
      `
        SELECT
          COUNT(*) AS passports,
          SUM(CASE WHEN status = 'claimed' THEN 1 ELSE 0 END) AS claimed,
          SUM(CASE WHEN status = 'available' THEN 1 ELSE 0 END) AS available,
          SUM(CASE WHEN status = 'disabled' THEN 1 ELSE 0 END) AS disabled
        FROM passports
        WHERE event_id = ?
      `,
    )
    .bind(event.id)
    .first();
  const scansRow = await db
    .prepare("SELECT COUNT(*) AS scans FROM station_scans WHERE event_id = ?")
    .bind(event.id)
    .first();
  const completedRow = await db
    .prepare(
      `
        SELECT COUNT(*) AS completed
        FROM (
          SELECT passports.id, COUNT(station_scans.station_id) AS scanned_count
          FROM passports
          LEFT JOIN station_scans ON station_scans.passport_id = passports.id
          WHERE passports.event_id = ?
          GROUP BY passports.id
        ) passport_progress
        WHERE scanned_count >= ?
      `,
    )
    .bind(event.id, stationCount)
    .first();
  const { results: stations = [] } = await db
    .prepare(
      `
        SELECT
          passport_stations.id,
          passport_stations.slug,
          passport_stations.station_order,
          passport_stations.title,
          passport_stations.short_title,
          COUNT(station_scans.id) AS scans
        FROM passport_stations
        LEFT JOIN station_scans ON station_scans.station_id = passport_stations.id
        WHERE passport_stations.event_id = ?
        GROUP BY
          passport_stations.id,
          passport_stations.slug,
          passport_stations.station_order,
          passport_stations.title,
          passport_stations.short_title
        ORDER BY passport_stations.station_order ASC
      `,
    )
    .bind(event.id)
    .all();
  const { results: recentPassports = [] } = await db
    .prepare(
      `
        SELECT
          passports.code,
          passports.status,
          passports.participant_name,
          passports.academy,
          passports.category,
          passports.contact,
          passports.claimed_at,
          COUNT(station_scans.station_id) AS completed_stations
        FROM passports
        LEFT JOIN station_scans ON station_scans.passport_id = passports.id
        WHERE passports.event_id = ?
        GROUP BY passports.id
        ORDER BY COALESCE(passports.claimed_at, passports.created_at) DESC
        LIMIT 12
      `,
    )
    .bind(event.id)
    .all();
  const { results: recentScans = [] } = await db
    .prepare(
      `
        SELECT
          passports.code AS passport_code,
          passports.participant_name,
          passport_stations.title AS station_title,
          passport_stations.slug AS station_slug,
          station_scans.scanned_at
        FROM station_scans
        INNER JOIN passports ON passports.id = station_scans.passport_id
        INNER JOIN passport_stations ON passport_stations.id = station_scans.station_id
        WHERE station_scans.event_id = ?
        ORDER BY station_scans.scanned_at DESC
        LIMIT 16
      `,
    )
    .bind(event.id)
    .all();

  return {
    event: {
      slug: event.slug,
      title: event.title,
      city: event.city,
      date: event.event_date,
      passportName: event.passport_name,
    },
    totals: {
      passports: toNumber(totalsRow?.passports),
      claimed: toNumber(totalsRow?.claimed),
      available: toNumber(totalsRow?.available),
      disabled: toNumber(totalsRow?.disabled),
      scans: toNumber(scansRow?.scans),
      completed: toNumber(completedRow?.completed),
      stations: stationCount,
    },
    stations: stations.map((station) => ({
      id: station.id,
      slug: station.slug,
      order: station.station_order,
      title: station.title,
      shortTitle: station.short_title,
      scans: toNumber(station.scans),
    })),
    recentPassports: recentPassports.map((passport) => ({
      code: passport.code,
      status: passport.status,
      participantName: passport.participant_name,
      academy: passport.academy,
      category: passport.category,
      contact: passport.contact,
      claimedAt: passport.claimed_at,
      completedStations: toNumber(passport.completed_stations),
      totalStations: stationCount,
    })),
    recentScans: recentScans.map((scan) => ({
      passportCode: scan.passport_code,
      participantName: scan.participant_name,
      stationTitle: scan.station_title,
      stationSlug: scan.station_slug,
      scannedAt: scan.scanned_at,
    })),
  };
}

async function getPassportAdminCsv(db, eventSlug) {
  const event = await getPassportEventBySlug(db, eventSlug);
  const stationCount = await getPassportStationCount(db, event.id);
  const { results: passports = [] } = await db
    .prepare(
      `
        SELECT
          passports.code,
          passports.status,
          passports.participant_name,
          passports.academy,
          passports.category,
          passports.contact,
          passports.claimed_at,
          COUNT(station_scans.station_id) AS completed_count,
          GROUP_CONCAT(passport_stations.short_title, ' | ') AS completed_stations
        FROM passports
        LEFT JOIN station_scans ON station_scans.passport_id = passports.id
        LEFT JOIN passport_stations ON passport_stations.id = station_scans.station_id
        WHERE passports.event_id = ?
        GROUP BY passports.id
        ORDER BY passports.code ASC
      `,
    )
    .bind(event.id)
    .all();
  const header = [
    "code",
    "status",
    "participant_name",
    "academy",
    "category",
    "contact",
    "claimed_at",
    "completed_count",
    "total_stations",
    "completed_stations",
  ];
  const rows = passports.map((passport) => [
    passport.code,
    passport.status,
    passport.participant_name,
    passport.academy,
    passport.category,
    passport.contact,
    passport.claimed_at,
    passport.completed_count,
    stationCount,
    passport.completed_stations,
  ]);
  const body = [header, ...rows].map((row) => row.map(toCsvCell).join(",")).join("\n");

  return {
    body,
    filename: `${event.slug}-pasaportes.csv`,
  };
}

async function getPassportStateByPassportId(db, passportId) {
  const passport = await db
    .prepare(
      `
        SELECT
          passports.*,
          passport_events.slug AS event_slug,
          passport_events.title AS event_title,
          passport_events.city AS event_city,
          passport_events.event_date,
          passport_events.passport_name
        FROM passports
        INNER JOIN passport_events ON passport_events.id = passports.event_id
        WHERE passports.id = ?
        LIMIT 1
      `,
    )
    .bind(passportId)
    .first();

  if (!passport) {
    throwHttpError("passport_not_found", "Pasaporte no encontrado", 404);
  }

  const { results: stations = [] } = await db
    .prepare(
      `
        SELECT *
        FROM passport_stations
        WHERE event_id = ?
        ORDER BY station_order ASC
      `,
    )
    .bind(passport.event_id)
    .all();

  const { results: scans = [] } = await db
    .prepare(
      `
        SELECT station_id, scanned_at
        FROM station_scans
        WHERE passport_id = ?
      `,
    )
    .bind(passport.id)
    .all();

  const scannedByStationId = new Map(scans.map((scan) => [String(scan.station_id), scan.scanned_at]));
  const serializedStations = stations.map((station) => ({
    ...serializeStation(station),
    completed: scannedByStationId.has(String(station.id)),
    scannedAt: scannedByStationId.get(String(station.id)) || null,
  }));
  const completedCount = serializedStations.filter((station) => station.completed).length;

  return {
    event: {
      slug: passport.event_slug,
      title: passport.event_title,
      city: passport.event_city,
      date: passport.event_date,
      passportName: passport.passport_name,
    },
    passport: {
      id: passport.id,
      code: passport.code,
      status: passport.status,
      participantName: passport.participant_name,
      academy: passport.academy,
      category: passport.category,
      contact: passport.contact,
      claimedAt: passport.claimed_at,
    },
    stations: serializedStations,
    progress: {
      completed: completedCount,
      total: serializedStations.length,
      isComplete: completedCount === serializedStations.length && serializedStations.length > 0,
    },
  };
}

async function getPassportEventBySlug(db, eventSlug) {
  const event = await db
    .prepare("SELECT * FROM passport_events WHERE slug = ? LIMIT 1")
    .bind(eventSlug)
    .first();

  if (!event) {
    throwHttpError("passport_event_not_found", "Evento de pasaporte no encontrado", 404);
  }

  return event;
}

async function getPassportStationCount(db, eventId) {
  const row = await db
    .prepare("SELECT COUNT(*) AS total FROM passport_stations WHERE event_id = ?")
    .bind(eventId)
    .first();

  return toNumber(row?.total);
}

function serializeStation(station) {
  return {
    id: station.id,
    slug: station.slug,
    order: station.station_order,
    title: station.title,
    shortTitle: station.short_title,
    description: station.description,
    stampLabel: station.stamp_label,
    highlights: parseJsonArray(station.highlights),
  };
}

function parseJsonArray(value) {
  if (Array.isArray(value)) {
    return value;
  }

  if (typeof value !== "string") {
    return [];
  }

  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function requirePassportAdmin(request, env) {
  const configuredToken = env.PASSPORT_ADMIN_TOKEN;
  const host = new URL(request.url).host;
  const isLocal = host.startsWith("localhost") || host.startsWith("127.0.0.1");

  if (!configuredToken) {
    if (isLocal) {
      return;
    }

    throwHttpError("passport_admin_not_configured", "Configura PASSPORT_ADMIN_TOKEN para habilitar el admin", 503);
  }

  const authorization = request.headers.get("authorization") || "";
  const bearerToken = authorization.replace(/^Bearer\s+/i, "").trim();
  const queryToken = new URL(request.url).searchParams.get("adminToken") || "";

  if (bearerToken !== configuredToken && queryToken !== configuredToken) {
    throwHttpError("passport_admin_unauthorized", "Token admin inválido", 401);
  }
}

async function requireRegistrationAdmin(request, env, db, { touchLastSeen = true } = {}) {
  const session = await getRegistrationStateFromRequest({ db, request, touchLastSeen });

  if (session.user.role !== "admin") {
    throwHttpError("registration_admin_forbidden", "Este usuario no tiene acceso al panel admin", 403);
  }

  return { scope: "global", session };
}

async function requireRegistrationScannerDevice(request, db, { touchLastSeen = true } = {}) {
  const authorization = request.headers.get("authorization") || "";
  const match = authorization.match(/^Scanner\s+(.+)$/i);
  const deviceToken = match?.[1]?.trim() || "";

  if (!deviceToken) {
    throwHttpError("registration_scanner_session_missing", "Vincula este dispositivo para continuar.", 401);
  }

  const device = await db
    .prepare(
      `
        SELECT *
        FROM registration_scanner_devices
        WHERE device_token_hash = ?
          AND status = 'active'
        LIMIT 1
      `,
    )
    .bind(await hashToken(deviceToken))
    .first();

  if (!device) {
    throwHttpError("registration_scanner_session_invalid", "La vinculación de este dispositivo ya no es válida.", 401);
  }

  if (touchLastSeen) await db
    .prepare(
      `
        UPDATE registration_scanner_devices
        SET last_seen_at = datetime('now'), updated_at = datetime('now')
        WHERE id = ?
      `,
    )
    .bind(device.id)
    .run();

  return device;
}

function toNumber(value) {
  return Number(value || 0);
}

function toCsvCell(value) {
  const text = value == null ? "" : String(value);

  if (!/[",\n\r]/.test(text)) {
    return text;
  }

  return `"${text.replace(/"/g, '""')}"`;
}

function sendJson(payload, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      ...extraHeaders,
    },
  });
}

function sendHttpError(error) {
  return sendJson(
    {
      error: {
        code: error.code || "internal_error",
        message: error.message || "Unexpected error",
      },
    },
    error.statusCode || 500,
  );
}

function assertMethod(request, allowed) {
  if (allowed.includes(request.method)) {
    return;
  }

  throwHttpError("method_not_allowed", `Method ${request.method} not allowed`, 405);
}

async function readJsonBody(request) {
  try {
    return await request.json();
  } catch {
    throwHttpError("invalid_json", "Request body must be valid JSON", 400);
  }
}

async function getRegistrationDeleteRecordId(request) {
  const urlId = optionalString(new URL(request.url).searchParams.get("id"));

  if (urlId) {
    return urlId;
  }

  const body = await readJsonBody(request);
  if (!body || typeof body !== "object") {
    throwHttpError("validation_error", "id is required", 400);
  }

  return requireString(body.id ?? body.recordId, "id");
}

function requireString(value, fieldName) {
  if (typeof value !== "string" || value.trim().length === 0) {
    throwHttpError("validation_error", `${fieldName} is required`, 400);
  }

  return value.trim();
}

function readCookie(request, name) {
  const rawCookie = request.headers.get("cookie") || "";
  const prefix = `${name}=`;
  const match = rawCookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix));

  return match ? decodeURIComponent(match.slice(prefix.length)) : "";
}

function buildSessionCookie(request, token) {
  const host = new URL(request.url).host;
  const isLocal = host.startsWith("localhost") || host.startsWith("127.0.0.1");
  const secure = isLocal ? "" : "; Secure";
  return `${passportSessionCookieName}=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${sessionMaxAgeSeconds}${secure}`;
}

function createSessionToken() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return base64Url(bytes);
}

async function hashToken(token) {
  const bytes = new TextEncoder().encode(token);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(hash)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function base64Url(bytes) {
  let binary = "";

  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function throwHttpError(code, message, statusCode) {
  const error = new Error(message);
  error.code = code;
  error.statusCode = statusCode;
  throw error;
}
