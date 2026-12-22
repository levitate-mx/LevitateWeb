import { getTicketEvent } from "../../../shared/ticket-sale-events.js";
import {
  ArrowLeft,
  ArrowUpRight,
  AtSign,
  BadgeCheck,
  Building2,
  CalendarDays,
  CalendarRange,
  Camera,
  ChevronDown,
  CheckCircle2,
  CircleAlert,
  ClipboardList,
  Clock,
  CreditCard,
  Download,
  Eye,
  FileText,
  Globe2,
  GraduationCap,
  Home,
  KeyRound,
  LayoutDashboard,
  ListFilter,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  MoreVertical,
  Music2,
  Phone,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  ShoppingBag,
  Shirt,
  Ticket,
  Trash2,
  Trophy,
  Upload,
  UserPlus,
  UserRoundPlus,
  Users,
  Wallet,
  X,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import {
  isReleveHotPresaleActive,
  releveHotPresalePrice,
  relevePresalePrice,
} from "../../utils/releveHotPresale";
import QRCode from "qrcode";
import { useRegistrationPolicy } from "../../data/registrationPolicy";
import {
  academyRegistrationVenues,
  getAcademyEventRecords,
  getAcademyPaymentLabel,
  getAcademyRegistrationOptions,
  type AcademyVenue,
} from "./academyRegistration";
import "./AcademyDashboard.css";
import { prepareBrowserDownload, startBrowserDownload } from "../../utils/browserDownload";
import { createMultiImagePdfBlob } from "./adminPdf";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import {
  addMexicoCityDays,
  formatMexicoCityDate,
  formatMexicoCityDateTime,
  formatMexicoCityTime,
  getMexicoCityDateInputValue,
  getMexicoCityEndOfDay,
  getMexicoCityStartOfDay,
  parseMexicoCityDateInput,
} from "../../utils/mexicoCityTime";
import {
  registrationPaymentConsultationPath,
  registrationPaymentMethodSections,
} from "../inscripciones/paymentDetails";
import { clearAdminNoteDrafts, useAdminNoteDraft } from "./useAdminNoteDraft";
import "./AdminOrderNotes.css";
import { AdminPagination } from "./AdminPagination";
import { useAdminPagination } from "./useAdminPagination";
import { useAdminOrderPage } from "./useAdminOrderPage";
import { useAdminTicketSales } from "./useAdminTicketSales";
import { AdminTicketSalesPanel } from "./AdminTicketSalesPanel";
import { AdminWorkshopsPanel } from "./AdminWorkshopsPanel";
import { adminOrderKey, adjustAdminOrderTotals } from "./adminOrderState";
import { AdminMessageComposer } from "./AdminMessageComposer";
import { AcademyPendingPanel } from "./AcademyPendingPanel";
import { buildAcademyPendingReport, pendingCategories, type AcademyPendingSources } from "./academyPendingReport";
import { buildOrderMessageTemplates, getShopProofCorrectionPath } from "./adminMessageTemplates";
import { AdminWorkQueue } from "./AdminWorkQueue";
import { buildAdminWorkQueue, type AdminWorkQueueTarget } from "./adminWorkQueueData";
import { AdminCommunications, AdminWorkspaceHome } from "./AdminWorkspace";
import { JudgingScoresPanel } from "./JudgingScoresPanel";
import { ReleveVotingPreview } from "./ReleveVotingPreview";
import { MediaDriveConnectionPanel } from "./MediaDriveConnectionPanel";
import { AcademyJudgingSheetsPanel } from "./AcademyJudgingSheetsPanel";
import { AdminEventPicker, adminEventFromLocation, adminEvents } from "./AdminEventPicker";
import { belongsToAdminEvent, getAdminEventRecords } from "./adminEventRecords";
import { adminSectionPaths, getAdminSectionFromPath, type AdminSection } from "./adminNavigation";
import { RegistrationApiError, requestRegistrationApi } from "./registrationApi";
import { getRegistrationHomePath } from "./registrationAccess";
import type { RegistrationRole } from "./registrationAccess";

type AdminScreenId = "home" | "directory" | "choreographers" | "participants" | "dance" | "releve" | "music" | "feedback" | "payments";
type AdminLookupTab = "participants" | "choreographers" | "dances";
type RegistrationAdminDashboardSection = AdminSection;
type RegistrationDashboardDateRangeId = "today" | "last_7_days" | "last_30_days" | "custom" | "season";
type RegistrationDashboardVenueMetric = "participants" | "choreographies" | "confirmed_registrations" | "revenue" | "tickets";
type RegistrationDashboardAlertSeverity = "critical" | "important" | "info";
type RegistrationAcademyDirectoryStatus = "active" | "incomplete" | "inactive" | "archived";
type RegistrationAcademyDirectorySort = "recent" | "name" | "registrations" | "participants" | "pending" | "alerts";
type RegistrationChoreographerDirectorySort = "recent" | "name" | "academy" | "dances";
type RegistrationDeleteEntityType = "academy" | "choreographer" | "dance" | "music" | "order" | "participant";
type RegistrationParticipantOperationalStatus = "registered" | "pending_payment" | "pending_tickets" | "incomplete";
type RegistrationAcademyProfileTab =
  | "pending"
  | "overview"
  | "participants"
  | "choreographers"
  | "choreographies"
  | "payments"
  | "tickets"
  | "media"
  | "activity";
type AuthMode = "login" | "register" | "forgot" | "reset" | "verify";
type StatusTone = "success" | "error" | "warning";

const TICKET_BLOCK_MINIMUM = 3;
const PARTICIPANT_REGISTRATION_PAYMENT_MINIMUM_PERCENT = 60;

type AdminNavItem = {
  label: string;
  icon: LucideIcon;
  screen?: AdminScreenId;
  action?: "logout";
};

type RegistrationAdminDashboardNavItem = {
  badgeKey?: "media" | "payments" | "program" | "tickets";
  group: string;
  label: string;
  icon: LucideIcon;
  section?: RegistrationAdminDashboardSection;
  href?: string;
};

type FieldOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

type AdminFieldProps = {
  label: string;
  children: ReactNode;
  helper?: string;
  icon?: LucideIcon;
  className?: string;
};

type RegistrationSession = {
  user: {
    id: string;
    name: string;
    username: string;
    email: string;
    role?: RegistrationRole;
    emailConfirmedAt?: string | null;
  };
  academy: {
    id: string;
    name: string;
    contactName: string;
    email: string;
    phone: string | null;
    originType?: "mexico" | "international";
    originState?: string | null;
    originCountry?: string | null;
  };
};

type RegistrationAuthActionResponse = {
  ok: boolean;
  message?: string;
  debugResetUrl?: string;
  debugVerificationUrl?: string;
  user?: {
    email?: string;
  };
};

type RegistrationParticipant = {
  id: string;
  fullName: string;
  curp: string;
  birthDate: string | null;
  age: number | null;
  division: string;
  shirtSize: string;
  isInternational: boolean;
  isReleveTeacher: boolean;
  createdAt: string;
};

type RegistrationAdminParticipant = RegistrationParticipant & {
  academyId: string;
  academyName: string;
  eventVenues: string[];
  academyContactName: string | null;
  academyEmail: string | null;
  academyPhone: string | null;
  academyOriginType?: "mexico" | "international";
  academyOriginState?: string | null;
  academyOriginCountry?: string | null;
};

type RegistrationAdminAcademy = {
  id: string;
  name: string;
  contactName: string;
  email: string;
  phone: string | null;
  originType?: "mexico" | "international";
  originState?: string | null;
  originCountry?: string | null;
  eventVenues: string[];
  userName?: string | null;
  username?: string | null;
  userEmail?: string | null;
  userStatus?: string | null;
  participantCount: number;
  choreographerCount: number;
  danceCount: number;
  inscriptionOrderCount: number;
  shopOrderCount: number;
  musicUploadCount: number;
  createdAt: string;
  updatedAt: string;
};

type RegistrationChoreographer = {
  id: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  shirtSize: string;
  isReleveTeacher: boolean;
  createdAt: string;
};

type RegistrationAdminChoreographer = RegistrationChoreographer & {
  academyId: string;
  academyName: string;
  danceCount: number;
  eventVenues: string[];
  latestDanceTitle?: string | null;
  latestDanceAt?: string | null;
};

type RegistrationDanceRelation = {
  age?: number | null;
  division?: string;
  id: string;
  fullName: string;
  isReleveTeacher?: boolean;
  shirtSize?: string;
};

type RegistrationMusicUpload = {
  id: string;
  danceId: string;
  fileName: string;
  contentType: string;
  fileSize: number;
  durationSeconds?: number | null;
  dataUrl?: string | null;
  driveFileId?: string | null;
  driveUrl?: string | null;
  storageProvider?: "d1" | "google_drive" | string;
  uploadedAt: string;
};

type RegistrationDanceProgram = {
  eventId: string;
  sourceFile?: string;
  sourceSheet?: string;
  sourceRow?: number;
  number?: string;
  position: number;
  blockId: string;
  blockTitle: string;
  blockOrder: number;
  division: string;
  divisionLabel?: string;
  subgenreLabel?: string;
  categoryLabel?: string;
  levelLabel?: string;
  choreographers?: string;
  participants?: string;
  state?: string;
  scheduledDate?: string;
  scheduledTime?: string;
  durationSeconds?: number | null;
  marginSeconds?: number | null;
};

type RegistrationDance = {
  academyName?: string;
  academyOriginCountry?: string | null;
  academyOriginState?: string | null;
  academyOriginType?: string | null;
  id: string;
  title: string;
  genre: string;
  subgenre: string;
  subgenreDetail?: string | null;
  program?: RegistrationDanceProgram | null;
  isReleve?: boolean;
  category: string;
  level: string | null;
  venue: string;
  eventId: string;
  createdAt: string;
  choreographers: RegistrationDanceRelation[];
  participants: RegistrationDanceRelation[];
  musicUpload?: RegistrationMusicUpload | null;
};

type RegistrationAdminDance = RegistrationDance & {
  academyId: string;
  academyName: string;
};

type RegistrationInscriptionOrderStatus = "pending_payment" | "payment_reported" | "paid" | "rejected";
type RegistrationParticipantPaymentStatus = RegistrationInscriptionOrderStatus | "no_order";
type RegistrationPaymentRejectionReason = "missing_proof" | "incomplete_amount" | "payment_not_found" | "invalid_or_unreadable_proof";

type RegistrationPaymentProof = {
  id: string;
  fileName: string;
  contentType: string;
  fileSize: number;
  dataUrl: string;
  status: string;
  uploadedAt: string;
};

type RegistrationEventTicketStatus = "active" | "used" | "cancelled";

type RegistrationEventTicket = {
  id: string;
  eventId?: string;
  sourceOrderType: string;
  sourceOrderId: string;
  ticketCode: string;
  ticketNumber: number;
  ticketLabel: string;
  holderName?: string | null;
  qrPayload: string;
  status: RegistrationEventTicketStatus;
  usedAt?: string | null;
  usedBy?: string | null;
  createdAt: string;
  updatedAt: string;
};

type RegistrationParticipantTicket = RegistrationEventTicket & {
  sourceOrderReference: string;
  sourceOrderStatus: RegistrationInscriptionOrderStatus;
  sourceOrderCreatedAt: string;
};

export type RegistrationTicketPdfOrder = {
  academyName: string;
  participantName: string;
  paymentReference?: string;
  reference: string;
  tickets?: RegistrationEventTicket[];
};

type RegistrationInscriptionLineItem = {
  baseAmount?: number;
  count?: number;
  currency?: string;
  danceCategory?: string;
  danceDivision?: string | null;
  danceId?: string;
  danceTitle?: string;
  discountAmount?: number;
  discountRate?: number;
  id: string;
  isCourtesy?: boolean;
  itemType?: string;
  name?: string;
  title: string;
  genre: string;
  subgenre: string;
  subgenreDetail?: string | null;
  category: string;
  productCategory?: string;
  productId?: string;
  productName?: string;
  participantCount?: number;
  quantity?: number;
  qty?: number;
  level?: string | null;
  pricingPosition?: number;
  pricingType?: string;
  type?: string;
  venue: string;
  visual?: string;
  academyName: string;
  amount: number;
};

type RegistrationInscriptionOrder = {
  eventId?: string;
  orderType?: "registration" | "shop";
  id: string;
  accessToken?: string | null;
  curp: string;
  participantName: string;
  academyId?: string | null;
  academyName: string;
  venue: string;
  reference: string;
  paymentReference?: string;
  amount: number;
  paidAmount: number;
  currency?: string;
  status: RegistrationInscriptionOrderStatus;
  paymentMethod: string;
  lineItems?: RegistrationInscriptionLineItem[];
  buyerName?: string | null;
  buyerEmail?: string | null;
  buyerPhoneCountryCode?: string | null;
  buyerPhoneNumber?: string | null;
  buyerPhone?: string | null;
  discountCode?: string | null;
  discountAmount?: number;
  notes?: string | null;
  paidAt?: string | null;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  rejectionReason?: RegistrationPaymentRejectionReason | null;
  rejectionMessage?: string | null;
  createdAt: string;
  updatedAt: string;
  proof?: RegistrationPaymentProof | null;
  tickets?: RegistrationEventTicket[];
  participantTickets?: RegistrationParticipantTicket[];
  ticketCount?: number;
};

type RegistrationReleveOrder = RegistrationInscriptionOrder & { danceId: string };

type RegistrationInscriptionLookup = {
  eventId: string;
  acquisitionClosed?: boolean;
  curp: string;
  participantName: string;
  academyName: string;
  venue: string;
  reference: string;
  paymentReference?: string;
  registrations: Array<{
    id: string;
    fullName: string;
    curp: string;
    academyName: string;
    division?: string | null;
    shirtSize?: string | null;
  }>;
  lines: RegistrationInscriptionLineItem[];
  subtotal: number;
  currency?: string;
  pricingMode?: "mexico" | "international";
  order?: RegistrationInscriptionOrder | null;
};

type AcademyPaymentSummaryPdfRow = {
  participantName: string;
  curp: string;
  lines: AcademyPaymentSummaryPdfLine[];
  totalAmount: number;
  currency: string;
};

type AcademyPaymentSummaryPdfLine = {
  title: string;
  category: string;
  amount: number;
  baseAmount: number;
  currency: string;
  discountAmount: number;
  discountRate: number;
  isCourtesy: boolean;
  pricingPosition: number;
};

type RegistrationBootstrap = RegistrationSession & {
  participants: RegistrationParticipant[];
  choreographers: RegistrationChoreographer[];
  dances: RegistrationDance[];
  inscriptionOrders: RegistrationInscriptionOrder[];
};

type RegistrationAdminOrderTotals = {
  amount: number;
  count: number;
  paid: number;
  paidAmount: number;
  pending: number;
  rejected: number;
  reported: number;
  withProof: number;
};

type RegistrationAdminOrdersPayload = {
  orders: RegistrationInscriptionOrder[];
  totals: RegistrationAdminOrderTotals;
};

type RegistrationAdminProgramPayload = {
  dances: RegistrationAdminDance[];
};

type RegistrationAdminParticipantsPayload = {
  academies?: RegistrationAdminAcademy[];
  choreographers?: RegistrationAdminChoreographer[];
  participants: RegistrationAdminParticipant[];
};

type TicketDashboardOrder = {
  id: string;
  orderType: "registration" | "shop";
  reference: string;
  status: RegistrationInscriptionOrderStatus;
  updatedAt: string;
};

type TicketDashboardRow = {
  activeTickets: number;
  academyName: string;
  cancelledTickets: number;
  curp: string;
  generatedTickets: number;
  latestOrderId: string;
  latestOrderType: "registration" | "shop";
  latestReference: string;
  latestStatus: RegistrationInscriptionOrderStatus;
  orderCount: number;
  orders: TicketDashboardOrder[];
  paidTickets: number;
  participantName: string;
  pendingTickets: number;
  rejectedTickets: number;
  requestedTickets: number;
  updatedAt: string;
  usedTickets: number;
  venue: string;
};

type RegistrationParticipantActivity = {
  date: string;
  detail: string;
  orderId?: string;
  title: string;
};

type RegistrationParticipantOperationalRow = {
  allOrders: RegistrationInscriptionOrder[];
  confirmedPaymentAmount: number;
  confirmedTicketCount: number;
  discipline: string;
  disciplineKey: string;
  latestActivity: RegistrationParticipantActivity;
  missingPaymentPercent: number;
  missingRequirements: string[];
  participant: RegistrationAdminParticipant;
  paymentPercent: number;
  pendingTicketCount: number;
  progressPercent: number;
  registeredDances: RegistrationDance[];
  registrationOrders: RegistrationInscriptionOrder[];
  registrationTotal: number;
  rejectedTicketCount: number;
  status: RegistrationParticipantOperationalStatus;
  statusDetail: string;
  ticketOrders: RegistrationInscriptionOrder[];
  ticketProgressLabel: string;
};

type StudentRegistrationRecord = {
  id: string;
  fullName: string;
  curp: string;
  academyName: string;
  division: string;
  shirtSize: string;
};

type StudentRegistrationDance = {
  id: string;
  title: string;
  category: string;
  level: string | null;
  venue: string;
  academyName: string;
};

type StudentRegistrationResource = {
  id: string;
  type: "payment" | "judge_sheet" | "media_drive";
  title: string;
  url: string | null;
  status: string;
};

type StudentRegistrationSession = {
  user: {
    id: string;
    curp: string;
  };
  registrations: StudentRegistrationRecord[];
  dances: StudentRegistrationDance[];
  resources: StudentRegistrationResource[];
};

type RegistrationDashboardTarget = {
  mediaStatusFilter?: string;
  orderId?: string;
  purchaseTypeFilter?: string;
  query?: string;
  registrationPaymentStatusFilter?: string;
  section: RegistrationAdminDashboardSection;
  statusFilter?: string;
  ticketStatusFilter?: string;
  venueFilter?: string;
};

type RegistrationDashboardDateWindow = {
  currentEventVenue?: string;
  end: Date | null;
  id: RegistrationDashboardDateRangeId;
  label: string;
  start: Date | null;
};

type RegistrationDashboardVenueSlice = {
  choreographies: number;
  confirmedRegistrations: number;
  label: string;
  participants: number;
  percent: number;
  revenue: number;
  tickets: number;
  value: number;
  venue: string;
};

type RegistrationDashboardActivityItem = {
  academyName: string;
  description: string;
  icon: LucideIcon;
  id: string;
  occurredAt: string;
  target: RegistrationDashboardTarget;
  title: string;
  tone: "pink" | "purple" | "green" | "cyan" | "amber";
};

type RegistrationDashboardAlert = {
  actionLabel: string;
  count: number;
  detail: string;
  id: string;
  reason: string;
  severity: RegistrationDashboardAlertSeverity;
  target: RegistrationDashboardTarget;
  title: string;
};

type RegistrationAcademyDirectorySummary = {
  academy: RegistrationAdminAcademy;
  alerts: string[];
  choreographies: RegistrationDance[];
  confirmedOrders: RegistrationInscriptionOrder[];
  confirmedRegistrationCount: number;
  initials: string;
  latestActivity: {
    date: string;
    description: string;
    title: string;
  };
  locationDetail: string;
  locationLabel: string;
  mediaOrders: RegistrationInscriptionOrder[];
  orders: RegistrationInscriptionOrder[];
  participants: RegistrationAdminParticipant[];
  pendingMediaCount: number;
  pendingOrderCount: number;
  pendingRegistrationCount: number;
  pendingTicketCount: number;
  registrationOrderCount: number;
  status: RegistrationAcademyDirectoryStatus;
};

const adminMenuItems: AdminNavItem[] = [
  { label: "Inicio", icon: Home, screen: "home" },
  { label: "Directorio", icon: Users, screen: "directory" },
  { label: "Registrar coreógrafos", icon: UserRoundPlus, screen: "choreographers" },
  { label: "Registrar participante", icon: GraduationCap, screen: "participants" },
  { label: "Registrar coreografía", icon: Music2, screen: "dance" },
  { label: "Relevé", icon: Trophy, screen: "releve" },
  { label: "Subir música", icon: Upload, screen: "music" },
  { label: "Hojas de jueceo", icon: BadgeCheck, screen: "feedback" },
  { label: "Pagos", icon: CreditCard, screen: "payments" },
  { label: "Salir", icon: LogOut, action: "logout" },
];

const adminLookupTabs: Array<{ id: AdminLookupTab; label: string }> = [
  { id: "participants", label: "Participantes" },
  { id: "choreographers", label: "Coreógrafos" },
  { id: "dances", label: "Coreografías" },
];

const directorySections: AdminSection[] = ["academies", "registrations", "choreographers", "communications"];

const registrationAdminDashboardNavItems: RegistrationAdminDashboardNavItem[] = [
  { group: "Espacio de trabajo", label: "Inicio", icon: LayoutDashboard, section: "dashboard" },
  { group: "Espacio de trabajo", label: "Seguimiento", icon: ClipboardList, section: "followup", badgeKey: "payments" },
  { group: "Espacio de trabajo", label: "Comunicación", icon: MessageCircle, section: "communications" },
  { group: "Directorio", label: "Academias", icon: Building2, section: "academies" },
  { group: "Directorio", label: "Participantes", icon: Users, section: "registrations" },
  { group: "Directorio", label: "Coreógrafos", icon: UserRoundPlus, section: "choreographers" },
  { group: "Directorio", label: "Coreografías", icon: Music2, section: "choreographies" },
  { group: "Operación", label: "Pagos", icon: CreditCard, section: "payments" },
  { group: "Operación", label: "Tienda", icon: ShoppingBag, section: "shop" },
  { group: "Operación", label: "Boletos", icon: Ticket, section: "tickets" },
  { group: "Operación", label: "Workshops", icon: GraduationCap, section: "workshops" },
  { group: "Operación", label: "Foto y video", icon: Camera, section: "media" },
  { group: "Operación", label: "Mi Levitate", icon: FileText, href: "/admin/mi-levitate" },
  { group: "Operación", label: "Programa", icon: CalendarDays, section: "program" },
];

const maxMusicUploadBytes = 12000000;
const musicDurationGraceSeconds = 10;
const paymentProofAccept = "image/jpeg,image/png,image/webp,application/pdf";
const allowedPaymentProofTypes = paymentProofAccept.split(",");
const maxPaymentProofBytes = 1800000;

const divisions: FieldOption[] = [
  { value: "baby", label: "Baby: hasta los 6 años" },
  { value: "petite", label: "Petite: 7 a 10 años" },
  { value: "junior", label: "Junior: 11 a 13 años" },
  { value: "teen", label: "Teen: 14 a 17 años" },
  { value: "senior", label: "Senior: 18 años en adelante" },
  { value: "legacy", label: "Legacy: +40 años" },
  { value: "releve", label: "Relevé" },
];

const shirtSizes: FieldOption[] = [
  { value: "6_8", label: "6/8 años" },
  { value: "10_12", label: "10/12" },
  { value: "xs", label: "XS" },
  { value: "s", label: "S" },
  { value: "m", label: "M" },
  { value: "l", label: "L" },
  { value: "xl", label: "XL" },
];

const danceGenres: FieldOption[] = [
  { value: "aereo", label: "Aerial" },
  { value: "motion", label: "Motion" },
];

const danceSubgenresByGenre: Record<string, FieldOption[]> = {
  aereo: [
    { value: "aro", label: "ARO" },
    { value: "tela", label: "TELA" },
    { value: "open_trapecio", label: "TRAPECIO" },
    { value: "open_cuna", label: "CUNA" },
    { value: "open_cintas", label: "CINTAS" },
    { value: "open_cadenas", label: "CADENAS" },
    { value: "open_espiral", label: "ESPIRAL" },
    { value: "open_luna", label: "LUNA" },
    { value: "open_aerial", label: "OPEN AÉREO" },
    { value: "open_otro", label: "OPEN AÉREO: Otro aparato" },
    { value: "open_esfera", label: "OPEN AÉREO: Esfera" },
    { value: "open_pole_aereo", label: "OPEN AÉREO: Pole Aéreo" },
    { value: "open_suspension_capilar", label: "OPEN AÉREO: Suspensión Capilar" },
  ],
  motion: [
    { value: "acrojazz", label: "ACROJAZZ" },
    { value: "ballet", label: "BALLET" },
    { value: "belly_dance", label: "BELLYDANCE" },
    { value: "contemporaneo", label: "CONTEMPORÁNEO" },
    { value: "folklore", label: "FOLCLORE" },
    { value: "jazz", label: "JAZZ" },
    { value: "lirico", label: "LÍRICO" },
    { value: "urbanos", label: "URBANOS" },
    { value: "showdance", label: "SHOWDANCE" },
    { value: "open_motion", label: "OPEN" },
  ],
};

const motionDanceCategories: FieldOption[] = [
  { value: "solo", label: "Solo" },
  { value: "duo", label: "Dúo" },
  { value: "trio", label: "Trío" },
  { value: "grupo", label: "Grupo" },
];

const aerialDanceCategories: FieldOption[] = [
  { value: "solo", label: "Solo" },
  { value: "dupla_1_aparato", label: "Duplas: 1 Aparato" },
  { value: "duo_2_aparatos", label: "Duo: 2 Aparatos" },
  { value: "terna_1_aparato", label: "Ternas: 1 Aparato" },
  { value: "trio_3_aparatos", label: "Trios: 3 Aparatos" },
];

const danceCategoriesByGenre: Record<string, FieldOption[]> = {
  aereo: aerialDanceCategories,
  motion: motionDanceCategories,
};

const danceCategories = [...motionDanceCategories, ...aerialDanceCategories.filter((option) => !motionDanceCategories.some((category) => category.value === option.value))];
const danceCategoryParticipantRequirements: Record<string, number> = {
  solo: 1,
  duo: 2,
  dueto: 2,
  dupla_1_aparato: 2,
  duo_2_aparatos: 2,
  trio: 3,
  terna_1_aparato: 3,
  trio_3_aparatos: 3,
};

const danceLevels: FieldOption[] = [
  { value: "nudo", label: "Nudo" },
  { value: "principiante", label: "Principiante" },
  { value: "intermedio", label: "Intermedio" },
  { value: "avanzado", label: "Avanzado" },
  { value: "elite", label: "Élite" },
];

const relevePresaleCost = relevePresalePrice;
const releveRegularCost = "$1,500 MXN";
const releveCashPrize = "$5,000 MXN";
const releveDefaultCategory = "solo";
const releveDefaultAerialLevel = "nudo";

const venueOptions: FieldOption[] = [
  { value: "edomex", label: "Otoño 2026 - Estado de México" },
  ...academyRegistrationVenues,
];

const venueLabelOptions: FieldOption[] = [
  ...venueOptions,
  { value: "cdmx", label: "CDMX · 29 al 31 de mayo de 2026" },
  { value: "puebla", label: "Puebla - 7 junio 2026" },
];

const venueEventDates: Record<string, string> = Object.fromEntries(
  adminEvents.map((venue) => [venue.value, venue.startDate]),
);

function useAcademyRegistration() {
  const { policy } = useRegistrationPolicy();
  const [selectedVenue, setSelectedVenue] = useState(academyRegistrationVenues[0].value);
  const options = getAcademyRegistrationOptions(policy).map((venue) => ({
    ...venue,
    label: venue.disabled ? venue.label : venue.city,
  }));
  const selected = options.find((option) => option.value === selectedVenue) ?? options[0];
  const notice = selected.disabled ? selected.label : "";
  const readOnly = policy.acquisitionsClosedVenues.includes(selected.value);
  return { options, selected, selectedVenue: selected.value, setSelectedVenue, notice, readOnly };
}

type AcademyRegistration = ReturnType<typeof useAcademyRegistration>;

const registrationDashboardDateRangeOptions: Array<{ label: string; value: RegistrationDashboardDateRangeId }> = [
  { value: "season", label: "Toda la temporada" },
  { value: "today", label: "Hoy" },
  { value: "last_7_days", label: "Últimos 7 días" },
  { value: "last_30_days", label: "Últimos 30 días" },
  { value: "custom", label: "Rango personalizado" },
];

const registrationDashboardVenueMetricOptions: Array<{ label: string; value: RegistrationDashboardVenueMetric }> = [
  { value: "participants", label: "Participantes" },
  { value: "choreographies", label: "Coreografías" },
  { value: "confirmed_registrations", label: "Inscripciones confirmadas" },
  { value: "revenue", label: "Ingresos" },
  { value: "tickets", label: "Boletos vendidos" },
];

const registrationDashboardEventStatusByVenue: Record<string, string> = {
  edomex: "Registro abierto",
  veracruz: "Inscripciones abiertas",
  cdmx: "Finalizada",
  "cdmx-2027": "Inscripciones abiertas",
};

const registrationAcademyStatusOptions: FieldOption[] = [
  { value: "all", label: "Todos" },
  { value: "active", label: "Activas" },
  { value: "incomplete", label: "Incompletas" },
  { value: "inactive", label: "Inactivas" },
  { value: "archived", label: "Archivadas" },
  { value: "with_registrations", label: "Con inscripciones" },
  { value: "needs_attention", label: "Con alertas" },
];

const registrationAcademySortOptions: Array<{ label: string; value: RegistrationAcademyDirectorySort }> = [
  { value: "recent", label: "Más recientes" },
  { value: "name", label: "Nombre A-Z" },
  { value: "registrations", label: "Más inscripciones" },
  { value: "participants", label: "Más participantes" },
  { value: "pending", label: "Más pendientes" },
  { value: "alerts", label: "Más alertas" },
];

const registrationAcademyProfileTabs: Array<{ label: string; value: RegistrationAcademyProfileTab }> = [
  { value: "overview", label: "Resumen" },
  { value: "pending", label: "Pendientes y PDF" },
  { value: "participants", label: "Participantes" },
  { value: "choreographers", label: "Coreógrafos" },
  { value: "choreographies", label: "Coreografías" },
  { value: "payments", label: "Pagos" },
  { value: "tickets", label: "Boletos" },
  { value: "media", label: "Foto/Video" },
  { value: "activity", label: "Actividad" },
];

const academyOriginTypeOptions: FieldOption[] = [
  { value: "mexico", label: "México" },
  { value: "international", label: "Internacional" },
];

const mexicoStateOptions: FieldOption[] = [
  { value: "aguascalientes", label: "Aguascalientes" },
  { value: "baja_california", label: "Baja California" },
  { value: "baja_california_sur", label: "Baja California Sur" },
  { value: "campeche", label: "Campeche" },
  { value: "chiapas", label: "Chiapas" },
  { value: "chihuahua", label: "Chihuahua" },
  { value: "ciudad_de_mexico", label: "Ciudad de México" },
  { value: "coahuila", label: "Coahuila" },
  { value: "colima", label: "Colima" },
  { value: "durango", label: "Durango" },
  { value: "estado_de_mexico", label: "Estado de México" },
  { value: "guanajuato", label: "Guanajuato" },
  { value: "guerrero", label: "Guerrero" },
  { value: "hidalgo", label: "Hidalgo" },
  { value: "jalisco", label: "Jalisco" },
  { value: "michoacan", label: "Michoacán" },
  { value: "morelos", label: "Morelos" },
  { value: "nayarit", label: "Nayarit" },
  { value: "nuevo_leon", label: "Nuevo León" },
  { value: "oaxaca", label: "Oaxaca" },
  { value: "puebla", label: "Puebla" },
  { value: "queretaro", label: "Querétaro" },
  { value: "quintana_roo", label: "Quintana Roo" },
  { value: "san_luis_potosi", label: "San Luis Potosí" },
  { value: "sinaloa", label: "Sinaloa" },
  { value: "sonora", label: "Sonora" },
  { value: "tabasco", label: "Tabasco" },
  { value: "tamaulipas", label: "Tamaulipas" },
  { value: "tlaxcala", label: "Tlaxcala" },
  { value: "veracruz", label: "Veracruz" },
  { value: "yucatan", label: "Yucatán" },
  { value: "zacatecas", label: "Zacatecas" },
];

const inscriptionOrderStatusOptions: FieldOption[] = [
  { value: "pending_payment", label: "Pendiente de pago" },
  { value: "payment_reported", label: "Pendiente de confirmación" },
  { value: "paid", label: "Pagada" },
  { value: "rejected", label: "Rechazada" },
];

const paymentRejectionReasonOptions: Array<FieldOption & { value: RegistrationPaymentRejectionReason }> = [
  { value: "missing_proof", label: "No subieron comprobante" },
  { value: "incomplete_amount", label: "Pagaron un monto incompleto" },
  { value: "payment_not_found", label: "No se encontró el pago" },
  { value: "invalid_or_unreadable_proof", label: "Comprobante incorrecto o ilegible" },
];

const studentPortalModules = [
  {
    title: "Pago de inscripción",
    text: "Orden, subtotal y comprobante de la inscripción asociada a tu CURP.",
    action: "Ir a inscripción",
    href: "/inscripciones/consulta-curp",
    resourceType: "payment",
    icon: CreditCard,
  },
  {
    title: "Tienda Levitate",
    text: "Adquiere tu paquete oficial de fotografía y video.",
    action: "Ir a Foto y Video",
    href: "/tienda/foto-video",
    icon: ShoppingBag,
  },
  {
    title: "Hojas de jueceo",
    text: "Retroalimentación y resultados publicados por el equipo Levitate.",
    action: "Ver hojas",
    href: "",
    resourceType: "judge_sheet",
    icon: ClipboardList,
  },
  {
    title: "Fotos y videos",
    text: "Acceso al Drive del evento cuando el material esté disponible.",
    action: "Abrir Drive",
    href: "",
    resourceType: "media_drive",
    icon: Music2,
  },
] satisfies Array<{
  title: string;
  text: string;
  action: string;
  href: string;
  resourceType?: StudentRegistrationResource["type"];
  icon: LucideIcon;
}>;

function confirmRegistrationDelete(title: string, detail: string) {
  if (typeof window === "undefined") {
    return false;
  }

  return window.confirm(`${title}\n\n${detail}\n\nEsta accion no se puede deshacer.`);
}

function requestRegistrationDelete(path: string, payload: Record<string, unknown>) {
  return requestRegistrationApi<{ entityType?: RegistrationDeleteEntityType; id: string; ok: boolean }>(path, {
    body: JSON.stringify(payload),
    method: "DELETE",
  });
}

function DeleteIconButton({
  disabled = false,
  label,
  onClick,
}: {
  disabled?: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      aria-label={label}
      className="levitate-admin-delete-action"
      disabled={disabled}
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
      title={label}
      type="button"
    >
      <Trash2 aria-hidden="true" size={16} />
    </button>
  );
}

function getFormValue(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim();
}

function getOptionLabel(options: FieldOption[], value: string) {
  return options.find((option) => option.value === value)?.label || value;
}

function getDanceSubgenreLabel({
  genre,
  subgenre,
  subgenreDetail,
}: {
  genre?: string | null;
  subgenre?: string | null;
  subgenreDetail?: string | null;
}) {
  const normalizedSubgenre = String(subgenre || "").trim();
  const normalizedDetail = String(subgenreDetail || "").trim();

  if (normalizedSubgenre === "open_otro" && normalizedDetail) {
    return `OPEN: ${normalizedDetail}`;
  }

  if (normalizedSubgenre === "open_aerial") {
    return "OPEN: AERIAL";
  }

  return getOptionLabel(danceSubgenresByGenre[String(genre || "")] ?? [], normalizedSubgenre);
}

function getVenueLabel(venue: string) {
  return getOptionLabel(venueLabelOptions, venue);
}

function getAcademyOriginLabel({
  originCountry,
  originState,
  originType,
}: {
  originCountry?: string | null;
  originState?: string | null;
  originType?: string | null;
}) {
  if (originType === "international") {
    return originCountry || "Internacional";
  }

  return originState ? getOptionLabel(mexicoStateOptions, originState) : "México";
}

function getDanceLevelLabel(level: string | null) {
  return level ? getOptionLabel(danceLevels, level) : "No aplica";
}

const legacyProgramDivisionMap: Record<string, string> = {
  adulto: "senior",
  mini: "petite",
};

const programDivisionOrder = ["baby", "petite", "junior", "teen", "senior", "legacy", "releve"];
const programAerialLevelOrder = ["nudo", "principiante", "intermedio", "avanzado", "elite"];
const programMotionSubgenreOrder = danceSubgenresByGenre.motion.map((option) => option.value);
const programCategoryOrder: Record<string, number> = {
  solo: 0,
  duo: 1,
  dupla_1_aparato: 1,
  duo_2_aparatos: 1,
  trio: 2,
  terna_1_aparato: 2,
  trio_3_aparatos: 2,
  grupo: 3,
};
const musicDurationLimitsByDivision: Record<string, { maximumSeconds: number; minimumSeconds: number }> = {
  baby: { minimumSeconds: 120, maximumSeconds: 180 },
  junior: { minimumSeconds: 150, maximumSeconds: 210 },
  legacy: { minimumSeconds: 150, maximumSeconds: 210 },
  petite: { minimumSeconds: 120, maximumSeconds: 180 },
  releve: { minimumSeconds: 150, maximumSeconds: 210 },
  senior: { minimumSeconds: 150, maximumSeconds: 210 },
  teen: { minimumSeconds: 150, maximumSeconds: 210 },
};

type ProgramRow = {
  academyName: string;
  academyOriginCountry?: string | null;
  academyOriginState?: string | null;
  academyOriginType?: string | null;
  blockId: string;
  blockOrder: number;
  blockTitle: string;
  category: string;
  choreographers: string;
  danceId: string;
  danceTitle: string;
  division: string;
  genre: string;
  level: string;
  hasMusicUpload: boolean;
  musicDurationSeconds: number | null;
  participants: string;
  subgenre: string;
  subgenreDetail?: string | null;
  venue: string;
  program?: RegistrationDanceProgram | null;
};

type ProgramBlock = {
  id: string;
  order: number;
  title: string;
  rows: ProgramRow[];
};

function normalizeProgramDivision(division?: string) {
  const value = String(division || "").trim();
  return legacyProgramDivisionMap[value] || value;
}

function getProgramDivisionLabel(division?: string) {
  return getOptionLabel(divisions, normalizeProgramDivision(division || ""));
}

function getProgramDivisionRank(division?: string) {
  const index = programDivisionOrder.indexOf(normalizeProgramDivision(division));
  return index === -1 ? 999 : index;
}

function getParticipantDivisionFallbackAge(participant: RegistrationDanceRelation) {
  const normalizedDivision = normalizeProgramDivision(participant.division);
  const divisionAgeFallbacks: Record<string, number> = {
    baby: 6,
    petite: 10,
    junior: 13,
    teen: 17,
    senior: 39,
    legacy: 40,
    releve: 100,
  };

  return divisionAgeFallbacks[normalizedDivision] ?? -1;
}

function compareParticipantsByProgramAge(left: RegistrationDanceRelation, right: RegistrationDanceRelation) {
  const leftAge = typeof left.age === "number" ? left.age : getParticipantDivisionFallbackAge(left);
  const rightAge = typeof right.age === "number" ? right.age : getParticipantDivisionFallbackAge(right);

  if (rightAge !== leftAge) {
    return rightAge - leftAge;
  }

  return getProgramDivisionRank(right.division) - getProgramDivisionRank(left.division);
}

function getGroupDanceProgramDivision(participants: RegistrationDanceRelation[]) {
  const divisionCounts = participants.reduce<Map<string, number>>((counts, participant) => {
    const division = normalizeProgramDivision(participant.division);

    if (!division) {
      return counts;
    }

    counts.set(division, (counts.get(division) ?? 0) + 1);
    return counts;
  }, new Map());
  const divisionsByPrevalence = Array.from(divisionCounts.keys()).sort((left, right) => {
    const countDiff = (divisionCounts.get(right) ?? 0) - (divisionCounts.get(left) ?? 0);

    if (countDiff !== 0) {
      return countDiff;
    }

    return getProgramDivisionRank(right) - getProgramDivisionRank(left);
  });
  const predominantDivision = divisionsByPrevalence[0] ?? "";
  const predominantRank = getProgramDivisionRank(predominantDivision);
  const higherDivisions = Array.from(divisionCounts.keys()).filter((division) => (
    getProgramDivisionRank(division) > predominantRank
  ));
  const higherParticipantCount = higherDivisions.reduce((total, division) => total + (divisionCounts.get(division) ?? 0), 0);

  if (!predominantDivision || higherParticipantCount <= 1) {
    return predominantDivision;
  }

  const repeatedHigherDivision = higherDivisions
    .filter((division) => (divisionCounts.get(division) ?? 0) >= 2)
    .sort((left, right) => getProgramDivisionRank(right) - getProgramDivisionRank(left))[0];

  if (repeatedHigherDivision) {
    return repeatedHigherDivision;
  }

  return programDivisionOrder[predominantRank + 1] ?? predominantDivision;
}

function normalizeCurpInput(value: string) {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 18);
}

function normalizeDocumentInput(value: string) {
  return value.toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 32);
}

function parseDateInput(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));

  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return null;
  }

  return { day, month, year };
}

function calculateAgeAtDate(birthDate: string, referenceDate: string) {
  const birth = parseDateInput(birthDate);
  const reference = parseDateInput(referenceDate);

  if (!birth || !reference) {
    return null;
  }

  let age = reference.year - birth.year;

  if (reference.month < birth.month || (reference.month === birth.month && reference.day < birth.day)) {
    age -= 1;
  }

  return age >= 0 ? age : null;
}

function getDivisionFromAge(age: number) {
  if (age <= 6) {
    return "baby";
  }

  if (age <= 10) {
    return "petite";
  }

  if (age <= 13) {
    return "junior";
  }

  if (age <= 17) {
    return "teen";
  }

  if (age >= 40) {
    return "legacy";
  }

  return "senior";
}

function getParticipantClassificationForVenue<T extends RegistrationParticipant>(participant: T, venue: string) {
  const eventDate = venueEventDates[venue];
  const age = participant.birthDate && eventDate
    ? calculateAgeAtDate(participant.birthDate, eventDate)
    : null;

  if (age == null) {
    return participant;
  }

  return {
    ...participant,
    age,
    division: getDivisionFromAge(age),
  };
}

function getBirthDateFromCurp(curp: string, referenceDate: string) {
  const normalizedCurp = normalizeCurpInput(curp);

  if (normalizedCurp.length !== 18) {
    return "";
  }

  const datePart = normalizedCurp.slice(4, 10);

  if (!/^\d{6}$/.test(datePart)) {
    return "";
  }

  const yearSuffix = Number(datePart.slice(0, 2));
  const month = datePart.slice(2, 4);
  const day = datePart.slice(4, 6);
  const centuryMarker = normalizedCurp.charAt(16);
  const century = /[A-Z]/.test(centuryMarker) ? 2000 : 1900;
  const birthDate = `${century + yearSuffix}-${month}-${day}`;

  if (!parseDateInput(birthDate) || calculateAgeAtDate(birthDate, referenceDate) === null) {
    return "";
  }

  return birthDate;
}

function getProgramDivisionFromParticipants(participants: RegistrationDanceRelation[], category: string) {
  const participantsWithDivision = participants.filter((participant) => Boolean(participant.division));

  if (participantsWithDivision.length === 0) {
    return "";
  }

  const participantsByAge = [...participantsWithDivision].sort(compareParticipantsByProgramAge);

  if (category === "grupo") {
    return getGroupDanceProgramDivision(participantsByAge);
  }

  const selectedParticipant = participantsByAge[0];

  return selectedParticipant?.division ?? "";
}

function getDanceProgramDivision(dance: RegistrationDance) {
  if (dance.program) return dance.program.division;
  if (isReleveDance(dance)) {
    return "releve";
  }

  return getProgramDivisionFromParticipants(dance.participants, dance.category);
}

function isReleveDance(dance: RegistrationDance) {
  return dance.isReleve === true;
}

function getMusicDurationLimitForDance(dance: RegistrationDance) {
  const division = normalizeProgramDivision(getDanceProgramDivision(dance));
  const limit = musicDurationLimitsByDivision[division];

  return limit ? { ...limit, division } : null;
}

function formatMusicDuration(seconds: number) {
  const safeSeconds = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(safeSeconds / 60);
  const remainingSeconds = safeSeconds % 60;

  return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
}

function getMusicDurationCheck(dance: RegistrationDance, durationSeconds: number) {
  const limit = getMusicDurationLimitForDance(dance);
  const checkedDurationSeconds = Math.max(0, Math.round(durationSeconds));
  const formattedDuration = formatMusicDuration(checkedDurationSeconds);

  if (!limit) {
    return {
      durationSeconds: checkedDurationSeconds,
      message: "No pudimos determinar la división de la coreografía para validar el tiempo del reglamento.",
      status: "blocked" as const,
    };
  }

  const allowedRange = `${formatMusicDuration(limit.minimumSeconds)} a ${formatMusicDuration(limit.maximumSeconds)}`;
  const overageSeconds = Math.max(0, checkedDurationSeconds - limit.maximumSeconds);

  if (overageSeconds >= musicDurationGraceSeconds + 1) {
    return {
      durationSeconds: checkedDurationSeconds,
      message: `La duración detectada es ${formattedDuration}. No es posible recibir el archivo porque excede por ${overageSeconds} segundos el tiempo permitido (${allowedRange}).`,
      status: "blocked" as const,
    };
  }

  if (overageSeconds > 0) {
    return {
      durationSeconds: checkedDurationSeconds,
      message: `La duración detectada es ${formattedDuration}. La duración excede los tiempos estipulados en el reglamento (${allowedRange}).`,
      status: "warning" as const,
    };
  }

  return {
    durationSeconds: checkedDurationSeconds,
    message: `Duración detectada: ${formattedDuration}. Tiempo reglamentario: ${allowedRange}.`,
    status: "valid" as const,
  };
}

function getProgramBlock(dance: RegistrationDance, division: string) {
  if (dance.program) return { id: dance.program.blockId, title: dance.program.blockTitle, order: dance.program.blockOrder };
  const normalizedDivision = normalizeProgramDivision(division);

  if (dance.genre === "aereo") {
    if (normalizedDivision === "baby" || normalizedDivision === "petite") {
      return { id: 4, title: "BLOQUE 4: BABY + PETITE" };
    }

    if (normalizedDivision === "junior") {
      return { id: 5, title: "BLOQUE 5: JUNIOR" };
    }

    if (normalizedDivision === "teen" || normalizedDivision === "legacy") {
      return { id: 6, title: "BLOQUE 6: TEEN + LEGACY" };
    }

    if (normalizedDivision === "senior" || normalizedDivision === "releve") {
      return { id: 7, title: "BLOQUE 7: SENIORS + RELEVÉ" };
    }
  }

  if (normalizedDivision === "baby" || normalizedDivision === "petite") {
    return { id: 1, title: "BLOQUE 1: BABY + PETITE" };
  }

  if (normalizedDivision === "junior" || normalizedDivision === "teen") {
    return { id: 2, title: "BLOQUE 2: JUNIOR + TEEN" };
  }

  if (normalizedDivision === "senior" || normalizedDivision === "legacy" || normalizedDivision === "releve") {
    return { id: 3, title: "BLOQUE 3: SENIOR + LEGACY + RELEVÉ" };
  }

  return { id: 99, title: "SIN BLOQUE" };
}

function getAerialSubgenreRank(subgenre: string) {
  if (subgenre.startsWith("open_")) {
    return 0;
  }

  if (subgenre === "aro") {
    return 1;
  }

  if (subgenre === "tela") {
    return 3;
  }

  return 2;
}

function getMotionSubgenreRank(subgenre: string) {
  const index = programMotionSubgenreOrder.indexOf(subgenre);
  return index === -1 ? 999 : index;
}

function getAerialLevelRank(level: string) {
  const index = programAerialLevelOrder.indexOf(level);
  return index === -1 ? 999 : index;
}

function getProgramCategoryRank(category: string) {
  return programCategoryOrder[category] ?? 999;
}

function compareProgramRows(firstRow: ProgramRow, secondRow: ProgramRow) {
  const blockDifference = firstRow.blockOrder - secondRow.blockOrder;
  if (blockDifference) return blockDifference;
  if (firstRow.program && secondRow.program) return firstRow.program.position - secondRow.program.position;

  const divisionDiff = getProgramDivisionRank(firstRow.division) - getProgramDivisionRank(secondRow.division);

  if (divisionDiff !== 0) {
    return divisionDiff;
  }

  if (firstRow.genre === "aereo" || secondRow.genre === "aereo") {
    const subgenreDiff = getAerialSubgenreRank(firstRow.subgenre) - getAerialSubgenreRank(secondRow.subgenre);

    if (subgenreDiff !== 0) {
      return subgenreDiff;
    }

    const levelDiff = getAerialLevelRank(firstRow.level) - getAerialLevelRank(secondRow.level);

    if (levelDiff !== 0) {
      return levelDiff;
    }
  } else {
    const subgenreDiff = getMotionSubgenreRank(firstRow.subgenre) - getMotionSubgenreRank(secondRow.subgenre);

    if (subgenreDiff !== 0) {
      return subgenreDiff;
    }
  }

  const categoryDiff = getProgramCategoryRank(firstRow.category) - getProgramCategoryRank(secondRow.category);

  if (categoryDiff !== 0) {
    return categoryDiff;
  }

  return firstRow.danceTitle.localeCompare(secondRow.danceTitle, "es");
}

function toProgramUpper(value: unknown) {
  return String(value ?? "").toLocaleUpperCase("es-MX");
}

function toProgramHtmlValue(value: unknown, preserveCase = false) {
  return (preserveCase ? String(value ?? "") : toProgramUpper(value))
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildProgramRows(dances: RegistrationDance[], fallbackAcademyName = "") {
  const officialVenues = new Set(dances.filter((dance) => dance.program).map((dance) => dance.venue));
  return dances
    .filter((dance) => !officialVenues.has(dance.venue) || dance.program)
    .map((dance) => {
      const division = getDanceProgramDivision(dance);
      const block = getProgramBlock(dance, division);

      return {
        academyName: dance.academyName || fallbackAcademyName,
        academyOriginCountry: dance.academyOriginCountry,
        academyOriginState: dance.academyOriginState,
        academyOriginType: dance.academyOriginType,
        blockId: String(block.id),
        blockOrder: dance.program?.blockOrder ?? Number(block.id),
        blockTitle: block.title,
        category: dance.category,
        choreographers: dance.program?.choreographers ?? dance.choreographers.map((choreographer) => choreographer.fullName).join(", "),
        danceId: dance.id,
        danceTitle: dance.title,
        division,
        genre: dance.genre,
        level: dance.level || "",
        hasMusicUpload: Boolean(dance.musicUpload),
        musicDurationSeconds: dance.musicUpload?.durationSeconds ?? null,
        participants: dance.program?.participants ?? dance.participants.map((participant) => participant.fullName).join(", "),
        subgenre: dance.subgenre,
        subgenreDetail: dance.subgenreDetail || "",
        venue: dance.venue,
        program: dance.program,
      };
    })
    .sort(compareProgramRows);
}

function buildProgramBlocks(rows: ProgramRow[]) {
  const blocks = new Map<string, ProgramBlock>();

  for (const row of rows) {
    const current = blocks.get(row.blockId) ?? { id: row.blockId, order: row.blockOrder, title: row.blockTitle, rows: [] };
    current.rows.push(row);
    blocks.set(row.blockId, current);
  }

  return Array.from(blocks.values()).sort((left, right) => left.order - right.order);
}

const adminCurrencyFormatters = new Map<string, Intl.NumberFormat>();

function getAdminCurrencyFormatter(currency = "MXN") {
  const normalizedCurrency = currency.toUpperCase();
  const existingFormatter = adminCurrencyFormatters.get(normalizedCurrency);

  if (existingFormatter) {
    return existingFormatter;
  }

  const formatter = new Intl.NumberFormat(normalizedCurrency === "USD" ? "en-US" : "es-MX", {
    currency: normalizedCurrency,
    maximumFractionDigits: 0,
    style: "currency",
  });

  adminCurrencyFormatters.set(normalizedCurrency, formatter);
  return formatter;
}

function formatAdminCurrency(amount: number, currency = "MXN") {
  return getAdminCurrencyFormatter(currency).format(amount);
}

function getRegistrationOrderCurrency(order: Pick<RegistrationInscriptionOrder, "currency" | "lineItems">) {
  return order.currency || order.lineItems?.find((lineItem) => lineItem.currency)?.currency || "MXN";
}

function getRegistrationLineTitle(lineItem: RegistrationInscriptionLineItem) {
  return lineItem.title || lineItem.productName || lineItem.name || getDanceSubgenreLabel(lineItem) || "Inscripción";
}

function getRegistrationLineMeta(lineItem: RegistrationInscriptionLineItem) {
  const categoryOptions = danceCategoriesByGenre[lineItem.genre] ?? danceCategories;
  const parts = [
    getOptionLabel(danceGenres, lineItem.genre),
    getDanceSubgenreLabel(lineItem),
    getOptionLabel(categoryOptions, lineItem.category),
  ].filter(Boolean);

  if (lineItem.level) {
    parts.push(getDanceLevelLabel(lineItem.level));
  }

  return parts.join(" · ");
}

function canSubmitRegistrationOrderProof(order: RegistrationInscriptionOrder) {
  return getAdminOrderType(order) === "registration" && order.amount > 0 && (!order.proof || order.status === "rejected");
}

function formatAdminFileSize(bytes: number) {
  if (bytes >= 1000000) {
    return `${(bytes / 1000000).toFixed(1)} MB`;
  }

  return `${Math.max(1, Math.round(bytes / 1000))} KB`;
}

function getInscriptionOrderStatusLabel(status: string) {
  return getOptionLabel(inscriptionOrderStatusOptions, status);
}

function getAdminOrderType(order: Pick<RegistrationInscriptionOrder, "orderType">) {
  return order.orderType === "shop" ? "shop" : "registration";
}

function getAdminOrderTypeLabel(order: RegistrationInscriptionOrder) {
  if (isRelevePaymentOrder(order)) return "Relevé";
  return getAdminOrderType(order) === "shop" ? "Tienda" : "Inscripción";
}

function isRelevePaymentOrder(order: Pick<RegistrationInscriptionOrder, "curp">) {
  return order.curp.startsWith("RELEVE:");
}

function getInscriptionOrderConcept(order: RegistrationInscriptionOrder) {
  if (!order.lineItems?.length) {
    return getAdminOrderType(order) === "shop" ? "Compra de tienda" : "Inscripción participante";
  }

  if (getAdminOrderType(order) === "shop" && order.lineItems.length > 1) {
    return `${order.lineItems[0].title} + ${order.lineItems.length - 1}`;
  }

  return order.lineItems[0].title || (getAdminOrderType(order) === "shop" ? "Compra de tienda" : "Inscripción participante");
}

function getAdminOrderDate(order: RegistrationInscriptionOrder) {
  const rawDate = order.updatedAt || order.createdAt;
  const date = parseAdminOrderTimestamp(rawDate);

  if (Number.isNaN(date.getTime())) {
    return { date: rawDate || "Sin fecha", time: "" };
  }

  return {
    date: formatMexicoCityDate(date),
    time: formatMexicoCityTime(date),
  };
}

function parseAdminOrderTimestamp(rawDate: string) {
  // SQLite timestamps created by datetime('now') are UTC, even without a suffix.
  const value = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}(\.\d+)?$/.test(rawDate)
    ? `${rawDate.replace(" ", "T")}Z`
    : rawDate;
  return new Date(value);
}

function getAdminOrderTimestampLabel(rawDate?: string | null, fallback = "Sin fecha registrada") {
  if (!rawDate) return fallback;
  const date = parseAdminOrderTimestamp(rawDate);
  if (Number.isNaN(date.getTime())) return fallback;
  return `${formatMexicoCityDate(date)} ${formatMexicoCityTime(date)} (CDMX)`;
}

function getAdminStatusClass(status: RegistrationInscriptionOrderStatus) {
  return `registration-admin-status registration-admin-status--${status.replace("_", "-")}`;
}

function getAdminPaymentStatusLabel(status: RegistrationInscriptionOrderStatus) {
  const labels: Record<RegistrationInscriptionOrderStatus, string> = {
    paid: "Aprobado",
    payment_reported: "Pendiente de confirmación",
    pending_payment: "Falta comprobante",
    rejected: "Rechazado",
  };

  return labels[status];
}

function getParticipantRegistrationOrders(participant: RegistrationParticipant & { academyId?: string }, orders: RegistrationInscriptionOrder[]) {
  const participantCurp = normalizeCurpInput(participant.curp);

  if (!participantCurp) {
    return [];
  }

  return orders.filter((order) => getAdminOrderType(order) === "registration"
    && (!participant.academyId || participant.academyId === order.academyId)
    && normalizeCurpInput(order.curp) === participantCurp);
}

function getParticipantPaymentStatus(participant: RegistrationParticipant, orders: RegistrationInscriptionOrder[]): RegistrationParticipantPaymentStatus {
  const participantOrders = getParticipantRegistrationOrders(participant, orders);

  if (participantOrders.some((order) => order.status === "paid")) {
    return "paid";
  }

  if (participantOrders.some((order) => order.status === "payment_reported")) {
    return "payment_reported";
  }

  if (participantOrders.some((order) => order.status === "rejected")) {
    return "rejected";
  }

  if (participantOrders.some((order) => order.status === "pending_payment")) {
    return "pending_payment";
  }

  return "no_order";
}

function getParticipantPaymentStatusLabel(status: RegistrationParticipantPaymentStatus) {
  return status === "no_order" ? "Sin orden" : getAdminPaymentStatusLabel(status);
}

function getParticipantPaymentStatusClass(status: RegistrationParticipantPaymentStatus) {
  return `registration-admin-status registration-admin-status--${status.replace("_", "-")}`;
}

function getAdminDateLabel(rawDate?: string | null) {
  if (!rawDate) {
    return "Sin fecha";
  }

  const date = new Date(rawDate);

  if (Number.isNaN(date.getTime())) {
    return rawDate;
  }

  return formatMexicoCityDate(date);
}

function getAdminAcademyMovementCount(academy: RegistrationAdminAcademy) {
  return (
    academy.participantCount +
    academy.choreographerCount +
    academy.danceCount +
    academy.inscriptionOrderCount +
    academy.shopOrderCount +
    academy.musicUploadCount
  );
}

function normalizeDirectoryText(value: string | null | undefined) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function getRegistrationAcademyInitials(name: string) {
  const words = name
    .replace(/[^a-zA-ZÀ-ÿ0-9\s]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (words.length === 0) {
    return "AC";
  }

  if (words.length === 1) {
    return words[0].slice(0, 3).toUpperCase();
  }

  return words
    .slice(0, 3)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
}

function doesOrderBelongToAcademy(order: RegistrationInscriptionOrder, academy: RegistrationAdminAcademy) {
  return order.academyId === academy.id;
}

function doesParticipantBelongToAcademy(participant: RegistrationAdminParticipant, academy: RegistrationAdminAcademy) {
  return participant.academyId === academy.id;
}

function doesDanceBelongToAcademy(dance: RegistrationAdminDance, academy: RegistrationAdminAcademy) {
  return dance.academyId === academy.id;
}

function getRegistrationAcademyLocation(academy: RegistrationAdminAcademy) {
  const origin = getAcademyOriginLabel(academy);

  return {
    detail: "Origen registrado",
    label: origin,
  };
}

function getRegistrationAcademyStatusLabel(status: RegistrationAcademyDirectoryStatus) {
  const labels: Record<RegistrationAcademyDirectoryStatus, string> = {
    active: "Activa",
    archived: "Archivada",
    inactive: "Inactiva",
    incomplete: "Incompleta",
  };

  return labels[status];
}

function getRegistrationAcademyStatusClass(status: RegistrationAcademyDirectoryStatus) {
  return `registration-academies-status registration-academies-status--${status}`;
}

function getRegistrationAcademyLatestActivity({
  academy,
  choreographies,
  orders,
  participants,
}: {
  academy: RegistrationAdminAcademy;
  choreographies: RegistrationDance[];
  orders: RegistrationInscriptionOrder[];
  participants: RegistrationAdminParticipant[];
}) {
  const activities: Array<{ date: string; description: string; title: string }> = [
    {
      date: academy.updatedAt || academy.createdAt,
      description: "Ficha de academia",
      title: "Registro actualizado",
    },
    {
      date: academy.createdAt,
      description: "Alta de academia",
      title: "Registro creado",
    },
  ];

  for (const participant of participants) {
    activities.push({
      date: participant.createdAt,
      description: participant.fullName,
      title: "Participante agregado",
    });
  }

  for (const dance of choreographies) {
    activities.push({
      date: dance.createdAt,
      description: dance.title,
      title: "Coreografía registrada",
    });

    if (dance.musicUpload) {
      activities.push({
        date: dance.musicUpload.uploadedAt,
        description: dance.title,
        title: "Música cargada",
      });
    }
  }

  for (const order of orders) {
    const reference = getRegistrationInscriptionPaymentReference(order);
    const isMediaOrder = getOrderMediaItemCount(order) > 0;
    const isTicketOrder = getOrderRequestedTicketCount(order) > 0;
    const orderType = isMediaOrder ? "Foto/Video" : isTicketOrder ? "Boletos" : "Inscripción";

    if (order.status === "paid") {
      activities.push({
        date: order.reviewedAt || order.paidAt || order.updatedAt,
        description: `${orderType} · ${reference}`,
        title: "Pago confirmado",
      });
    } else if (order.status === "payment_reported") {
      activities.push({
        date: order.proof?.uploadedAt || order.updatedAt,
        description: `${orderType} · ${reference}`,
        title: "Comprobante por revisar",
      });
    } else if (order.status === "rejected") {
      activities.push({
        date: order.reviewedAt || order.updatedAt,
        description: `${orderType} · ${reference}`,
        title: "Pago rechazado",
      });
    } else {
      activities.push({
        date: order.createdAt,
        description: `${orderType} · ${reference}`,
        title: "Orden creada",
      });
    }
  }

  return activities
    .filter((activity) => Number.isFinite(Date.parse(activity.date)))
    .sort((left, right) => Date.parse(right.date) - Date.parse(left.date))[0] ?? {
    date: academy.createdAt,
    description: "Sin actividad reciente",
    title: "Registro creado",
  };
}

function getRegistrationAcademyAlerts({
  academy,
  choreographies,
  orders,
  participants,
}: {
  academy: RegistrationAdminAcademy;
  choreographies: RegistrationDance[];
  orders: RegistrationInscriptionOrder[];
  participants: RegistrationAdminParticipant[];
}) {
  const alerts: string[] = [];
  const pendingReviewCount = orders.filter((order) => order.status === "payment_reported").length;
  const pendingPaymentCount = orders.filter((order) => order.status === "pending_payment").length;
  const rejectedPaymentCount = orders.filter((order) => order.status === "rejected").length;
  const pendingTicketCount = orders.filter((order) => getOrderRequestedTicketCount(order) > 0 && order.status !== "paid").length;
  const pendingMediaCount = orders.filter((order) => getOrderMediaItemCount(order) > 0 && order.status !== "paid").length;
  const incompleteParticipantCount = participants.filter((participant) => !participant.birthDate || participant.age == null || !participant.shirtSize).length;
  const missingMusicCount = choreographies.filter((dance) => !dance.musicUpload).length;
  const hasOnlyReleveChoreographies = choreographies.length > 0 && choreographies.every(isReleveDance);

  if (!academy.contactName || !academy.email || !academy.phone) {
    alerts.push("Contacto incompleto");
  }

  if (academy.participantCount === 0 && !hasOnlyReleveChoreographies) {
    alerts.push("Sin participantes");
  }

  if (academy.danceCount === 0) {
    alerts.push("Sin coreografías");
  }

  if (pendingReviewCount > 0) {
    alerts.push(`${pendingReviewCount} comprobante(s) por revisar`);
  }

  if (pendingPaymentCount > 0) {
    alerts.push(`${pendingPaymentCount} pago(s) pendiente(s)`);
  }

  if (rejectedPaymentCount > 0) {
    alerts.push(`${rejectedPaymentCount} pago(s) rechazado(s)`);
  }

  if (pendingTicketCount > 0) {
    alerts.push(`${pendingTicketCount} orden(es) de boletos pendientes`);
  }

  if (pendingMediaCount > 0) {
    alerts.push(`${pendingMediaCount} paquete(s) Foto/Video pendientes`);
  }

  if (incompleteParticipantCount > 0) {
    alerts.push(`${incompleteParticipantCount} participante(s) incompletos`);
  }

  if (missingMusicCount > 0) {
    alerts.push(`${missingMusicCount} música(s) pendientes`);
  }

  return alerts;
}

function getRegistrationAcademyDirectoryStatus({
  academy,
  alerts,
}: {
  academy: RegistrationAdminAcademy;
  alerts: string[];
}): RegistrationAcademyDirectoryStatus {
  const userStatus = normalizeDirectoryText(academy.userStatus);

  if (userStatus.includes("archiv")) {
    return "archived";
  }

  if (userStatus.includes("inactive") || userStatus.includes("inactiv") || userStatus.includes("disabled") || userStatus.includes("suspend")) {
    return "inactive";
  }

  if (alerts.some((alert) => ["Contacto incompleto", "Sin participantes", "Sin coreografías"].includes(alert))) {
    return "incomplete";
  }

  if (getAdminAcademyMovementCount(academy) === 0) {
    return "inactive";
  }

  return "active";
}

function buildRegistrationAcademyDirectorySummary({
  academy,
  orders,
  participants,
  programDances,
}: {
  academy: RegistrationAdminAcademy;
  orders: RegistrationInscriptionOrder[];
  participants: RegistrationAdminParticipant[];
  programDances: RegistrationAdminDance[];
}): RegistrationAcademyDirectorySummary {
  const academyOrders = orders.filter((order) => doesOrderBelongToAcademy(order, academy));
  const academyParticipants = participants.filter((participant) => doesParticipantBelongToAcademy(participant, academy));
  const academyDances = programDances.filter((dance) => doesDanceBelongToAcademy(dance, academy));
  const location = getRegistrationAcademyLocation(academy);
  const registrationOrders = academyOrders.filter((order) => getAdminOrderType(order) === "registration");
  const mediaOrders = academyOrders.filter((order) => getOrderMediaItemCount(order) > 0);
  const alerts = getRegistrationAcademyAlerts({
    academy,
    choreographies: academyDances,
    orders: academyOrders,
    participants: academyParticipants,
  });

  return {
    academy,
    alerts,
    choreographies: academyDances,
    confirmedOrders: academyOrders.filter((order) => order.status === "paid"),
    confirmedRegistrationCount: registrationOrders.filter((order) => order.status === "paid").length,
    initials: getRegistrationAcademyInitials(academy.name),
    latestActivity: getRegistrationAcademyLatestActivity({
      academy,
      choreographies: academyDances,
      orders: academyOrders,
      participants: academyParticipants,
    }),
    locationDetail: location.detail,
    locationLabel: location.label,
    mediaOrders,
    orders: academyOrders,
    participants: academyParticipants,
    pendingMediaCount: mediaOrders.filter((order) => order.status === "pending_payment" || order.status === "payment_reported").length,
    pendingOrderCount: academyOrders.filter((order) => order.status === "pending_payment" || order.status === "payment_reported" || order.status === "rejected").length,
    pendingRegistrationCount: registrationOrders.filter((order) => order.status === "pending_payment" || order.status === "payment_reported").length,
    pendingTicketCount: academyOrders.filter((order) => getOrderRequestedTicketCount(order) > 0 && order.status !== "paid").length,
    registrationOrderCount: registrationOrders.length,
    status: getRegistrationAcademyDirectoryStatus({ academy, alerts }),
  };
}

function downloadRegistrationAcademiesDirectoryCsv(summaries: RegistrationAcademyDirectorySummary[], eventId: string) {
  const headers = [
    "Academia",
    "Contacto",
    "Correo",
    "Teléfono",
    "Ubicación",
    "Estado",
    "Inscripciones",
    "Confirmadas",
    "Pendientes",
    "Participantes",
    "Coreógrafos",
    "Coreografías",
    "Órdenes tienda",
    "Última actividad",
    "Alertas",
  ];
  const rows = summaries.map((summary) => [
    summary.academy.name,
    summary.academy.contactName,
    summary.academy.email,
    summary.academy.phone ?? "",
    summary.locationLabel,
    getRegistrationAcademyStatusLabel(summary.status),
    summary.registrationOrderCount,
    summary.confirmedRegistrationCount,
    summary.pendingRegistrationCount,
    summary.academy.participantCount,
    summary.academy.choreographerCount,
    summary.academy.danceCount,
    summary.academy.shopOrderCount,
    `${summary.latestActivity.title} · ${getAdminDateLabel(summary.latestActivity.date)}`,
    summary.alerts.join(" | "),
  ]);
  const csv = [headers, ...rows].map((row) => row.map(toRegistrationCsvValue).join(",")).join("\n");
  const blob = createUtf8EncodedBlob(csv, "text/csv;charset=utf-8");
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `levitate-academias-directorio-${eventId}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

function getAdminParticipantGroups(participants: RegistrationAdminParticipant[]) {
  const groupMap = new Map<string, RegistrationAdminParticipant[]>();

  for (const participant of participants) {
    const key = participant.academyId || participant.academyName;
    const current = groupMap.get(key) ?? [];

    current.push(participant);
    groupMap.set(key, current);
  }

  return Array.from(groupMap.entries())
    .map(([key, groupParticipants]) => ({
      academyName: groupParticipants[0]?.academyName || "Sin academia",
      key,
      originLabel: getAcademyOriginLabel({
        originCountry: groupParticipants[0]?.academyOriginCountry,
        originState: groupParticipants[0]?.academyOriginState,
        originType: groupParticipants[0]?.academyOriginType,
      }),
      participants: groupParticipants.sort((left, right) => left.fullName.localeCompare(right.fullName, "es")),
      venues: Array.from(new Set(groupParticipants.flatMap((participant) => participant.eventVenues))),
    }))
    .sort((left, right) => left.academyName.localeCompare(right.academyName, "es"));
}

function getAdminParticipantTotals(participants: RegistrationAdminParticipant[], orders: RegistrationInscriptionOrder[], academyCount?: number) {
  const groups = getAdminParticipantGroups(participants);
  const visibleAcademyCount = academyCount ?? groups.length;

  return participants.reduce(
    (totals, participant) => {
      const status = getParticipantPaymentStatus(participant, orders);

      return {
        academies: visibleAcademyCount,
        paid: totals.paid + (status === "paid" ? 1 : 0),
        participants: totals.participants + 1,
        pending: totals.pending + (status === "payment_reported" || status === "pending_payment" ? 1 : 0),
        releveTeachers: totals.releveTeachers + (participant.isReleveTeacher ? 1 : 0),
        withoutOrder: totals.withoutOrder + (status === "no_order" ? 1 : 0),
      };
    },
    {
      academies: visibleAcademyCount,
      paid: 0,
      participants: 0,
      pending: 0,
      releveTeachers: 0,
      withoutOrder: 0,
    },
  );
}

function getParticipantCurrentRegistrationOrders(participant: RegistrationParticipant, orders: RegistrationInscriptionOrder[]) {
  const participantOrders = getParticipantRegistrationOrders(participant, orders);
  const currentOrders = participantOrders.filter((order) => order.status !== "rejected");

  return currentOrders.length > 0 ? currentOrders : participantOrders;
}

function getParticipantTicketOrders(participant: RegistrationParticipant & { academyId?: string }, orders: RegistrationInscriptionOrder[]) {
  const participantCurp = normalizeCurpInput(participant.curp);

  if (!participantCurp) {
    return [];
  }

  return orders.filter(
    (order) =>
      getAdminOrderType(order) === "shop" &&
      (!participant.academyId || participant.academyId === order.academyId) &&
      normalizeCurpInput(order.curp) === participantCurp &&
      getOrderRequestedTicketCount(order) > 0,
  );
}

function getParticipantRegisteredDances(participant: RegistrationAdminParticipant, dances: RegistrationAdminDance[]) {
  return dances
    .filter(
      (dance) =>
        dance.academyId === participant.academyId &&
        dance.participants.some((relation) => relation.id === participant.id),
    )
    .sort((left, right) => left.title.localeCompare(right.title, "es"));
}

function getDanceDisciplineLabel(dance: Pick<RegistrationDance, "genre" | "subgenre" | "subgenreDetail">) {
  return [getOptionLabel(danceGenres, dance.genre), getDanceSubgenreLabel(dance)]
    .filter(Boolean)
    .join(" · ");
}

function getParticipantDisciplineLabel(dances: RegistrationDance[], registrationOrders: RegistrationInscriptionOrder[]) {
  const danceLabels = Array.from(new Set(dances.map(getDanceDisciplineLabel).filter(Boolean)));

  if (danceLabels.length > 0) {
    return danceLabels.length === 1 ? danceLabels[0] : `${danceLabels[0]} +${danceLabels.length - 1}`;
  }

  const lineLabels = Array.from(
    new Set(
      registrationOrders
        .flatMap((order) => order.lineItems ?? [])
        .map((lineItem) => [getOptionLabel(danceGenres, lineItem.genre), getDanceSubgenreLabel(lineItem)].filter(Boolean).join(" · "))
        .filter(Boolean),
    ),
  );

  if (lineLabels.length > 0) {
    return lineLabels.length === 1 ? lineLabels[0] : `${lineLabels[0]} +${lineLabels.length - 1}`;
  }

  return "Sin coreografía";
}

function getParticipantConfirmedPaymentAmount(registrationOrders: RegistrationInscriptionOrder[]) {
  return registrationOrders.reduce((total, order) => {
    if (order.status !== "paid") {
      return total;
    }

    return total + Math.max(0, Number(order.paidAmount || order.amount || 0));
  }, 0);
}

function getParticipantRegistrationTotal(registrationOrders: RegistrationInscriptionOrder[], confirmedPaymentAmount: number) {
  const orderTotal = registrationOrders.reduce((total, order) => total + Math.max(0, Number(order.amount || 0)), 0);

  return Math.max(orderTotal, confirmedPaymentAmount);
}

function getParticipantPaymentPercent({
  confirmedPaymentAmount,
  hasPaidRegistrationOrder,
  registrationTotal,
}: {
  confirmedPaymentAmount: number;
  hasPaidRegistrationOrder: boolean;
  registrationTotal: number;
}) {
  if (registrationTotal <= 0) {
    return hasPaidRegistrationOrder ? 100 : 0;
  }

  return Math.min(100, Math.round((confirmedPaymentAmount / registrationTotal) * 100));
}

function getParticipantOperationalStatus(paymentPercent: number, confirmedTicketCount: number): RegistrationParticipantOperationalStatus {
  const hasMinimumPayment = paymentPercent >= PARTICIPANT_REGISTRATION_PAYMENT_MINIMUM_PERCENT;
  const hasMinimumTickets = confirmedTicketCount >= TICKET_BLOCK_MINIMUM;

  if (hasMinimumPayment && hasMinimumTickets) {
    return "registered";
  }

  if (!hasMinimumPayment && hasMinimumTickets) {
    return "pending_payment";
  }

  if (hasMinimumPayment && !hasMinimumTickets) {
    return "pending_tickets";
  }

  return "incomplete";
}

function getParticipantOperationalStatusLabel(status: RegistrationParticipantOperationalStatus) {
  const labels: Record<RegistrationParticipantOperationalStatus, string> = {
    incomplete: "Incompleto",
    pending_payment: "Pendiente de pago",
    pending_tickets: "Pendiente de boletos",
    registered: "Registrado",
  };

  return labels[status];
}

function getParticipantOperationalStatusClass(status: RegistrationParticipantOperationalStatus) {
  return `registration-participant-status registration-participant-status--${status.replace("_", "-")}`;
}

function getParticipantRequirementCopy(paymentPercent: number, confirmedTicketCount: number) {
  const missingPaymentPercent = Math.max(0, PARTICIPANT_REGISTRATION_PAYMENT_MINIMUM_PERCENT - paymentPercent);
  const missingTickets = Math.max(0, TICKET_BLOCK_MINIMUM - confirmedTicketCount);
  const missingRequirements = [];

  if (missingPaymentPercent > 0) {
    missingRequirements.push(`${missingPaymentPercent}% restante de pago`);
  }

  if (missingTickets > 0) {
    missingRequirements.push(`Falta${missingTickets === 1 ? "" : "n"} ${missingTickets} boleto${missingTickets === 1 ? "" : "s"}`);
  }

  return {
    missingPaymentPercent,
    missingRequirements,
    statusDetail: missingRequirements.length > 0 ? missingRequirements.join(" · ") : "Cumple pago mínimo y boletos",
  };
}

function getParticipantTicketProgressLabel(confirmedTicketCount: number) {
  if (confirmedTicketCount >= TICKET_BLOCK_MINIMUM) {
    return "Requisito completo";
  }

  if (confirmedTicketCount > 0) {
    const missingTickets = TICKET_BLOCK_MINIMUM - confirmedTicketCount;

    return `Falta${missingTickets === 1 ? "" : "n"} ${missingTickets}`;
  }

  return "Sin boletos confirmados";
}

function getParticipantOrderActivityTitle(order: RegistrationInscriptionOrder) {
  const isTicketOrder = getAdminOrderType(order) === "shop" && getOrderRequestedTicketCount(order) > 0;
  const prefix = isTicketOrder ? "Boletos" : "Inscripción";
  const labels: Record<RegistrationInscriptionOrderStatus, string> = {
    paid: `${prefix} confirmado${isTicketOrder ? "s" : ""}`,
    payment_reported: `${prefix} por revisar`,
    pending_payment: `${prefix} pendiente de pago`,
    rejected: `${prefix} rechazado${isTicketOrder ? "s" : ""}`,
  };

  return labels[order.status];
}

function getParticipantLatestActivity(
  participant: RegistrationAdminParticipant,
  registrationOrders: RegistrationInscriptionOrder[],
  ticketOrders: RegistrationInscriptionOrder[],
  dances: RegistrationDance[],
): RegistrationParticipantActivity {
  const activities: RegistrationParticipantActivity[] = [
    {
      date: participant.createdAt,
      detail: "Ficha de participante",
      title: "Registro creado",
    },
  ];

  for (const order of [...registrationOrders, ...ticketOrders]) {
    activities.push({
      date: order.updatedAt || order.createdAt,
      detail: getRegistrationInscriptionPaymentReference(order),
      orderId: order.id,
      title: getParticipantOrderActivityTitle(order),
    });
  }

  for (const dance of dances) {
    activities.push({
      date: dance.createdAt,
      detail: dance.title,
      title: "Coreografía registrada",
    });
  }

  return activities.sort((left, right) => Date.parse(right.date) - Date.parse(left.date))[0] ?? activities[0];
}

function getParticipantOperationalRows(
  participants: RegistrationAdminParticipant[],
  orders: RegistrationInscriptionOrder[],
  dances: RegistrationAdminDance[],
): RegistrationParticipantOperationalRow[] {
  return participants
    .map((participant) => {
      const registeredDances = getParticipantRegisteredDances(participant, dances);
      const registrationOrders = getParticipantCurrentRegistrationOrders(participant, orders);
      const ticketOrders = getParticipantTicketOrders(participant, orders);
      const confirmedPaymentAmount = getParticipantConfirmedPaymentAmount(registrationOrders);
      const registrationTotal = getParticipantRegistrationTotal(registrationOrders, confirmedPaymentAmount);
      const paymentPercent = getParticipantPaymentPercent({
        confirmedPaymentAmount,
        hasPaidRegistrationOrder: registrationOrders.some((order) => order.status === "paid"),
        registrationTotal,
      });
      const confirmedTicketCount = ticketOrders.reduce(
        (total, order) => total + (order.status === "paid" ? getOrderRequestedTicketCount(order) : 0),
        0,
      );
      const pendingTicketCount = ticketOrders.reduce(
        (total, order) =>
          total +
          (order.status === "pending_payment" || order.status === "payment_reported" ? getOrderRequestedTicketCount(order) : 0),
        0,
      );
      const rejectedTicketCount = ticketOrders.reduce(
        (total, order) => total + (order.status === "rejected" ? getOrderRequestedTicketCount(order) : 0),
        0,
      );
      const { missingPaymentPercent, missingRequirements, statusDetail } = getParticipantRequirementCopy(paymentPercent, confirmedTicketCount);
      const discipline = getParticipantDisciplineLabel(registeredDances, registrationOrders);

      return {
        allOrders: [...registrationOrders, ...ticketOrders].sort((left, right) => Date.parse(right.updatedAt || right.createdAt) - Date.parse(left.updatedAt || left.createdAt)),
        confirmedPaymentAmount,
        confirmedTicketCount,
        discipline,
        disciplineKey: normalizeDirectoryText(discipline),
        latestActivity: getParticipantLatestActivity(participant, registrationOrders, ticketOrders, registeredDances),
        missingPaymentPercent,
        missingRequirements,
        participant,
        paymentPercent,
        pendingTicketCount,
        progressPercent: Math.min(100, paymentPercent),
        registeredDances,
        registrationOrders,
        registrationTotal,
        rejectedTicketCount,
        status: getParticipantOperationalStatus(paymentPercent, confirmedTicketCount),
        statusDetail,
        ticketOrders,
        ticketProgressLabel: getParticipantTicketProgressLabel(confirmedTicketCount),
      };
    })
    .sort((left, right) => {
      const statusPriority: Record<RegistrationParticipantOperationalStatus, number> = {
        incomplete: 0,
        pending_payment: 1,
        pending_tickets: 2,
        registered: 3,
      };
      const priorityDiff = statusPriority[left.status] - statusPriority[right.status];

      if (priorityDiff !== 0) {
        return priorityDiff;
      }

      return left.participant.fullName.localeCompare(right.participant.fullName, "es");
    });
}

function isMp3File(file: File) {
  const normalizedName = file.name.toLowerCase();
  const normalizedType = file.type.toLowerCase();

  return normalizedName.endsWith(".mp3") && (!normalizedType || normalizedType === "audio/mpeg" || normalizedType === "audio/mp3");
}

function readMusicFileAsDataUrl(file: File) {
  return new Promise<{ contentType: string; dataUrl: string; fileName: string; fileSize: number }>((resolve, reject) => {
    if (file.size > maxMusicUploadBytes) {
      reject(new Error("La canción debe pesar menos de 12 MB."));
      return;
    }

    if (!isMp3File(file)) {
      reject(new Error("Solo se aceptan archivos en formato MP3."));
      return;
    }

    const reader = new FileReader();

    reader.onerror = () => reject(new Error("No pudimos leer la canción."));
    reader.onload = () =>
      resolve({
        contentType: file.type || "audio/mpeg",
        dataUrl: String(reader.result),
        fileName: file.name,
        fileSize: file.size,
      });
    reader.readAsDataURL(file);
  });
}

function readMusicDuration(file: File) {
  return new Promise<number>((resolve, reject) => {
    const audio = document.createElement("audio");
    const objectUrl = URL.createObjectURL(file);

    const cleanup = () => {
      audio.removeAttribute("src");
      audio.load();
      URL.revokeObjectURL(objectUrl);
    };

    audio.preload = "metadata";
    audio.onloadedmetadata = () => {
      const duration = audio.duration;
      cleanup();

      if (!Number.isFinite(duration) || duration <= 0) {
        reject(new Error("No pudimos verificar la duración del archivo."));
        return;
      }

      resolve(duration);
    };
    audio.onerror = () => {
      cleanup();
      reject(new Error("No pudimos verificar la duración del archivo."));
    };
    audio.src = objectUrl;
  });
}

function readPaymentProofFileAsDataUrl(file: File) {
  return new Promise<{ contentType: string; dataUrl: string; fileName: string; fileSize: number }>((resolve, reject) => {
    if (file.size > maxPaymentProofBytes) {
      reject(new Error("El comprobante debe pesar menos de 1.8 MB."));
      return;
    }

    if (!allowedPaymentProofTypes.includes(file.type)) {
      reject(new Error("Solo se aceptan JPG, PNG, WEBP o PDF."));
      return;
    }

    const reader = new FileReader();

    reader.onerror = () => reject(new Error("No pudimos leer el comprobante."));
    reader.onload = () =>
      resolve({
        contentType: file.type,
        dataUrl: String(reader.result),
        fileName: file.name,
        fileSize: file.size,
      });
    reader.readAsDataURL(file);
  });
}

function getPaymentRejectionReasonLabel(reason?: string | null) {
  return getOptionLabel(paymentRejectionReasonOptions, reason || "");
}

function getDefaultPaymentRejectionReason(order: RegistrationInscriptionOrder): RegistrationPaymentRejectionReason {
  if (!order.proof) {
    return "missing_proof";
  }

  if (order.paidAmount > 0 && order.paidAmount < order.amount) {
    return "incomplete_amount";
  }

  return "invalid_or_unreadable_proof";
}

function getRegistrationInscriptionPaymentReference(
  order: Pick<RegistrationInscriptionOrder, "curp" | "lineItems" | "orderType" | "paymentReference" | "reference">,
) {
  if (order.paymentReference) {
    return order.paymentReference;
  }

  if (getAdminOrderType(order) === "shop") {
    return getAdminShopPaymentReference(order);
  }

  const curpCode = getAdminPaymentCurpCode(order.curp);

  return curpCode ? `INS-${curpCode}` : order.reference;
}

function getAdminPaymentCurpCode(curp: string) {
  const normalizedCurp = String(curp || "").replace(/[^a-zA-Z0-9]/g, "").toUpperCase();

  return `${normalizedCurp.slice(0, 4)}${normalizedCurp.slice(-4)}`.replace(/[^A-Z0-9]/g, "");
}

function getAdminShopPaymentReference(order: Pick<RegistrationInscriptionOrder, "curp" | "lineItems" | "reference">) {
  const prefix = getAdminShopPaymentReferencePrefix(order.lineItems ?? []);
  const normalizedReference = order.reference.toUpperCase();
  const compactMatch = normalizedReference.match(/^(?:FV|BOL|SHOP)-([A-Z0-9]{4,16})$/);

  if (compactMatch) {
    return `${prefix}-${compactMatch[1].slice(0, 8)}`;
  }

  const referenceParts = normalizedReference
    .split("-")
    .map((part) => part.replace(/[^A-Z0-9]/g, ""))
    .filter(Boolean);
  const trailingCode = referenceParts[referenceParts.length - 1]?.slice(-4) || normalizedReference.replace(/[^A-Z0-9]/g, "").slice(-4);
  const curpPrefix = String(order.curp || "").replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 4) || "PAGO";

  return `${prefix}-${curpPrefix}${trailingCode || "0000"}`;
}

function getAdminShopPaymentReferencePrefix(lineItems: RegistrationInscriptionLineItem[]) {
  const hasMedia = lineItems.some((lineItem) => (
    lineItem.itemType === "media" ||
    lineItem.productCategory?.toLowerCase().includes("fotograf") ||
    lineItem.productId?.startsWith("photo-")
  ));
  const hasTickets = lineItems.some((lineItem) => (
    lineItem.itemType === "ticket" ||
    lineItem.productCategory?.toLowerCase().includes("boleto") ||
    lineItem.productId?.startsWith("ticket-")
  ));

  if (hasMedia && !hasTickets) {
    return "FV";
  }

  if (hasTickets && !hasMedia) {
    return "BOL";
  }

  return "SHOP";
}

function buildPaymentRejectionMessage(order: RegistrationInscriptionOrder, reason: RegistrationPaymentRejectionReason) {
  const amount = formatAdminCurrency(order.amount, getRegistrationOrderCurrency(order));

  const messages: Record<RegistrationPaymentRejectionReason, string> = {
    incomplete_amount: `El monto recibido es menor al total de ${amount}. ¿Nos ayudas completando la diferencia? Si algo no coincide con tu pago, escríbenos y lo revisamos contigo.`,
    invalid_or_unreadable_proof:
      "Aún no pudimos validar el comprobante. ¿Nos ayudas cargando una imagen legible del comprobante que corresponde a esta orden?",
    missing_proof:
      "Aún no vemos el comprobante en tu orden. Si ya realizaste el pago, ¿nos ayudas a cargarlo para revisarlo?",
    payment_not_found:
      "Todavía no hemos podido identificar la transferencia con esta referencia. ¿Nos ayudas revisando los datos y compartiendo el comprobante? Con esa información podremos revisarlo contigo.",
  };

  return messages[reason];
}

function getRegistrationOrderWhatsAppPhone(order: RegistrationInscriptionOrder) {
  const rawPhone = order.buyerPhone || `${order.buyerPhoneCountryCode ?? ""}${order.buyerPhoneNumber ?? ""}`;
  const phone = rawPhone.replace(/\D/g, "");

  if (phone.startsWith("00")) {
    return phone.slice(2);
  }

  return phone.length >= 8 ? phone : "";
}

function getRegistrationOrderBuyerLabel(order: RegistrationInscriptionOrder) {
  if (isRelevePaymentOrder(order)) return order.academyName;
  return order.buyerName?.trim() || "Nombre no registrado";
}

function getRegistrationOrderBuyerMeta(order: RegistrationInscriptionOrder) {
  const phone = order.buyerPhone || `${order.buyerPhoneCountryCode ?? ""}${order.buyerPhoneNumber ?? ""}`;
  const details = [order.buyerEmail, phone].filter(Boolean);
  return details.length ? details.join(" · ") : "Sin contacto registrado";
}

function buildWhatsAppUrl(phone: string, message: string) {
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

function buildInscriptionProofCorrectionUrl(order: RegistrationInscriptionOrder) {
  if (typeof window === "undefined" || getAdminOrderType(order) !== "registration") {
    return "";
  }

  if (isRelevePaymentOrder(order)) {
    return new URL("/registro/academias?seccion=releve", window.location.origin).toString();
  }

  const url = new URL("/inscripciones/consulta-curp", window.location.origin);
  url.searchParams.set("curp", order.curp);
  url.searchParams.set("orderId", order.id);
  url.searchParams.set("upload", "proof");

  return url.toString();
}

function buildShopTicketDeliveryUrl(order: RegistrationInscriptionOrder) {
  if (typeof window === "undefined" || getAdminOrderType(order) !== "shop" || !order.accessToken || !order.tickets?.length) {
    return "";
  }

  const url = new URL("/taquilla", window.location.origin);
  url.searchParams.set("accessKey", order.accessToken);
  url.searchParams.set("orderId", order.id);
  url.searchParams.set("tickets", "1");

  return url.toString();
}

function buildShopProofCorrectionUrl(order: RegistrationInscriptionOrder) {
  if (typeof window === "undefined" || getAdminOrderType(order) !== "shop" || !order.accessToken) {
    return "";
  }

  const url = new URL(getShopProofCorrectionPath(order.lineItems ?? []), window.location.origin);
  url.searchParams.set("accessKey", order.accessToken);
  url.searchParams.set("orderId", order.id);
  url.searchParams.set("upload", "proof");

  return url.toString();
}

function buildPaymentApprovalWhatsAppMessage(order: RegistrationInscriptionOrder) {
  const amount = formatAdminCurrency(order.paidAmount || order.amount, getRegistrationOrderCurrency(order));
  const paymentReference = getRegistrationInscriptionPaymentReference(order);
  const ticketCount = order.tickets?.length ?? 0;
  const isShopOrder = getAdminOrderType(order) === "shop";
  const isReleveOrder = isRelevePaymentOrder(order);
  const ticketDeliveryUrl = buildShopTicketDeliveryUrl(order);
  const ticketLines =
    ticketCount > 0
      ? [
          ticketCount === 1 ? "Tu boleto ya está listo." : `Tus ${ticketCount} boletos ya están listos.`,
          ...(ticketDeliveryUrl ? ["", "Puedes ver y descargar tus accesos con QR aquí:", ticketDeliveryUrl] : []),
        ]
      : isShopOrder
        ? ["Tu compra quedó confirmada."]
        : [isReleveOrder ? "Tu inscripción Relevé quedó confirmada." : "Tu inscripción quedó confirmada."];

  return [
    "¡Hola! Somos el equipo de Levitate MX 💗",
    "",
    `¡Tu pago ${isShopOrder ? "de tienda" : isReleveOrder ? "de Relevé" : "de inscripción"} de ${order.participantName} ya está aprobado!`,
    "",
    `Orden: ${paymentReference}`,
    `Monto confirmado: ${amount}`,
    `Academia: ${order.academyName}`,
    "",
    ...ticketLines,
    "",
    "Gracias por ser parte de Levitate. Si tienes alguna duda, escríbenos; con gusto te ayudamos.",
  ].join("\n");
}

function buildPaymentCorrectionWhatsAppMessage(order: RegistrationInscriptionOrder, correctionMessage: string) {
  const isShopOrder = getAdminOrderType(order) === "shop";
  const isReleveOrder = isRelevePaymentOrder(order);
  const paymentReference = getRegistrationInscriptionPaymentReference(order);
  const message =
    (order.rejectionMessage || correctionMessage || buildPaymentRejectionMessage(order, order.rejectionReason ?? getDefaultPaymentRejectionReason(order))).trim();
  const correctionUrl = isShopOrder
    ? buildShopProofCorrectionUrl(order)
    : buildInscriptionProofCorrectionUrl(order);
  const correctionLinkLines = correctionUrl
    ? ["", "Puedes cargar el comprobante aquí:", correctionUrl]
    : [];

  return [
    "¡Hola! Somos el equipo de Levitate MX 💗",
    "",
    `Te escribimos sobre la ${isShopOrder ? "compra" : isReleveOrder ? "inscripción Relevé" : "inscripción"} de ${order.participantName} para ayudarte a completar la validación del pago.`,
    "",
    message,
    "",
    `Orden: ${paymentReference}`,
    `Monto: ${formatAdminCurrency(order.amount, getRegistrationOrderCurrency(order))}`,
    `Concepto: ${paymentReference}`,
    ...correctionLinkLines,
    "",
    correctionUrl
      ? "Cuando lo hayas cargado, avísanos por aquí para revisarlo."
      : "Cuando tengas el comprobante, compártelo por aquí para revisarlo.",
    "",
    "Gracias por tu apoyo. Si necesitas ayuda con este paso, escríbenos y lo vemos contigo.",
  ].join("\n");
}

function getAdminOrderMessageTemplates(order: RegistrationInscriptionOrder) {
  let correctionUrl = buildInscriptionProofCorrectionUrl(order);
  if (getAdminOrderType(order) === "shop") {
    correctionUrl = buildShopProofCorrectionUrl(order);
  }
  return buildOrderMessageTemplates({
    status: order.status,
    participantName: order.participantName,
    academyName: order.academyName,
    reference: getRegistrationInscriptionPaymentReference(order),
    venueLabel: getVenueLabel(order.venue),
    amountLabel: formatAdminCurrency(order.amount, getRegistrationOrderCurrency(order)),
    hasProof: Boolean(order.proof),
    correctionUrl,
    approvalBody: order.status === "paid" ? buildPaymentApprovalWhatsAppMessage(order) : "",
    rejectionBody: order.status === "rejected"
      ? buildPaymentCorrectionWhatsAppMessage(order, buildPaymentRejectionMessage(order, getDefaultPaymentRejectionReason(order)))
      : "",
    ticketDeliveryUrl: order.status === "paid" ? buildShopTicketDeliveryUrl(order) : "",
    ticketLabels: Array.from(new Set((order.tickets ?? []).filter((ticket) => ticket.status !== "cancelled").map((ticket) => ticket.ticketLabel))),
  });
}

function getAcademyPendingSources(summary: RegistrationAcademyDirectorySummary): AcademyPendingSources {
  return {
    academy: summary.academy,
    selectedVenue: summary.academy.eventVenues.length === 1 ? summary.academy.eventVenues[0] : undefined,
    participants: summary.participants,
    dances: summary.choreographies.map((dance) => ({
      id: dance.id, academyId: summary.academy.id, title: dance.title,
      venue: dance.venue, venueLabel: getVenueLabel(dance.venue),
      categoryLabel: isReleveDance(dance) ? "Relevé" : getOptionLabel(danceCategories, dance.category),
      isReleve: isReleveDance(dance), hasMusic: Boolean(dance.musicUpload),
      participantIds: dance.participants.map((person) => person.id), choreographerCount: dance.choreographers.length,
    })),
    orders: summary.orders.map((order) => ({
      id: order.id, academyId: order.academyId, curp: order.curp, participantName: order.participantName,
      venue: order.venue, venueLabel: getVenueLabel(order.venue), reference: getRegistrationInscriptionPaymentReference(order),
      status: order.status, kind: getAdminOrderType(order), amount: order.amount, paidAmount: order.paidAmount,
      currency: getRegistrationOrderCurrency(order), hasProof: Boolean(order.proof), rejectionMessage: order.rejectionMessage,
      ticketCount: getOrderRequestedTicketCount(order), cancelledTicketCount: (order.tickets ?? []).filter((ticket) => ticket.status === "cancelled").length,
      danceIds: (order.lineItems ?? []).map((line) => line.id), concept: getInscriptionOrderConcept(order),
    })),
    ticketMinimum: TICKET_BLOCK_MINIMUM,
    portalUrl: typeof window === "undefined" ? "/inscripciones" : new URL("/inscripciones", window.location.origin).toString(),
  };
}

function isAdminTicketLineItem(lineItem: RegistrationInscriptionLineItem) {
  const category = String(lineItem.productCategory || lineItem.category || "").toLowerCase();
  const itemType = String(lineItem.itemType || "").toLowerCase();
  const lineType = String(lineItem.type || "").toLowerCase();
  const visual = String(lineItem.visual || "").toLowerCase();
  const productId = String(lineItem.productId || lineItem.id || "").toLowerCase();

  return category === "boletos" || category === "tickets" || itemType === "ticket" || lineType === "ticket" || visual === "ticket" || productId.startsWith("ticket-");
}

function getAdminTicketLineQuantity(lineItem: RegistrationInscriptionLineItem) {
  const quantity = Number(lineItem.quantity ?? lineItem.qty ?? lineItem.count ?? 1);

  if (!Number.isFinite(quantity) || quantity < 1) {
    return 1;
  }

  return Math.min(100, Math.floor(quantity));
}

function getOrderRequestedTicketCount(order: RegistrationInscriptionOrder) {
  const lineItemCount = (order.lineItems ?? []).reduce((total, lineItem) => {
    if (!isAdminTicketLineItem(lineItem)) {
      return total;
    }

    return total + getAdminTicketLineQuantity(lineItem);
  }, 0);

  return Math.max(lineItemCount, order.tickets?.length ?? 0);
}

function isAdminMediaLineItem(lineItem: RegistrationInscriptionLineItem) {
  const category = String(lineItem.productCategory || lineItem.category || "").toLowerCase();
  const itemType = String(lineItem.itemType || "").toLowerCase();
  const lineType = String(lineItem.type || "").toLowerCase();
  const visual = String(lineItem.visual || "").toLowerCase();
  const productId = String(lineItem.productId || lineItem.id || "").toLowerCase();

  return (
    itemType === "media" ||
    lineType === "media" ||
    visual === "photo" ||
    category.includes("foto") ||
    category.includes("video") ||
    productId.startsWith("photo-") ||
    productId.startsWith("media-")
  );
}

function getOrderMediaLineItems(order: RegistrationInscriptionOrder) {
  return (order.lineItems ?? []).filter(isAdminMediaLineItem);
}

function getOrderMediaItemCount(order: RegistrationInscriptionOrder) {
  return getOrderMediaLineItems(order).reduce((total, lineItem) => total + getAdminTicketLineQuantity(lineItem), 0);
}

function getOrderMediaConcept(order: RegistrationInscriptionOrder) {
  const mediaItems = getOrderMediaLineItems(order);

  if (mediaItems.length === 0) {
    return getInscriptionOrderConcept(order);
  }

  return mediaItems
    .map((lineItem) => {
      const quantity = getAdminTicketLineQuantity(lineItem);
      const label = lineItem.productName || lineItem.title || lineItem.name || "Foto/Video";

      return quantity > 1 ? `${label} x${quantity}` : label;
    })
    .join(", ");
}

function getOrderMediaChoreographyLabel(order: RegistrationInscriptionOrder) {
  const choreographyTitles = getOrderMediaLineItems(order)
    .map((lineItem) => lineItem.danceTitle?.trim())
    .filter((danceTitle): danceTitle is string => Boolean(danceTitle));
  const uniqueChoreographyTitles = Array.from(new Set(choreographyTitles));

  return uniqueChoreographyTitles.length > 0
    ? uniqueChoreographyTitles.join(", ")
    : "Sin coreografía registrada";
}

function getOrderMediaBlockLabel(order: RegistrationInscriptionOrder, dances: RegistrationDance[]) {
  const dancesById = new Map(dances.map((dance) => [dance.id, dance]));
  const blockLabels = getOrderMediaLineItems(order)
    .map((lineItem) => {
      const program = lineItem.danceId ? dancesById.get(lineItem.danceId)?.program : null;
      const blockTitle = program?.blockTitle?.trim();
      const blockId = program?.blockId?.trim();

      return blockTitle || (blockId ? `Bloque ${blockId.toUpperCase()}` : "");
    })
    .filter((blockLabel): blockLabel is string => Boolean(blockLabel));
  const uniqueBlockLabels = Array.from(new Set(blockLabels));

  return uniqueBlockLabels.length > 0
    ? uniqueBlockLabels.join(", ")
    : "Sin bloque asignado";
}

function getMediaDashboardTotals(orders: RegistrationInscriptionOrder[]) {
  return orders.reduce(
    (totals, order) => ({
      amount: totals.amount + order.amount,
      orderCount: totals.orderCount + 1,
      paid: totals.paid + (order.status === "paid" ? 1 : 0),
      pending: totals.pending + (order.status === "pending_payment" || order.status === "payment_reported" ? 1 : 0),
      proofCount: totals.proofCount + (order.proof ? 1 : 0),
      requestedItems: totals.requestedItems + getOrderMediaItemCount(order),
      rejected: totals.rejected + (order.status === "rejected" ? 1 : 0),
    }),
    {
      amount: 0,
      orderCount: 0,
      paid: 0,
      pending: 0,
      proofCount: 0,
      requestedItems: 0,
      rejected: 0,
    },
  );
}

function getTicketDashboardRows(orders: RegistrationInscriptionOrder[]) {
  const rowMap = new Map<string, TicketDashboardRow>();

  for (const order of orders) {
    const requestedTickets = getOrderRequestedTicketCount(order);

    if (requestedTickets === 0) {
      continue;
    }

    const normalizedCurp = order.curp.trim().toUpperCase();
    const rowKey = JSON.stringify([order.eventId || order.venue, order.academyId, normalizedCurp || order.participantName.trim().toLowerCase() || order.id]);
    const reference = getRegistrationInscriptionPaymentReference(order);
    const updatedAt = order.updatedAt || order.createdAt;
    const existingRow =
      rowMap.get(rowKey) ??
      ({
        activeTickets: 0,
        academyName: order.academyName,
        cancelledTickets: 0,
        curp: normalizedCurp,
        generatedTickets: 0,
        latestOrderId: order.id,
        latestOrderType: getAdminOrderType(order),
        latestReference: reference,
        latestStatus: order.status,
        orderCount: 0,
        orders: [],
        paidTickets: 0,
        participantName: order.participantName,
        pendingTickets: 0,
        rejectedTickets: 0,
        requestedTickets: 0,
        updatedAt,
        usedTickets: 0,
        venue: order.venue,
      } satisfies TicketDashboardRow);

    existingRow.orderCount += 1;
    existingRow.orders.push({ id: order.id, orderType: getAdminOrderType(order), reference, status: order.status, updatedAt });
    existingRow.requestedTickets += requestedTickets;

    if (order.status === "paid") {
      existingRow.paidTickets += requestedTickets;
    } else if (order.status === "rejected") {
      existingRow.rejectedTickets += requestedTickets;
    } else {
      existingRow.pendingTickets += requestedTickets;
    }

    for (const ticket of order.tickets ?? []) {
      existingRow.generatedTickets += 1;

      if (ticket.status === "active") {
        existingRow.activeTickets += 1;
      } else if (ticket.status === "used") {
        existingRow.usedTickets += 1;
      } else if (ticket.status === "cancelled") {
        existingRow.cancelledTickets += 1;
      }
    }

    const currentDate = Date.parse(existingRow.updatedAt);
    const orderDate = Date.parse(updatedAt);

    if (!Number.isFinite(currentDate) || (Number.isFinite(orderDate) && orderDate >= currentDate)) {
      existingRow.latestOrderId = order.id;
      existingRow.latestOrderType = getAdminOrderType(order);
      existingRow.latestReference = reference;
      existingRow.latestStatus = order.status;
      existingRow.updatedAt = updatedAt;
    }

    rowMap.set(rowKey, existingRow);
  }

  return Array.from(rowMap.values()).sort((left, right) => {
    const paidDiff = right.paidTickets - left.paidTickets;

    if (paidDiff !== 0) {
      return paidDiff;
    }

    const requestedDiff = right.requestedTickets - left.requestedTickets;

    if (requestedDiff !== 0) {
      return requestedDiff;
    }

    return left.participantName.localeCompare(right.participantName, "es");
  });
}

function getTicketDashboardOrderMatch(row: TicketDashboardRow, query: string) {
  if (!query) {
    return null;
  }

  const exactMatch = row.orders.find(
    (order) => order.reference.toLowerCase() === query || order.id.toLowerCase() === query,
  );

  return exactMatch ?? row.orders.find((order) => `${order.reference} ${order.id}`.toLowerCase().includes(query)) ?? null;
}

function getTicketDashboardTotals(rows: TicketDashboardRow[]) {
  return rows.reduce(
    (totals, row) => ({
      activeTickets: totals.activeTickets + row.activeTickets,
      blockReadyChildren: totals.blockReadyChildren + (isTicketBlockReady(row) ? 1 : 0),
      childCount: totals.childCount + 1,
      generatedTickets: totals.generatedTickets + row.generatedTickets,
      paidTickets: totals.paidTickets + row.paidTickets,
      pendingTickets: totals.pendingTickets + row.pendingTickets,
      rejectedTickets: totals.rejectedTickets + row.rejectedTickets,
      requestedTickets: totals.requestedTickets + row.requestedTickets,
      usedTickets: totals.usedTickets + row.usedTickets,
    }),
    {
      activeTickets: 0,
      blockReadyChildren: 0,
      childCount: 0,
      generatedTickets: 0,
      paidTickets: 0,
      pendingTickets: 0,
      rejectedTickets: 0,
      requestedTickets: 0,
      usedTickets: 0,
    },
  );
}

function isTicketBlockReady(row: TicketDashboardRow) {
  return row.paidTickets >= TICKET_BLOCK_MINIMUM;
}

function getTicketBlockMissingCount(row: TicketDashboardRow) {
  return Math.max(0, TICKET_BLOCK_MINIMUM - row.paidTickets);
}

function getDashboardStartOfDay(date: Date) {
  return getMexicoCityStartOfDay(date);
}

function getDashboardEndOfDay(date: Date) {
  return getMexicoCityEndOfDay(date);
}

function addDashboardDays(date: Date, days: number) {
  return addMexicoCityDays(date, days);
}

function parseDashboardInputDate(value: string, endOfDay = false) {
  return parseMexicoCityDateInput(value, endOfDay);
}

function getDashboardDateInputValue(date: Date) {
  return getMexicoCityDateInputValue(date);
}

function formatDashboardDateLabel(date: Date) {
  return formatMexicoCityDate(date, { day: "2-digit", month: "short", year: "numeric" });
}

function getDashboardDateWindow(
  rangeId: RegistrationDashboardDateRangeId,
  customStart: string,
  customEnd: string,
): RegistrationDashboardDateWindow {
  const today = new Date();

  if (rangeId === "today") {
    return {
      end: getDashboardEndOfDay(today),
      id: rangeId,
      label: "Hoy",
      start: getDashboardStartOfDay(today),
    };
  }

  if (rangeId === "last_7_days" || rangeId === "last_30_days") {
    const days = rangeId === "last_7_days" ? 7 : 30;
    const start = getDashboardStartOfDay(addDashboardDays(today, -(days - 1)));
    const end = getDashboardEndOfDay(today);

    return {
      end,
      id: rangeId,
      label: `${formatDashboardDateLabel(start)} - ${formatDashboardDateLabel(end)}`,
      start,
    };
  }

  if (rangeId === "custom") {
    const start = parseDashboardInputDate(customStart);
    const end = parseDashboardInputDate(customEnd, true);

    return {
      end,
      id: rangeId,
      label: start && end ? `${formatDashboardDateLabel(start)} - ${formatDashboardDateLabel(end)}` : "Rango personalizado",
      start,
    };
  }

  return {
    end: null,
    id: "season",
    label: "Toda la temporada",
    start: null,
  };
}

function getPreviousDashboardDateWindow(window: RegistrationDashboardDateWindow): RegistrationDashboardDateWindow | null {
  if (!window.start || !window.end) {
    return null;
  }

  const duration = window.end.getTime() - window.start.getTime() + 1;
  const previousEnd = new Date(window.start.getTime() - 1);
  const previousStart = new Date(previousEnd.getTime() - duration + 1);

  return {
    end: previousEnd,
    id: window.id,
    label: "Periodo anterior",
    start: previousStart,
  };
}

function isDateInDashboardWindow(rawDate: string | null | undefined, window: RegistrationDashboardDateWindow | null) {
  if (!window?.start && !window?.end) {
    return true;
  }

  if (!rawDate) {
    return false;
  }

  const time = Date.parse(rawDate);

  if (!Number.isFinite(time)) {
    return false;
  }

  return (!window.start || time >= window.start.getTime()) && (!window.end || time <= window.end.getTime());
}

function getDashboardEffectiveVenueFilter(window: RegistrationDashboardDateWindow, venueFilter: string) {
  return venueFilter !== "all" ? venueFilter : window.currentEventVenue ?? "all";
}

function doesDashboardOrderMatchVenue(order: RegistrationInscriptionOrder, venueFilter: string) {
  return venueFilter === "all" || order.venue === venueFilter;
}

function doesDashboardParticipantMatchVenue(participant: RegistrationAdminParticipant, venueFilter: string) {
  return venueFilter === "all" || participant.eventVenues.includes(venueFilter);
}

function doesDashboardDanceMatchVenue(dance: RegistrationDance, venueFilter: string) {
  return venueFilter === "all" || dance.venue === venueFilter;
}

function getDashboardOrderRangeDate(order: RegistrationInscriptionOrder) {
  if (order.status === "paid") {
    return order.paidAt || order.reviewedAt || order.updatedAt || order.createdAt;
  }

  if (order.status === "rejected") {
    return order.reviewedAt || order.updatedAt || order.createdAt;
  }

  if (order.status === "payment_reported") {
    return order.proof?.uploadedAt || order.updatedAt || order.createdAt;
  }

  return order.createdAt || order.updatedAt;
}

function getDashboardScopedOrders(
  orders: RegistrationInscriptionOrder[],
  window: RegistrationDashboardDateWindow,
  venueFilter: string,
) {
  const effectiveVenueFilter = getDashboardEffectiveVenueFilter(window, venueFilter);

  return orders.filter((order) => isDateInDashboardWindow(getDashboardOrderRangeDate(order), window) && doesDashboardOrderMatchVenue(order, effectiveVenueFilter));
}

function getDashboardScopedParticipants(
  participants: RegistrationAdminParticipant[],
  window: RegistrationDashboardDateWindow,
  venueFilter: string,
) {
  const effectiveVenueFilter = getDashboardEffectiveVenueFilter(window, venueFilter);

  return participants.filter((participant) => isDateInDashboardWindow(participant.createdAt, window) && doesDashboardParticipantMatchVenue(participant, effectiveVenueFilter));
}

function getDashboardScopedDances(dances: RegistrationDance[], window: RegistrationDashboardDateWindow, venueFilter: string) {
  const effectiveVenueFilter = getDashboardEffectiveVenueFilter(window, venueFilter);

  return dances.filter((dance) => isDateInDashboardWindow(dance.createdAt, window) && doesDashboardDanceMatchVenue(dance, effectiveVenueFilter));
}

function getDashboardUniqueParticipantCount(participants: RegistrationAdminParticipant[]) {
  const participantKeys = new Set<string>();

  for (const participant of participants) {
    participantKeys.add(normalizeCurpInput(participant.curp) || participant.id);
  }

  return participantKeys.size;
}

function getDashboardAcademyKeys(participants: RegistrationAdminParticipant[], orders: RegistrationInscriptionOrder[]) {
  const academyKeys = new Set<string>();

  for (const participant of participants) {
    academyKeys.add(participant.academyId || participant.academyName);
  }

  for (const order of orders) {
    academyKeys.add(order.academyId || order.academyName);
  }

  academyKeys.delete("");
  return academyKeys;
}

function getDashboardParticipantPaymentCounts(participants: RegistrationAdminParticipant[], orders: RegistrationInscriptionOrder[]) {
  return participants.reduce(
    (counts, participant) => {
      const status = getParticipantPaymentStatus(participant, orders);

      return {
        incomplete: counts.incomplete + (!participant.birthDate || participant.age == null || !participant.shirtSize ? 1 : 0),
        paid: counts.paid + (status === "paid" ? 1 : 0),
        pending: counts.pending + (status === "pending_payment" || status === "payment_reported" ? 1 : 0),
        withoutConfirmedOrder: counts.withoutConfirmedOrder + (status !== "paid" ? 1 : 0),
        withoutOrder: counts.withoutOrder + (status === "no_order" ? 1 : 0),
      };
    },
    {
      incomplete: 0,
      paid: 0,
      pending: 0,
      withoutConfirmedOrder: 0,
      withoutOrder: 0,
    },
  );
}

function getDashboardPaidRevenue(orders: RegistrationInscriptionOrder[]) {
  return orders.reduce((total, order) => total + (order.status === "paid" ? order.paidAmount || order.amount : 0), 0);
}

function getDashboardPendingVerificationRevenue(orders: RegistrationInscriptionOrder[]) {
  return orders.reduce((total, order) => total + (order.status === "payment_reported" ? order.paidAmount || order.amount : 0), 0);
}

function getDashboardTrendLabel(currentValue: number, previousValue: number, formatter: (value: number) => string = String) {
  const diff = currentValue - previousValue;

  if (diff === 0) {
    return "Sin cambio vs. periodo anterior";
  }

  return `${diff > 0 ? "+" : ""}${formatter(diff)} vs. periodo anterior`;
}

function getDashboardPercentTrendLabel(currentValue: number, previousValue: number) {
  if (previousValue <= 0) {
    return currentValue > 0 ? "Nuevo en el periodo" : "Sin cambio vs. periodo anterior";
  }

  const percent = Math.round(((currentValue - previousValue) / previousValue) * 100);

  if (percent === 0) {
    return "Sin cambio vs. periodo anterior";
  }

  return `${percent > 0 ? "+" : ""}${percent}% vs. periodo anterior`;
}

function getDashboardRevenueBreakdown(orders: RegistrationInscriptionOrder[]) {
  return orders.reduce(
    (breakdown, order) => {
      if (order.status !== "paid") {
        return breakdown;
      }

      const amount = order.paidAmount || order.amount;
      const hasTickets = getOrderRequestedTicketCount(order) > 0;
      const hasMedia = getOrderMediaItemCount(order) > 0;

      if (getAdminOrderType(order) === "registration" && !isRelevePaymentOrder(order)) {
        breakdown.registrations += amount;
      } else if (hasTickets && !hasMedia) {
        breakdown.tickets += amount;
      } else if (hasMedia && !hasTickets) {
        breakdown.media += amount;
      } else {
        breakdown.other += amount;
      }

      return breakdown;
    },
    {
      media: 0,
      other: 0,
      registrations: 0,
      tickets: 0,
    },
  );
}

function getDashboardVenueMetricValue(
  slice: Omit<RegistrationDashboardVenueSlice, "percent" | "value">,
  metric: RegistrationDashboardVenueMetric,
) {
  if (metric === "choreographies") {
    return slice.choreographies;
  }

  if (metric === "confirmed_registrations") {
    return slice.confirmedRegistrations;
  }

  if (metric === "revenue") {
    return slice.revenue;
  }

  if (metric === "tickets") {
    return slice.tickets;
  }

  return slice.participants;
}

function getDashboardVenueMetricLabel(metric: RegistrationDashboardVenueMetric, value: number) {
  return metric === "revenue" ? formatAdminCurrency(value) : value.toLocaleString("es-MX");
}

function buildDashboardVenueSlices({
  metric,
  orders,
  participants,
  programDances,
  ticketRows,
}: {
  metric: RegistrationDashboardVenueMetric;
  orders: RegistrationInscriptionOrder[];
  participants: RegistrationAdminParticipant[];
  programDances: RegistrationDance[];
  ticketRows: TicketDashboardRow[];
}) {
  const sliceMap = new Map<string, Omit<RegistrationDashboardVenueSlice, "percent" | "value">>();
  const ensureSlice = (venue: string) => {
    const key = venue || "sin-sede";
    const existingSlice = sliceMap.get(key);

    if (existingSlice) {
      return existingSlice;
    }

    const nextSlice = {
      choreographies: 0,
      confirmedRegistrations: 0,
      label: key === "sin-sede" ? "Sin sede" : getVenueLabel(key),
      participants: 0,
      revenue: 0,
      tickets: 0,
      venue: key,
    };

    sliceMap.set(key, nextSlice);
    return nextSlice;
  };
  const participantsByVenue = new Map<string, Set<string>>();
  const confirmedRegistrationsByVenue = new Map<string, Set<string>>();

  for (const participant of participants) {
    const participantKey = normalizeCurpInput(participant.curp) || participant.id;
    const venues = participant.eventVenues.length > 0 ? participant.eventVenues : ["sin-sede"];

    for (const venue of venues) {
      ensureSlice(venue);
      const venueParticipants = participantsByVenue.get(venue) ?? new Set<string>();

      venueParticipants.add(participantKey);
      participantsByVenue.set(venue, venueParticipants);
    }
  }

  for (const dance of programDances) {
    ensureSlice(dance.venue).choreographies += 1;
  }

  for (const order of orders) {
    const slice = ensureSlice(order.venue);

    if (order.status === "paid") {
      slice.revenue += order.paidAmount || order.amount;

      if (getAdminOrderType(order) === "registration") {
        const venueRegistrations = confirmedRegistrationsByVenue.get(order.venue) ?? new Set<string>();

        venueRegistrations.add(normalizeCurpInput(order.curp) || order.id);
        confirmedRegistrationsByVenue.set(order.venue, venueRegistrations);
      }
    }
  }

  for (const ticketRow of ticketRows) {
    ensureSlice(ticketRow.venue).tickets += ticketRow.paidTickets;
  }

  for (const [venue, participantKeys] of participantsByVenue) {
    const slice = ensureSlice(venue);

    slice.participants = participantKeys.size;
  }

  const rawSlices = Array.from(sliceMap.values()).map((slice) => {
    const confirmedRegistrations = confirmedRegistrationsByVenue.get(slice.venue)?.size ?? slice.confirmedRegistrations;
    const metricSource = {
      ...slice,
      confirmedRegistrations,
    };
    const value = getDashboardVenueMetricValue(metricSource, metric);

    return {
      ...slice,
      choreographies: metricSource.choreographies,
      confirmedRegistrations,
      value,
    };
  });
  const total = rawSlices.reduce((sum, slice) => sum + slice.value, 0);

  return rawSlices
    .filter((slice) => slice.value > 0)
    .map((slice) => ({
      ...slice,
      percent: total > 0 ? (slice.value / total) * 100 : 0,
    }))
    .sort((left, right) => right.value - left.value);
}

function getDashboardPieGradient(slices: RegistrationDashboardVenueSlice[]) {
  if (slices.length === 0) {
    return "conic-gradient(rgba(255,255,255,0.1) 0 100%)";
  }

  const colors = ["#f05293", "#8b5fd8", "#55a8e8", "#72cf72", "#f0b44c", "#56c4d5"];
  let start = 0;
  const stops = slices.map((slice, index) => {
    const end = start + slice.percent;
    const stop = `${colors[index % colors.length]} ${start}% ${end}%`;

    start = end;
    return stop;
  });

  return `conic-gradient(${stops.join(", ")})`;
}

function getDashboardOrderTarget(order: RegistrationInscriptionOrder): RegistrationDashboardTarget {
  const section = getOrderRequestedTicketCount(order) > 0 ? "tickets" : getOrderMediaItemCount(order) > 0 ? "media" : "payments";

  return {
    mediaStatusFilter: order.status,
    orderId: order.id,
    query: getRegistrationInscriptionPaymentReference(order),
    section,
    statusFilter: order.status,
    ticketStatusFilter: order.status === "paid" ? "paid" : order.status === "rejected" ? "rejected" : "pending",
    venueFilter: order.venue,
  };
}

function buildDashboardActivityItems({
  orders,
  participants,
  programDances,
}: {
  orders: RegistrationInscriptionOrder[];
  participants: RegistrationAdminParticipant[];
  programDances: RegistrationDance[];
}) {
  const items: RegistrationDashboardActivityItem[] = [];

  for (const participant of participants) {
    items.push({
      academyName: participant.academyName,
      description: `${participant.fullName} · ${participant.academyName}`,
      icon: Users,
      id: `participant-${participant.id}`,
      occurredAt: participant.createdAt,
      target: {
        query: participant.fullName,
        registrationPaymentStatusFilter: "all",
        section: "registrations",
        venueFilter: participant.eventVenues[0] ?? "all",
      },
      title: "Nuevo participante registrado",
      tone: "purple",
    });
  }

  for (const dance of programDances) {
    items.push({
      academyName: dance.academyName ?? "Sin academia",
      description: `${dance.title} · ${getVenueLabel(dance.venue)}`,
      icon: Music2,
      id: `dance-${dance.id}`,
      occurredAt: dance.createdAt,
      target: { section: "program", venueFilter: dance.venue },
      title: "Coreografía creada",
      tone: "cyan",
    });

    if (dance.musicUpload) {
      items.push({
        academyName: dance.academyName ?? "Sin academia",
        description: `${dance.musicUpload.fileName} · ${dance.title}`,
        icon: Upload,
        id: `music-${dance.musicUpload.id}`,
        occurredAt: dance.musicUpload.uploadedAt,
        target: { section: "program", venueFilter: dance.venue },
        title: "Música subida",
        tone: "green",
      });
    }
  }

  for (const order of orders) {
    const orderTarget = getDashboardOrderTarget(order);
    const reference = getRegistrationInscriptionPaymentReference(order);
    const hasTickets = getOrderRequestedTicketCount(order) > 0;
    const hasMedia = getOrderMediaItemCount(order) > 0;
    const reviewer = order.reviewedBy ? ` · ${order.reviewedBy}` : "";
    const activityBase = {
      academyName: order.academyName,
      description: `${reference} · ${order.participantName}${reviewer}`,
      target: orderTarget,
    };

    if (order.status === "paid") {
      items.push({
        ...activityBase,
        icon: hasTickets ? Ticket : hasMedia ? Camera : CreditCard,
        id: `order-paid-${order.id}`,
        occurredAt: order.reviewedAt || order.paidAt || order.updatedAt,
        title: hasTickets ? "Boletos confirmados" : hasMedia ? "Foto/Video aprobado" : "Pago aprobado",
        tone: hasMedia ? "purple" : "green",
      });
      continue;
    }

    if (order.status === "rejected") {
      items.push({
        ...activityBase,
        icon: XCircle,
        id: `order-rejected-${order.id}`,
        occurredAt: order.reviewedAt || order.updatedAt,
        title: "Pago rechazado",
        tone: "amber",
      });
      continue;
    }

    if (order.status === "payment_reported") {
      items.push({
        ...activityBase,
        icon: FileText,
        id: `order-proof-${order.id}`,
        occurredAt: order.proof?.uploadedAt || order.updatedAt,
        title: "Comprobante subido",
        tone: "pink",
      });
      continue;
    }

    items.push({
      ...activityBase,
      icon: hasTickets ? Ticket : hasMedia ? ShoppingBag : ClipboardList,
      id: `order-created-${order.id}`,
      occurredAt: order.createdAt,
      title: hasTickets ? "Orden de boletos enviada" : hasMedia ? "Paquete Foto/Video adquirido" : "Orden de inscripción enviada",
      tone: hasTickets ? "pink" : "purple",
    });
  }

  return items
    .filter((item) => Number.isFinite(Date.parse(item.occurredAt)))
    .sort((left, right) => Date.parse(right.occurredAt) - Date.parse(left.occurredAt));
}

function getDashboardActivityTimeLabel(rawDate: string) {
  const date = new Date(rawDate);

  if (Number.isNaN(date.getTime())) {
    return rawDate || "Sin fecha";
  }

  const today = getDashboardStartOfDay(new Date());
  const activityDay = getDashboardStartOfDay(date);
  const time = formatMexicoCityTime(date);

  if (activityDay.getTime() === today.getTime()) {
    return `Hoy, ${time}`;
  }

  if (activityDay.getTime() === addDashboardDays(today, -1).getTime()) {
    return `Ayer, ${time}`;
  }

  return `${formatMexicoCityDate(date, { day: "2-digit", month: "short" })}, ${time}`;
}

function buildDashboardUpcomingEvents(programDances: RegistrationDance[], isVenuePaused: (venue: string) => boolean) {
  const danceCountByVenue = programDances.reduce<Map<string, number>>((counts, dance) => {
    counts.set(dance.venue, (counts.get(dance.venue) ?? 0) + 1);
    return counts;
  }, new Map());
  const venues = Array.from(new Set([...venueOptions.map((option) => option.value), ...programDances.map((dance) => dance.venue)]));

  return venues
    .map((venue) => {
      const eventDate = venueEventDates[venue] ? parseDashboardInputDate(venueEventDates[venue]) : null;
      const danceCount = danceCountByVenue.get(venue) ?? 0;
      const status = isVenuePaused(venue)
        ? "Registro de nuevas coreografías cerrado"
        : registrationDashboardEventStatusByVenue[venue] ?? (danceCount > 0 ? "En preparación" : "Borrador");

      return {
        date: eventDate,
        detail: danceCount > 0 ? `${danceCount} coreografías en programa` : "Programa pendiente",
        status,
        target: { section: "program" as const, venueFilter: venue },
        title: getVenueLabel(venue),
        type: "Competencia",
        venue,
      };
    })
    .sort((left, right) => {
      if (!left.date && !right.date) {
        return left.title.localeCompare(right.title, "es");
      }

      if (!left.date) {
        return 1;
      }

      if (!right.date) {
        return -1;
      }

      return left.date.getTime() - right.date.getTime();
    });
}

function getDashboardAlertSeverityLabel(severity: RegistrationDashboardAlertSeverity) {
  const labels: Record<RegistrationDashboardAlertSeverity, string> = {
    critical: "Crítico",
    important: "Importante",
    info: "Informativo",
  };

  return labels[severity];
}

function buildDashboardAlerts({
  orders,
  participants,
  programDances,
}: {
  orders: RegistrationInscriptionOrder[];
  participants: RegistrationAdminParticipant[];
  programDances: RegistrationDance[];
}) {
  const alerts: RegistrationDashboardAlert[] = [];
  const now = Date.now();
  const fortyEightHours = 48 * 60 * 60 * 1000;
  const paymentReviewOrders = orders.filter((order) => order.status === "payment_reported");
  const delayedPaymentReviewOrders = paymentReviewOrders.filter((order) => {
    const uploadedAt = Date.parse(order.proof?.uploadedAt || order.updatedAt || order.createdAt);

    return Number.isFinite(uploadedAt) && now - uploadedAt > fortyEightHours;
  });
  const pendingRegistrationOrders = orders.filter((order) => getAdminOrderType(order) === "registration" && order.status === "pending_payment");
  const missingInfoParticipants = participants.filter((participant) => !participant.birthDate || participant.age == null || !participant.shirtSize);
  const curpCounts = participants.reduce<Map<string, number>>((counts, participant) => {
    const curp = normalizeCurpInput(participant.curp);

    if (!curp) {
      return counts;
    }

    counts.set(curp, (counts.get(curp) ?? 0) + 1);
    return counts;
  }, new Map());
  const duplicateCurpCount = Array.from(curpCounts.values()).filter((count) => count > 1).reduce((sum, count) => sum + count, 0);
  const dancesWithoutParticipants = programDances.filter((dance) => !isReleveDance(dance) && dance.participants.length === 0);
  const dancesWithoutMusic = programDances.filter((dance) => !dance.musicUpload);
  const ticketIssueOrders = orders.filter(
    (order) => getOrderRequestedTicketCount(order) > 0 && (order.status === "pending_payment" || order.status === "payment_reported" || order.status === "rejected"),
  );
  const mediaPendingOrders = orders.filter(
    (order) => getOrderMediaItemCount(order) > 0 && (order.status === "pending_payment" || order.status === "payment_reported"),
  );
  const programmedVenues = new Set(programDances.map((dance) => dance.venue));
  const eventsWithoutProgram = venueOptions.filter((venue) => !programmedVenues.has(venue.value));

  if (delayedPaymentReviewOrders.length > 0) {
    alerts.push({
      actionLabel: "Revisar pagos",
      count: delayedPaymentReviewOrders.length,
      detail: "Comprobantes con más de 48 horas sin aprobar o rechazar.",
      id: "delayed-payments",
      reason: "Bloquea confirmaciones y comunicación con familias.",
      severity: "critical",
      target: { section: "payments", statusFilter: "payment_reported" },
      title: "Pagos atrasados en revisión",
    });
  }

  if (paymentReviewOrders.length > 0) {
    alerts.push({
      actionLabel: "Validar comprobantes",
      count: paymentReviewOrders.length,
      detail: "Pagos reportados esperando decisión administrativa.",
      id: "payment-review",
      reason: "Requiere aprobación o rechazo para cerrar la orden.",
      severity: "important",
      target: { section: "payments", statusFilter: "payment_reported" },
      title: "Pagos esperando revisión",
    });
  }

  if (pendingRegistrationOrders.length > 0) {
    alerts.push({
      actionLabel: "Dar seguimiento",
      count: pendingRegistrationOrders.length,
      detail: "Órdenes de inscripción creadas sin comprobante.",
      id: "pending-registration-payments",
      reason: "Aún no hay pago reportado.",
      severity: "important",
      target: { purchaseTypeFilter: "registration", section: "payments", statusFilter: "pending_payment" },
      title: "Inscripciones pendientes de pago",
    });
  }

  if (missingInfoParticipants.length > 0) {
    alerts.push({
      actionLabel: "Ver participantes",
      count: missingInfoParticipants.length,
      detail: "Participantes con edad, fecha de nacimiento o talla incompleta.",
      id: "missing-participant-info",
      reason: "Puede afectar programa, división o producción.",
      severity: "important",
      target: { query: "", section: "registrations" },
      title: "Participantes con información incompleta",
    });
  }

  if (duplicateCurpCount > 0) {
    alerts.push({
      actionLabel: "Revisar duplicados",
      count: duplicateCurpCount,
      detail: "CURPs repetidos entre participantes del periodo.",
      id: "duplicate-curps",
      reason: "Puede duplicar conteos o pagos asociados.",
      severity: "critical",
      target: { section: "registrations" },
      title: "CURPs duplicados",
    });
  }

  if (dancesWithoutParticipants.length > 0) {
    alerts.push({
      actionLabel: "Abrir programa",
      count: dancesWithoutParticipants.length,
      detail: "Coreografías registradas sin participantes asignados.",
      id: "dances-without-participants",
      reason: "No se pueden programar correctamente.",
      severity: "critical",
      target: { section: "program" },
      title: "Coreografías sin participantes",
    });
  }

  if (dancesWithoutMusic.length > 0) {
    alerts.push({
      actionLabel: "Abrir programa",
      count: dancesWithoutMusic.length,
      detail: "Coreografías sin archivo musical cargado.",
      id: "dances-without-music",
      reason: "Requiere seguimiento antes del evento.",
      severity: "important",
      target: { section: "program" },
      title: "Música pendiente",
    });
  }

  if (ticketIssueOrders.length > 0) {
    alerts.push({
      actionLabel: "Revisar boletos",
      count: ticketIssueOrders.length,
      detail: "Órdenes de boletos pendientes o rechazadas.",
      id: "ticket-issues",
      reason: "Afecta confirmación de entrada y QR.",
      severity: "important",
      target: { section: "tickets", ticketStatusFilter: "pending" },
      title: "Boletos con seguimiento",
    });
  }

  if (mediaPendingOrders.length > 0) {
    alerts.push({
      actionLabel: "Revisar Foto/Video",
      count: mediaPendingOrders.length,
      detail: "Paquetes de foto/video con pago pendiente o comprobante por revisar.",
      id: "media-pending",
      reason: "Aún requieren acción administrativa.",
      severity: "info",
      target: { mediaStatusFilter: "payment_reported", section: "media" },
      title: "Foto/Video pendiente",
    });
  }

  if (eventsWithoutProgram.length > 0) {
    alerts.push({
      actionLabel: "Abrir programa",
      count: eventsWithoutProgram.length,
      detail: "Sedes configuradas sin coreografías en el programa.",
      id: "events-without-program",
      reason: "Útil revisarlo antes de publicar calendario.",
      severity: "info",
      target: { section: "program" },
      title: "Eventos sin programa cargado",
    });
  }

  return alerts.sort((left, right) => {
    const severityRank: Record<RegistrationDashboardAlertSeverity, number> = {
      critical: 0,
      important: 1,
      info: 2,
    };

    return severityRank[left.severity] - severityRank[right.severity] || right.count - left.count;
  });
}

function getTicketStatusLabel(status: RegistrationEventTicketStatus) {
  const labels: Record<RegistrationEventTicketStatus, string> = {
    active: "Activo",
    cancelled: "Cancelado",
    used: "Usado",
  };

  return labels[status] ?? status;
}

export function downloadBlob(blob: Blob, fileName: string) {
  startBrowserDownload(prepareBrowserDownload(blob, fileName));
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, type, quality);
  });
}

function loadAdminImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();

    image.addEventListener("load", () => resolve(image), { once: true });
    image.addEventListener("error", () => reject(new Error("No se pudo cargar la imagen.")), { once: true });
    image.src = src;
  });
}

async function createTicketArtwork(order: RegistrationTicketPdfOrder, ticket: RegistrationEventTicket) {
  const scale = 2;
  const width = 842;
  const height = 1191;
  const padding = 64;
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");

  if (!context) {
    return null;
  }

  const [logo, qrImage] = await Promise.all([
    loadAdminImage("/assets/levitate-logo-mx.png").catch(() => null),
    QRCode.toDataURL(ticket.qrPayload, {
      color: { dark: "#050505", light: "#fffaf4" },
      errorCorrectionLevel: "H",
      margin: 1,
      width: 520,
    }).then(loadAdminImage),
  ]);

  canvas.width = width * scale;
  canvas.height = height * scale;
  context.scale(scale, scale);

  const ink = "#111111";
  const muted = "rgba(17,17,17,0.58)";
  const paper = "#fffaf4";
  const pink = "#df4f95";
  const cyan = "#57bdd1";
  const line = "rgba(17,17,17,0.14)";

  const setFont = (size: number, weight = 650) => {
    context.font = `${weight} ${size}px Inter, Arial, sans-serif`;
  };

  const drawText = (text: string, x: number, y: number, size: number, color = ink, weight = 650) => {
    setFont(size, weight);
    context.fillStyle = color;
    context.fillText(text, x, y);
  };

  const drawWrappedText = (text: string, x: number, y: number, maxWidth: number, size: number, lineHeight: number, color = ink, weight = 650) => {
    setFont(size, weight);
    context.fillStyle = color;

    const words = text.split(" ");
    const lines: string[] = [];
    let currentLine = "";

    words.forEach((word) => {
      const candidate = currentLine ? `${currentLine} ${word}` : word;

      if (context.measureText(candidate).width <= maxWidth || !currentLine) {
        currentLine = candidate;
        return;
      }

      lines.push(currentLine);
      currentLine = word;
    });

    if (currentLine) {
      lines.push(currentLine);
    }

    lines.slice(0, 4).forEach((lineText, index) => {
      context.fillText(lineText, x, y + index * lineHeight);
    });
  };

  const drawRoundRect = (x: number, y: number, rectWidth: number, rectHeight: number, radius: number, fillStyle?: string, strokeStyle?: string) => {
    const nextRadius = Math.min(radius, rectWidth / 2, rectHeight / 2);

    context.beginPath();
    context.moveTo(x + nextRadius, y);
    context.lineTo(x + rectWidth - nextRadius, y);
    context.quadraticCurveTo(x + rectWidth, y, x + rectWidth, y + nextRadius);
    context.lineTo(x + rectWidth, y + rectHeight - nextRadius);
    context.quadraticCurveTo(x + rectWidth, y + rectHeight, x + rectWidth - nextRadius, y + rectHeight);
    context.lineTo(x + nextRadius, y + rectHeight);
    context.quadraticCurveTo(x, y + rectHeight, x, y + rectHeight - nextRadius);
    context.lineTo(x, y + nextRadius);
    context.quadraticCurveTo(x, y, x + nextRadius, y);
    context.closePath();

    if (fillStyle) {
      context.fillStyle = fillStyle;
      context.fill();
    }

    if (strokeStyle) {
      context.strokeStyle = strokeStyle;
      context.lineWidth = 1;
      context.stroke();
    }
  };

  context.fillStyle = paper;
  context.fillRect(0, 0, width, height);

  context.strokeStyle = line;
  context.lineWidth = 1;
  context.strokeRect(28, 28, width - 56, height - 56);

  if (logo) {
    const logoWidth = 172;
    const logoHeight = logoWidth * (logo.naturalHeight / logo.naturalWidth);
    context.drawImage(logo, padding, 54, logoWidth, logoHeight);
  } else {
    drawText("Levitate", padding, 92, 34, ink, 820);
  }

  const eventName = ticket.eventId && getTicketEvent(ticket.eventId)?.eventName;
  drawText(eventName ? `BOLETO DE ENTRADA · ${eventName}` : "BOLETO DE ENTRADA", padding, 184, 18, pink, 880);
  drawWrappedText(ticket.ticketLabel, padding, 258, width - padding * 2, 64, 66, ink, 760);

  drawRoundRect(padding, 404, width - padding * 2, 424, 12, "rgba(255,255,255,0.62)", line);
  context.drawImage(qrImage, padding + 64, 458, 312, 312);

  drawText("Código", padding + 430, 506, 16, muted, 780);
  drawText(ticket.ticketCode, padding + 430, 548, 34, ink, 860);
  drawText("Estado", padding + 430, 614, 16, muted, 780);
  drawText(getTicketStatusLabel(ticket.status), padding + 430, 654, 30, ticket.status === "active" ? "#35734c" : "#a62c45", 820);
  drawText("Orden", padding + 430, 720, 16, muted, 780);
  drawWrappedText(order.paymentReference || order.reference, padding + 430, 760, width - padding * 2 - 430, 24, 28, ink, 780);

  const detailsY = 900;
  drawText("Comprador / Participante", padding, detailsY, 16, muted, 780);
  drawWrappedText(ticket.holderName || order.participantName, padding, detailsY + 42, width - padding * 2, 32, 38, ink, 780);
  drawText("Academia", padding, detailsY + 128, 16, muted, 780);
  drawWrappedText(order.academyName, padding, detailsY + 168, width - padding * 2, 28, 34, ink, 720);

  context.fillStyle = cyan;
  context.fillRect(padding, height - 104, width - padding * 2, 3);
  drawText("QR individual. Válido para una sola entrada. No compartir captura.", padding, height - 60, 18, muted, 720);

  return { canvas, height, width };
}

async function createPaymentProofImagePdfBlob(proof: RegistrationPaymentProof) {
  const image = await loadAdminImage(proof.dataUrl);
  const scale = 2;
  const width = 842;
  const height = 1191;
  const padding = 48;
  const headerHeight = 92;
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("No se pudo preparar el comprobante.");
  }

  canvas.width = width * scale;
  canvas.height = height * scale;
  context.scale(scale, scale);

  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  context.fillStyle = "#111111";
  context.font = "900 18px Inter, Arial, sans-serif";
  context.fillText("COMPROBANTE DE PAGO", padding, 44);
  context.fillStyle = "rgba(17,17,17,0.58)";
  context.font = "700 13px Inter, Arial, sans-serif";
  context.fillText(proof.fileName, padding, 68);
  context.strokeStyle = "rgba(17,17,17,0.14)";
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(padding, headerHeight);
  context.lineTo(width - padding, headerHeight);
  context.stroke();

  const areaWidth = width - padding * 2;
  const areaHeight = height - headerHeight - padding;
  const imageRatio = image.naturalWidth / image.naturalHeight;
  const areaRatio = areaWidth / areaHeight;
  const drawWidth = imageRatio > areaRatio ? areaWidth : areaHeight * imageRatio;
  const drawHeight = imageRatio > areaRatio ? areaWidth / imageRatio : areaHeight;
  const drawX = padding + (areaWidth - drawWidth) / 2;
  const drawY = headerHeight + (areaHeight - drawHeight) / 2;

  context.drawImage(image, drawX, drawY, drawWidth, drawHeight);

  return createMultiImagePdfBlob([{ canvas, height, width }]);
}

async function getPaymentProofPdfBlob(proof: RegistrationPaymentProof) {
  const sourceBlob = await fetch(proof.dataUrl).then((response) => response.blob());
  const sourceType = sourceBlob.type || proof.contentType;

  if (sourceType === "application/pdf" || proof.contentType === "application/pdf") {
    if (sourceBlob.type === "application/pdf") {
      return sourceBlob;
    }

    return new Blob([await sourceBlob.arrayBuffer()], { type: "application/pdf" });
  }

  if (sourceType.startsWith("image/") || proof.contentType.startsWith("image/")) {
    return createPaymentProofImagePdfBlob(proof);
  }

  throw new Error("Este comprobante no se puede abrir como PDF.");
}

function writePaymentProofWindowMessage(targetWindow: Window, title: string, message: string) {
  targetWindow.document.title = title;
  targetWindow.document.body.innerHTML = "";
  targetWindow.document.body.style.margin = "0";
  targetWindow.document.body.style.fontFamily = "Inter, Arial, sans-serif";
  targetWindow.document.body.style.background = "#fffaf4";
  targetWindow.document.body.style.color = "#171717";

  const wrapper = targetWindow.document.createElement("main");
  wrapper.style.minHeight = "100vh";
  wrapper.style.display = "grid";
  wrapper.style.placeItems = "center";
  wrapper.style.padding = "32px";
  wrapper.style.boxSizing = "border-box";

  const text = targetWindow.document.createElement("p");
  text.textContent = message;
  text.style.margin = "0";
  text.style.fontSize = "18px";
  text.style.fontWeight = "800";

  wrapper.append(text);
  targetWindow.document.body.append(wrapper);
}

async function openPaymentProofPdfInNewWindow(proof: RegistrationPaymentProof, title: string) {
  const targetWindow = window.open("", "_blank");

  if (!targetWindow) {
    throw new Error("No se pudo abrir una ventana nueva. Revisa si el navegador bloqueó popups.");
  }

  writePaymentProofWindowMessage(targetWindow, title, "Preparando comprobante...");

  try {
    const pdfBlob = await getPaymentProofPdfBlob(proof);
    const objectUrl = URL.createObjectURL(pdfBlob);

    targetWindow.location.href = objectUrl;
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);
  } catch (error) {
    writePaymentProofWindowMessage(targetWindow, title, "No se pudo preparar el comprobante como PDF.");
    throw error;
  }
}

export async function createTicketsPdfBlob(order: RegistrationTicketPdfOrder) {
  const tickets = order.tickets ?? [];

  if (tickets.length === 0) {
    return null;
  }

  await document.fonts?.ready;

  const pages = (
    await Promise.all(tickets.map((ticket) => createTicketArtwork(order, ticket)))
  ).filter((page): page is { canvas: HTMLCanvasElement; height: number; width: number } => Boolean(page));

  if (pages.length === 0) {
    return null;
  }

  return createMultiImagePdfBlob(pages);
}

function getRegistrationLineCategoryLabel(lineItem: RegistrationInscriptionLineItem) {
  const categoryOptions = danceCategoriesByGenre[lineItem.genre] ?? danceCategories;
  return getOptionLabel(categoryOptions, lineItem.category) || lineItem.category || "Pendiente";
}

function getAcademyPaymentLookupCurrency(lookup: RegistrationInscriptionLookup) {
  return lookup.currency || lookup.lines.find((lineItem) => lineItem.currency)?.currency || "MXN";
}

function sortAcademyPaymentSummaryLineItems(lineItems: RegistrationInscriptionLineItem[]) {
  return lineItems
    .map((lineItem, index) => ({ index, lineItem }))
    .sort((left, right) => {
      const leftPosition = Number(left.lineItem.pricingPosition || 0);
      const rightPosition = Number(right.lineItem.pricingPosition || 0);

      if (leftPosition > 0 && rightPosition > 0 && leftPosition !== rightPosition) {
        return leftPosition - rightPosition;
      }

      const leftBaseAmount = Number(left.lineItem.baseAmount ?? left.lineItem.amount ?? 0);
      const rightBaseAmount = Number(right.lineItem.baseAmount ?? right.lineItem.amount ?? 0);
      const amountDifference = rightBaseAmount - leftBaseAmount;

      if (amountDifference !== 0) {
        return amountDifference;
      }

      return left.index - right.index;
    })
    .map(({ lineItem }) => lineItem);
}

function toAcademyPaymentSummaryPdfLine(
  lineItem: RegistrationInscriptionLineItem,
  index: number,
  fallbackCurrency: string,
): AcademyPaymentSummaryPdfLine {
  const amount = Number(lineItem.amount || 0);
  const baseAmount = Number(lineItem.baseAmount ?? amount);
  const discountAmount = Number(lineItem.discountAmount || 0);

  return {
    amount,
    baseAmount,
    category: getRegistrationLineCategoryLabel(lineItem),
    currency: lineItem.currency || fallbackCurrency,
    discountAmount,
    discountRate: Number(lineItem.discountRate || 0),
    isCourtesy: Boolean(lineItem.isCourtesy),
    pricingPosition: Number(lineItem.pricingPosition || index + 1),
    title: getRegistrationLineTitle(lineItem),
  };
}

function getAcademyPaymentSummaryRows(lookups: RegistrationInscriptionLookup[]) {
  return lookups.map((lookup): AcademyPaymentSummaryPdfRow => {
    const currency = getAcademyPaymentLookupCurrency(lookup);
    const totalAmount = Number(lookup.subtotal || 0);

    if (lookup.lines.length === 0) {
      return {
        currency,
        curp: lookup.curp,
        lines: [
          {
            amount: 0,
            baseAmount: 0,
            category: "Pendiente",
            currency,
            discountAmount: 0,
            discountRate: 0,
            isCourtesy: false,
            pricingPosition: 1,
            title: "Sin coreografía registrada",
          },
        ],
        participantName: lookup.participantName,
        totalAmount,
      };
    }

    return {
      currency,
      curp: lookup.curp,
      lines: sortAcademyPaymentSummaryLineItems(lookup.lines).map((lineItem, index) =>
        toAcademyPaymentSummaryPdfLine(lineItem, index, currency),
      ),
      participantName: lookup.participantName,
      totalAmount,
    };
  });
}

function getAcademyPaymentSummaryUrl() {
  if (typeof window === "undefined") {
    return registrationPaymentConsultationPath;
  }

  return new URL(registrationPaymentConsultationPath, window.location.origin).toString();
}

function toAdminFileSlug(value: string, fallback = "levitate") {
  const slug = value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return slug || fallback;
}

function setAcademyPdfFont(context: CanvasRenderingContext2D, size: number, weight = 700) {
  context.font = `${weight} ${size}px Inter, Arial, sans-serif`;
}

function getAcademyPdfWrappedLines(context: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const normalizedText = String(text || "").replace(/\s+/g, " ").trim();

  if (!normalizedText) {
    return [""];
  }

  const lines: string[] = [];
  let currentLine = "";

  normalizedText.split(" ").forEach((word) => {
    const candidate = currentLine ? `${currentLine} ${word}` : word;

    if (context.measureText(candidate).width <= maxWidth || !currentLine) {
      currentLine = candidate;
      return;
    }

    lines.push(currentLine);
    currentLine = word;
  });

  if (currentLine) {
    lines.push(currentLine);
  }

  return lines;
}

function drawAcademyPdfWrappedText({
  color,
  context,
  lineHeight,
  maxLines = 4,
  maxWidth,
  size,
  text,
  weight = 700,
  x,
  y,
}: {
  color: string;
  context: CanvasRenderingContext2D;
  lineHeight: number;
  maxLines?: number;
  maxWidth: number;
  size: number;
  text: string;
  weight?: number;
  x: number;
  y: number;
}) {
  setAcademyPdfFont(context, size, weight);
  context.fillStyle = color;

  const lines = getAcademyPdfWrappedLines(context, text, maxWidth).slice(0, maxLines);

  lines.forEach((line, index) => {
    const visibleLine = index === maxLines - 1 && getAcademyPdfWrappedLines(context, text, maxWidth).length > maxLines
      ? `${line.replace(/\s+$/g, "")}...`
      : line;
    context.fillText(visibleLine, x, y + index * lineHeight);
  });

  return lines.length;
}

function drawAcademyPdfFittedRightText({
  color,
  context,
  maxWidth,
  minSize = 10,
  size,
  text,
  weight = 800,
  x,
  y,
}: {
  color: string;
  context: CanvasRenderingContext2D;
  maxWidth: number;
  minSize?: number;
  size: number;
  text: string;
  weight?: number;
  x: number;
  y: number;
}) {
  let nextSize = size;
  setAcademyPdfFont(context, nextSize, weight);

  while (context.measureText(text).width > maxWidth && nextSize > minSize) {
    nextSize -= 1;
    setAcademyPdfFont(context, nextSize, weight);
  }

  context.fillStyle = color;
  context.textAlign = "right";
  context.fillText(text, x, y);
  context.textAlign = "left";
}

function drawAcademyPdfRoundRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  rectWidth: number,
  rectHeight: number,
  radius: number,
  fillStyle?: string,
  strokeStyle?: string,
) {
  const nextRadius = Math.min(radius, rectWidth / 2, rectHeight / 2);

  context.beginPath();
  context.moveTo(x + nextRadius, y);
  context.lineTo(x + rectWidth - nextRadius, y);
  context.quadraticCurveTo(x + rectWidth, y, x + rectWidth, y + nextRadius);
  context.lineTo(x + rectWidth, y + rectHeight - nextRadius);
  context.quadraticCurveTo(x + rectWidth, y + rectHeight, x + rectWidth - nextRadius, y + rectHeight);
  context.lineTo(x + nextRadius, y + rectHeight);
  context.quadraticCurveTo(x, y + rectHeight, x, y + rectHeight - nextRadius);
  context.lineTo(x, y + nextRadius);
  context.quadraticCurveTo(x, y, x + nextRadius, y);
  context.closePath();

  if (fillStyle) {
    context.fillStyle = fillStyle;
    context.fill();
  }

  if (strokeStyle) {
    context.strokeStyle = strokeStyle;
    context.lineWidth = 1;
    context.stroke();
  }
}

function createAcademyPaymentSummaryCanvasPage() {
  const scale = 2;
  const width = 842;
  const height = 1191;
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("No se pudo preparar el PDF.");
  }

  canvas.width = width * scale;
  canvas.height = height * scale;
  context.scale(scale, scale);

  return { canvas, context, height, width };
}

function drawAcademyPaymentSummaryHeader({
  academyName,
  context,
  generatedAt,
  logo,
  totalAmount,
  currency,
  participantCount,
  width,
}: {
  academyName: string;
  context: CanvasRenderingContext2D;
  generatedAt: string;
  logo: HTMLImageElement | null;
  totalAmount: number;
  currency: string;
  participantCount: number;
  width: number;
}) {
  const padding = 56;
  const ink = "#242221";
  const muted = "rgba(36, 34, 33, 0.58)";
  const pink = "#df4f95";
  const cyan = "#57bdd1";
  const border = "rgba(36, 34, 33, 0.14)";

  context.fillStyle = "#fffaf4";
  context.fillRect(0, 0, width, 1191);

  if (logo) {
    const logoWidth = 138;
    const logoHeight = logoWidth * (logo.naturalHeight / logo.naturalWidth);
    context.drawImage(logo, padding, 42, logoWidth, logoHeight);
  } else {
    setAcademyPdfFont(context, 28, 900);
    context.fillStyle = ink;
    context.fillText("LEVITATE", padding, 74);
  }

  setAcademyPdfFont(context, 13, 900);
  context.fillStyle = pink;
  context.fillText("RESUMEN DE PAGOS", padding, 142);

  drawAcademyPdfWrappedText({
    color: ink,
    context,
    lineHeight: 34,
    maxLines: 2,
    maxWidth: 430,
    size: 32,
    text: academyName,
    weight: 900,
    x: padding,
    y: 184,
  });

  setAcademyPdfFont(context, 11, 800);
  context.fillStyle = muted;
  context.fillText(`Generado: ${generatedAt}`, padding, 238);

  drawAcademyPdfRoundRect(context, width - padding - 230, 56, 230, 142, 10, "rgba(255,255,255,0.72)", border);
  setAcademyPdfFont(context, 11, 900);
  context.fillStyle = muted;
  context.fillText("TOTAL A PAGAR", width - padding - 206, 91);
  setAcademyPdfFont(context, 28, 900);
  context.fillStyle = pink;
  context.fillText(formatAdminCurrency(totalAmount, currency), width - padding - 206, 131);
  setAcademyPdfFont(context, 12, 800);
  context.fillStyle = muted;
  context.fillText(`${participantCount} participante${participantCount === 1 ? "" : "s"}`, width - padding - 206, 165);

  context.fillStyle = cyan;
  context.fillRect(padding, 262, width - padding * 2, 3);
}

function drawAcademyPaymentSummaryFooter(
  page: { context: CanvasRenderingContext2D; height: number; width: number },
  pageIndex: number,
  totalPages: number,
) {
  const padding = 56;
  const y = page.height - 48;

  page.context.strokeStyle = "rgba(36, 34, 33, 0.12)";
  page.context.beginPath();
  page.context.moveTo(padding, y - 26);
  page.context.lineTo(page.width - padding, y - 26);
  page.context.stroke();

  setAcademyPdfFont(page.context, 10, 800);
  page.context.fillStyle = "rgba(36, 34, 33, 0.52)";
  page.context.fillText("Levitate MX - Pagos de inscripción", padding, y);
  page.context.textAlign = "right";
  page.context.fillText(`${pageIndex + 1} / ${totalPages}`, page.width - padding, y);
  page.context.textAlign = "left";
}

function getAcademyPaymentSummaryRowLayout(context: CanvasRenderingContext2D, row: AcademyPaymentSummaryPdfRow) {
  setAcademyPdfFont(context, 13, 900);
  const participantLines = getAcademyPdfWrappedLines(context, row.participantName, 430).slice(0, 2);
  setAcademyPdfFont(context, 11, 850);
  const lineLayouts = row.lines.map((line) => {
    const titleLines = getAcademyPdfWrappedLines(context, line.title, 390).slice(0, 2);
    return {
      height: Math.max(42, titleLines.length * 15 + 23),
      titleLines,
    };
  });
  const conceptsHeight = lineLayouts.reduce((sum, layout) => sum + layout.height + 6, 0);

  return {
    height: Math.max(94, 50 + participantLines.length * 17 + conceptsHeight),
    lineLayouts,
    participantLines,
  };
}

function drawAcademyPaymentSummaryTableHeader(context: CanvasRenderingContext2D, y: number) {
  const padding = 56;

  drawAcademyPdfRoundRect(context, padding, y, 730, 36, 8, "#242221");
  setAcademyPdfFont(context, 10, 900);
  context.fillStyle = "#fffaf4";
  context.fillText("PARTICIPANTE Y COREOGRAFÍAS", padding + 14, y + 23);
  context.textAlign = "right";
  context.fillText("MONTO A PAGAR", padding + 716, y + 23);
  context.textAlign = "left";
}

function drawAcademyPaymentSummaryRow({
  context,
  index,
  row,
  y,
}: {
  context: CanvasRenderingContext2D;
  index: number;
  row: AcademyPaymentSummaryPdfRow;
  y: number;
}) {
  const padding = 56;
  const layout = getAcademyPaymentSummaryRowLayout(context, row);
  const rowHeight = layout.height;
  const background = index % 2 === 0 ? "rgba(255,255,255,0.76)" : "rgba(255,255,255,0.48)";
  const ink = "#242221";
  const muted = "rgba(36, 34, 33, 0.58)";
  const softMuted = "rgba(36, 34, 33, 0.42)";
  const pink = "#df4f95";
  const contentX = padding + 18;
  const amountRightX = padding + 712;

  drawAcademyPdfRoundRect(context, padding, y, 730, rowHeight, 8, background, "rgba(36, 34, 33, 0.1)");

  setAcademyPdfFont(context, 13, 900);
  context.fillStyle = ink;
  layout.participantLines.forEach((line, lineIndex) => {
    context.fillText(line, contentX, y + 25 + lineIndex * 17);
  });

  setAcademyPdfFont(context, 8, 900);
  context.fillStyle = muted;
  context.textAlign = "right";
  context.fillText("MONTO A PAGAR", amountRightX, y + 22);

  drawAcademyPdfFittedRightText({
    color: pink,
    context,
    maxWidth: 160,
    size: 17,
    text: formatAdminCurrency(row.totalAmount, row.currency),
    weight: 900,
    x: amountRightX,
    y: y + 43,
  });

  let conceptY = y + 28 + layout.participantLines.length * 17;
  layout.lineLayouts.forEach((lineLayout, lineIndex) => {
    const line = row.lines[lineIndex];
    const lineAmountText = line.isCourtesy ? "Cortesía" : formatAdminCurrency(line.amount, line.currency);
    const hasDiscount = line.discountAmount > 0 && !line.isCourtesy;
    const discountPercent = Math.round(line.discountRate * 100);
    const discountDetailText = discountPercent > 0
      ? `${formatAdminCurrency(line.baseAmount, line.currency)} - ${discountPercent}%`
      : `${formatAdminCurrency(line.baseAmount, line.currency)} - ${formatAdminCurrency(line.discountAmount, line.currency)}`;

    context.fillStyle = "rgba(223, 79, 149, 0.18)";
    context.fillRect(contentX, conceptY + 2, 3, lineLayout.height - 8);

    setAcademyPdfFont(context, 9, 900);
    context.fillStyle = pink;
    context.fillText(String(line.pricingPosition), contentX + 12, conceptY + 16);

    setAcademyPdfFont(context, 11, 850);
    context.fillStyle = ink;
    lineLayout.titleLines.forEach((titleLine, titleLineIndex) => {
      context.fillText(titleLine, contentX + 34, conceptY + 16 + titleLineIndex * 15);
    });

    setAcademyPdfFont(context, 8, 850);
    context.fillStyle = muted;
    context.fillText(
      `Categoría: ${line.category}`,
      contentX + 34,
      conceptY + 18 + lineLayout.titleLines.length * 15,
    );

    drawAcademyPdfFittedRightText({
      color: line.isCourtesy ? muted : pink,
      context,
      maxWidth: 138,
      minSize: 8,
      size: 11,
      text: lineAmountText,
      weight: 900,
      x: amountRightX,
      y: conceptY + 17,
    });

    if (line.isCourtesy) {
      drawAcademyPdfFittedRightText({
        color: softMuted,
        context,
        maxWidth: 138,
        minSize: 7,
        size: 8,
        text: `Base ${formatAdminCurrency(line.baseAmount, line.currency)}`,
        weight: 800,
        x: amountRightX,
        y: conceptY + 32,
      });
    } else if (hasDiscount) {
      drawAcademyPdfFittedRightText({
        color: softMuted,
        context,
        maxWidth: 138,
        minSize: 7,
        size: 8,
        text: discountDetailText,
        weight: 800,
        x: amountRightX,
        y: conceptY + 32,
      });
    }

    conceptY += lineLayout.height + 6;
  });

  return rowHeight;
}

function createAcademyPaymentInstructionsPage({
  academyName,
  currency,
  generatedAt,
  logo,
  participantCount,
  totalAmount,
}: {
  academyName: string;
  currency: string;
  generatedAt: string;
  logo: HTMLImageElement | null;
  participantCount: number;
  totalAmount: number;
}) {
  const page = createAcademyPaymentSummaryCanvasPage();
  const { context, width } = page;
  const padding = 56;
  const card = "rgba(255,255,255,0.72)";
  const border = "rgba(36, 34, 33, 0.12)";
  const ink = "#242221";
  const muted = "rgba(36, 34, 33, 0.62)";
  const pink = "#df4f95";
  const cyan = "#57bdd1";
  const paymentUrl = getAcademyPaymentSummaryUrl();
  const steps = [
    `Entrar a ${paymentUrl}.`,
    "Consultar la CURP del alumno que se va a pagar.",
    "Revisar el monto final y abrir las opciones de pago.",
    "Elegir Banamex u OXXO y copiar el concepto individual exactamente como aparece.",
    "Realizar el pago por el monto exacto y subir el comprobante en la misma página.",
  ];

  drawAcademyPaymentSummaryHeader({
    academyName,
    context,
    currency,
    generatedAt,
    logo,
    participantCount,
    totalAmount,
    width,
  });

  setAcademyPdfFont(context, 24, 900);
  context.fillStyle = ink;
  context.fillText("Cómo realizar el pago", padding, 336);

  drawAcademyPdfRoundRect(context, padding, 370, width - padding * 2, 316, 10, card, border);
  let y = 420;

  steps.forEach((step, index) => {
    context.beginPath();
    context.fillStyle = index === 0 ? pink : "rgba(223, 79, 149, 0.14)";
    context.arc(padding + 24, y - 5, 14, 0, Math.PI * 2);
    context.fill();
    setAcademyPdfFont(context, 10, 900);
    context.fillStyle = index === 0 ? "#fffaf4" : pink;
    context.textAlign = "center";
    context.fillText(String(index + 1), padding + 24, y - 1);
    context.textAlign = "left";

    const usedLines = drawAcademyPdfWrappedText({
      color: ink,
      context,
      lineHeight: 18,
      maxLines: 2,
      maxWidth: width - padding * 2 - 84,
      size: 13,
      text: step,
      weight: 760,
      x: padding + 56,
      y,
    });
    y += Math.max(42, usedLines * 18 + 20);
  });

  setAcademyPdfFont(context, 18, 900);
  context.fillStyle = ink;
  context.fillText("Datos de pago disponibles", padding, 746);

  const methodGap = 18;
  const methodWidth = (width - padding * 2 - methodGap) / 2;

  registrationPaymentMethodSections.forEach((method, methodIndex) => {
    const x = padding + methodIndex * (methodWidth + methodGap);
    const methodY = 780;

    drawAcademyPdfRoundRect(context, x, methodY, methodWidth, 204, 10, card, border);
    setAcademyPdfFont(context, 15, 900);
    context.fillStyle = methodIndex === 0 ? pink : ink;
    context.fillText(method.title, x + 22, methodY + 38);

    method.rows.forEach((row, rowIndex) => {
      const rowY = methodY + 76 + rowIndex * 42;

      setAcademyPdfFont(context, 9, 900);
      context.fillStyle = muted;
      context.fillText(row.label.toUpperCase(), x + 22, rowY);
      drawAcademyPdfWrappedText({
        color: ink,
        context,
        lineHeight: 15,
        maxLines: 2,
        maxWidth: methodWidth - 44,
        size: 12,
        text: row.value,
        weight: 820,
        x: x + 22,
        y: rowY + 20,
      });
    });
  });

  drawAcademyPdfRoundRect(context, padding, 1028, width - padding * 2, 72, 10, "rgba(87, 189, 209, 0.12)", "rgba(87, 189, 209, 0.34)");
  context.fillStyle = cyan;
  context.fillRect(padding + 22, 1048, 4, 32);
  drawAcademyPdfWrappedText({
    color: ink,
    context,
    lineHeight: 17,
    maxLines: 2,
    maxWidth: width - padding * 2 - 62,
    size: 12,
    text: "Importante: cada alumno tiene un concepto individual. Si el pago se realiza sin ese concepto o por un monto distinto, la validación puede tardar más.",
    weight: 780,
    x: padding + 42,
    y: 1054,
  });

  return page;
}

async function createAcademyPaymentSummaryPdfBlob({
  academyName,
  lookups,
}: {
  academyName: string;
  lookups: RegistrationInscriptionLookup[];
}) {
  await document.fonts?.ready;

  const rows = getAcademyPaymentSummaryRows(lookups);
  const participantCount = lookups.length;
  const currency = lookups.find((lookup) => getAcademyPaymentLookupCurrency(lookup)) ? getAcademyPaymentLookupCurrency(lookups[0]) : "MXN";
  const totalAmount = lookups.reduce((sum, lookup) => sum + Number(lookup.subtotal || 0), 0);
  const generatedAt = formatMexicoCityDateTime(new Date());
  const logo = await loadAdminImage("/assets/levitate-logo-mx.png").catch(() => null);
  const pages: Array<ReturnType<typeof createAcademyPaymentSummaryCanvasPage>> = [];
  const createTablePage = () => {
    const page = createAcademyPaymentSummaryCanvasPage();

    drawAcademyPaymentSummaryHeader({
      academyName,
      context: page.context,
      currency,
      generatedAt,
      logo,
      participantCount,
      totalAmount,
      width: page.width,
    });
    drawAcademyPaymentSummaryTableHeader(page.context, 300);
    return page;
  };
  let page = createTablePage();
  let y = 348;
  const bottomY = 1090;

  if (rows.length === 0) {
    drawAcademyPdfRoundRect(page.context, 56, y, 730, 92, 10, "rgba(255,255,255,0.72)", "rgba(36, 34, 33, 0.12)");
    drawAcademyPdfWrappedText({
      color: "rgba(36, 34, 33, 0.66)",
      context: page.context,
      lineHeight: 20,
      maxLines: 2,
      maxWidth: 650,
      size: 14,
      text: "Todavía no hay participantes registrados para generar el resumen.",
      weight: 800,
      x: 84,
      y: y + 38,
    });
  }

  rows.forEach((row, index) => {
    const rowHeight = getAcademyPaymentSummaryRowLayout(page.context, row).height;

    if (y + rowHeight > bottomY) {
      pages.push(page);
      page = createTablePage();
      y = 348;
    }

    const drawnHeight = drawAcademyPaymentSummaryRow({ context: page.context, index, row, y });
    y += drawnHeight + 8;
  });

  pages.push(page);
  pages.push(
    createAcademyPaymentInstructionsPage({
      academyName,
      currency,
      generatedAt,
      logo,
      participantCount,
      totalAmount,
    }),
  );

  pages.forEach((summaryPage, pageIndex) => {
    drawAcademyPaymentSummaryFooter(summaryPage, pageIndex, pages.length);
  });

  return createMultiImagePdfBlob(pages);
}

function getPendingRegistrationAmount(totals: RegistrationAdminOrderTotals | null) {
  return Math.max(0, (totals?.amount ?? 0) - (totals?.paidAmount ?? 0));
}

function toRegistrationCsvValue(value: unknown) {
  const text = value == null ? "" : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function createUtf8EncodedBlob(contents: string, type: string) {
  // Excel on Windows may ignore the Blob charset and assume ANSI unless the
  // file starts with a UTF-8 byte-order mark.
  return new Blob(["\uFEFF", contents], { type });
}

function downloadRegistrationOrdersCsv(orders: RegistrationInscriptionOrder[], eventId: string, shop: boolean) {
  const headers = [
    "Tipo",
    "Referencia",
    "Comprador",
    "Correo comprador",
    "CURP",
    "WhatsApp",
    "Participante",
    "Academia",
    "Concepto",
    "Monto",
    "Pagado",
    "Estado",
    "Comprobante",
    "Boletos QR",
    "Revisado por",
    "Revisado el",
    "Motivo rechazo",
    "Mensaje rechazo",
  ];
  const rows = orders.map((order) => [
    getAdminOrderTypeLabel(order),
    getRegistrationInscriptionPaymentReference(order),
    getRegistrationOrderBuyerLabel(order),
    order.buyerEmail ?? "",
    order.curp,
    order.buyerPhone ?? "",
    order.participantName,
    order.academyName,
    getInscriptionOrderConcept(order),
    order.amount,
    order.paidAmount,
    getInscriptionOrderStatusLabel(order.status),
    order.proof?.fileName ?? "",
    order.ticketCount ?? order.tickets?.length ?? 0,
    order.reviewedBy ?? "",
    order.reviewedAt ?? "",
    getPaymentRejectionReasonLabel(order.rejectionReason),
    order.rejectionMessage ?? "",
  ]);
  const csv = [headers, ...rows].map((row) => row.map(toRegistrationCsvValue).join(",")).join("\n");
  const blob = createUtf8EncodedBlob(csv, "text/csv;charset=utf-8");
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `levitate-${shop ? "tienda" : "pagos"}-${eventId}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

function downloadTicketDashboardCsv(rows: TicketDashboardRow[], eventId: string) {
  const headers = [
    "Alumno",
    "CURP",
    "Academia",
    "Eventos",
    "Boletos pedidos",
    "Boletos confirmados",
    "Listo para bloque",
    "QR generados",
    "QR activos",
    "QR usados",
    "Pendientes",
    "Rechazados",
    "Órdenes",
    "Última orden",
    "Estado última orden",
  ];
  const csvRows = rows.map((row) => [
    row.participantName,
    row.curp,
    row.academyName,
    getVenueLabel(row.venue),
    row.requestedTickets,
    row.paidTickets,
    isTicketBlockReady(row) ? "Sí" : "No",
    row.generatedTickets,
    row.activeTickets,
    row.usedTickets,
    row.pendingTickets,
    row.rejectedTickets,
    row.orderCount,
    row.latestReference,
    getAdminPaymentStatusLabel(row.latestStatus),
  ]);
  const csv = [headers, ...csvRows].map((row) => row.map(toRegistrationCsvValue).join(",")).join("\n");
  const blob = createUtf8EncodedBlob(csv, "text/csv;charset=utf-8");
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `levitate-boletos-por-nino-${eventId}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

function downloadMediaOrdersCsv(orders: RegistrationInscriptionOrder[], dances: RegistrationDance[], eventId: string) {
  const headers = [
    "Referencia",
    "Comprador",
    "Correo comprador",
    "CURP",
    "WhatsApp",
    "Participante",
    "Academia",
    "Paquete",
    "Coreografía",
    "Bloque",
    "Cantidad",
    "Monto",
    "Pagado",
    "Estado",
    "Comprobante",
    "Fecha",
  ];
  const csvRows = orders.map((order) => [
    getRegistrationInscriptionPaymentReference(order),
    getRegistrationOrderBuyerLabel(order),
    order.buyerEmail ?? "",
    order.curp,
    order.buyerPhone ?? "",
    order.participantName,
    order.academyName,
    getOrderMediaConcept(order),
    getOrderMediaChoreographyLabel(order),
    getOrderMediaBlockLabel(order, dances),
    getOrderMediaItemCount(order),
    order.amount,
    order.paidAmount,
    getAdminPaymentStatusLabel(order.status),
    order.proof?.fileName ?? "",
    getAdminOrderDate(order).date,
  ]);
  const csv = [headers, ...csvRows].map((row) => row.map(toRegistrationCsvValue).join(",")).join("\n");
  const blob = createUtf8EncodedBlob(csv, "text/csv;charset=utf-8");
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `levitate-foto-video-${eventId}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

function downloadAdminParticipantsCsv(rows: RegistrationParticipantOperationalRow[], fileName = "levitate-participantes.csv") {
  const headers = [
    "Participante",
    "CURP",
    "Academia",
    "División",
    "Talla de playera",
    "Disciplina",
    "Costo inscripción",
    "Pago confirmado",
    "% inscripción",
    "Boletos confirmados",
    "Estado",
    "Explicación",
    "Última actividad",
  ];
  const csvRows = rows.map((row) => [
    row.participant.fullName,
    row.participant.curp,
    row.participant.academyName,
    getProgramDivisionLabel(row.participant.division),
    getOptionLabel(shirtSizes, row.participant.shirtSize),
    row.discipline,
    row.registrationTotal,
    row.confirmedPaymentAmount,
    `${row.paymentPercent}%`,
    row.confirmedTicketCount,
    getParticipantOperationalStatusLabel(row.status),
    row.statusDetail,
    `${row.latestActivity.title} · ${getAdminDateLabel(row.latestActivity.date)}`,
  ]);

  const csv = [headers, ...csvRows].map((row) => row.map(toRegistrationCsvValue).join(",")).join("\n");
  const blob = createUtf8EncodedBlob(csv, "text/csv;charset=utf-8");
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

function downloadAdminChoreographersCsv(choreographers: RegistrationAdminChoreographer[], fileName = "levitate-coreografos.csv") {
  const headers = ["Nombre", "Academia", "Correo", "Teléfono", "Talla de playera", "Maestro Relevé", "Coreografías", "Última actividad"];
  const rows = choreographers.map((choreographer) => [
    choreographer.fullName,
    choreographer.academyName,
    choreographer.email ?? "",
    choreographer.phone ?? "",
    getOptionLabel(shirtSizes, choreographer.shirtSize),
    choreographer.isReleveTeacher ? "Sí" : "No",
    choreographer.danceCount,
    choreographer.latestDanceTitle
      ? `${choreographer.latestDanceTitle} · ${getAdminDateLabel(choreographer.latestDanceAt ?? choreographer.createdAt)}`
      : `Registro creado · ${getAdminDateLabel(choreographer.createdAt)}`,
  ]);
  const csv = [headers, ...rows].map((row) => row.map(toRegistrationCsvValue).join(",")).join("\n");
  const blob = createUtf8EncodedBlob(csv, "text/csv;charset=utf-8");
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

function downloadAdminChoreographiesCsv(dances: RegistrationDance[], fileName = "levitate-coreografias.csv") {
  const headers = [
    "Coreografía",
    "Academia",
    "Género",
    "Subgénero",
    "Categoría",
    "Nivel",
    "División",
    "Sede",
    "Coreógrafos",
    "Participantes",
    "Música",
    "Fecha",
  ];
  const rows = dances.map((dance) => [
    dance.title,
    dance.academyName ?? "",
    getOptionLabel(danceGenres, dance.genre),
    getDanceSubgenreLabel(dance),
    getOptionLabel(danceCategoriesByGenre[dance.genre] ?? danceCategories, dance.category),
    getDanceLevelLabel(dance.level),
    getProgramDivisionLabel(getDanceProgramDivision(dance)),
    getVenueLabel(dance.venue),
    dance.choreographers.map((choreographer) => choreographer.fullName).join("; "),
    dance.participants.map((participant) => participant.fullName).join("; "),
    dance.musicUpload?.fileName ?? "Sin música",
    getAdminDateLabel(dance.createdAt),
  ]);
  const csv = [headers, ...rows].map((row) => row.map(toRegistrationCsvValue).join(",")).join("\n");
  const blob = createUtf8EncodedBlob(csv, "text/csv;charset=utf-8");
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

function downloadRegistrationDashboardCsv({
  dateWindow,
  mediaTotals,
  orders,
  participants,
  programDances,
  ticketTotals,
  venueFilter,
  venueMetric,
  venueSlices,
}: {
  dateWindow: RegistrationDashboardDateWindow;
  mediaTotals: ReturnType<typeof getMediaDashboardTotals>;
  orders: RegistrationInscriptionOrder[];
  participants: RegistrationAdminParticipant[];
  programDances: RegistrationDance[];
  ticketTotals: ReturnType<typeof getTicketDashboardTotals>;
  venueFilter: string;
  venueMetric: RegistrationDashboardVenueMetric;
  venueSlices: RegistrationDashboardVenueSlice[];
}) {
  const academyCount = getDashboardAcademyKeys(participants, orders).size;
  const participantPaymentCounts = getDashboardParticipantPaymentCounts(participants, orders);
  const revenueBreakdown = getDashboardRevenueBreakdown(orders);
  const summaryRows = [
    ["Reporte", "Panel general Levitate MX"],
    ["Periodo", dateWindow.label],
    ["Filtro sede", venueFilter === "all" ? "Todas" : getVenueLabel(venueFilter)],
    ["Generado", formatMexicoCityDateTime(new Date())],
    [],
    ["Métrica", "Valor"],
    ["Academias con actividad", academyCount],
    ["Participantes únicos", getDashboardUniqueParticipantCount(participants)],
    ["Participantes sin inscripción confirmada", participantPaymentCounts.withoutConfirmedOrder],
    ["Coreografías en programa", programDances.length],
    ["Boletos confirmados", ticketTotals.paidTickets],
    ["Boletos pendientes", ticketTotals.pendingTickets],
    ["Paquetes Foto/Video comprados", mediaTotals.requestedItems],
    ["Foto/Video pendientes de pago", mediaTotals.pending],
    ["Ingresos confirmados", getDashboardPaidRevenue(orders)],
    ["Pendiente de verificación", getDashboardPendingVerificationRevenue(orders)],
    [],
    ["Ingresos por tipo", "Monto"],
    ["Inscripciones", revenueBreakdown.registrations],
    ["Boletos", revenueBreakdown.tickets],
    ["Foto/Video", revenueBreakdown.media],
    ["Otros", revenueBreakdown.other],
    [],
    [`Distribución por sede (${getOptionLabel(registrationDashboardVenueMetricOptions, venueMetric)})`, "Valor", "Porcentaje"],
    ...venueSlices.map((slice) => [slice.label, slice.value, `${Math.round(slice.percent)}%`]),
  ];
  const csv = summaryRows.map((row) => row.map(toRegistrationCsvValue).join(",")).join("\n");
  const blob = createUtf8EncodedBlob(csv, "text/csv;charset=utf-8");
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `levitate-resumen-${venueFilter}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

function isAerialProgramBlock(block: ProgramBlock) {
  return block.rows.some((row) => row.genre === "aereo");
}

function getProgramHeaders(includeLevel = false, includeAction = false, includeProgram = false) {
  return [
    ...(includeProgram ? ["#"] : []),
    "COREOGRAFÍA",
    "ACADEMIA",
    "DIVISIÓN",
    "SUBGÉNERO",
    "CATEGORÍA",
    ...(includeLevel ? ["NIVEL"] : []),
    "COREÓGRAFOS",
    "PARTICIPANTE",
    "ESTADO",
    ...(includeProgram ? ["FECHA", "HORARIO", "DURACIÓN PROGRAMA (MM:SS)", "MARGEN (MM:SS)"] : []),
    ...(includeAction ? ["ACCIÓN"] : []),
  ];
}

function getProgramRowDisplay(row: ProgramRow, includeLevel = false, includeProgram = false) {
  const isReleveRow = normalizeProgramDivision(row.division) === "releve";
  const program = row.program;
  const duration = program?.durationSeconds;
  const margin = program?.marginSeconds;

  return [
    ...(includeProgram ? [program?.number ?? ""] : []),
    row.danceTitle,
    row.academyName,
    program?.divisionLabel ?? getProgramDivisionLabel(row.division),
    program?.subgenreLabel ?? getDanceSubgenreLabel(row),
    program?.categoryLabel ?? (isReleveRow ? "Relevé" : getOptionLabel(danceCategories, row.category)),
    ...(includeLevel ? [program?.levelLabel ?? (isReleveRow ? "No aplica" : getDanceLevelLabel(row.level))] : []),
    row.choreographers,
    program?.participants ?? (isReleveRow ? "Registro Relevé" : row.participants),
    program?.state ?? getAcademyOriginLabel({
      originCountry: row.academyOriginCountry,
      originState: row.academyOriginState,
      originType: row.academyOriginType,
    }),
    ...(includeProgram ? [
      program?.scheduledDate ?? "",
      program?.scheduledTime ?? "",
      typeof duration === "number" && Number.isFinite(duration) && duration >= 0 ? formatMusicDuration(duration).padStart(5, "0") : "",
      typeof margin === "number" && Number.isFinite(margin) && margin >= 0 ? formatMusicDuration(margin).padStart(5, "0") : "",
    ] : []),
  ];
}

function getProgramMusicDurationLabel(row: ProgramRow) {
  if (!row.hasMusicUpload) return "Sin música";
  if (row.musicDurationSeconds === null || !Number.isFinite(row.musicDurationSeconds) || row.musicDurationSeconds <= 0) {
    return "Duración pendiente";
  }

  return formatMusicDuration(row.musicDurationSeconds).padStart(5, "0");
}

async function downloadProgramXls(blocks: ProgramBlock[], eventId?: string) {
  const programRows = blocks.flatMap(block => block.rows);
  if (!programRows.length || programRows.length > 600 || new Set(programRows.map(row => row.danceId)).size !== programRows.length) {
    throw new Error("Selecciona un programa válido de hasta 600 coreografías para descargarlo.");
  }
  if (new Set(programRows.map(row => row.venue)).size !== 1) {
    throw new Error("Selecciona una sola sede antes de descargar el programa de jueceo.");
  }
  const requested = programRows.map((row, index) => ({ danceId: row.danceId, sourceRoutineId: String(index + 1) }));
  const issued = await requestRegistrationApi<{
    registrationEventId: string; token: string; links: { danceId: string; sourceRoutineId: string }[];
  }>("/api/registration/admin/participant-portal", {
    method: "POST", body: JSON.stringify({ action: "judging.program.issue", links: requested }),
  });
  const expectedIds = new Set(programRows.map(row => row.danceId));
  if (!issued || typeof issued !== "object" || (eventId && issued.registrationEventId !== eventId) || typeof issued.registrationEventId !== "string" || !/^[A-Za-z0-9_-]{1,100}$/.test(issued.registrationEventId)
    || typeof issued.token !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(issued.token)
    || !Array.isArray(issued.links) || issued.links.length !== requested.length) {
    throw new Error("No se pudo verificar la vinculación del programa. Vuelve a intentar la descarga.");
  }
  const sourceIds = new Set<string>(), issuedIds = new Map<string, string>();
  for (const link of issued.links) {
    if (!link || !expectedIds.has(link.danceId) || issuedIds.has(link.danceId)
      || typeof link.sourceRoutineId !== "string" || !/^[1-9][0-9]{0,8}$/.test(link.sourceRoutineId)
      || sourceIds.has(link.sourceRoutineId)) {
      throw new Error("No se pudo verificar la vinculación del programa. Vuelve a intentar la descarga.");
    }
    sourceIds.add(link.sourceRoutineId); issuedIds.set(link.danceId, link.sourceRoutineId);
  }
  const rows = blocks.flatMap((block) => {
    const includeLevel = isAerialProgramBlock(block);
    const includeProgram = block.rows.some((row) => row.program);
    const headers = [...getProgramHeaders(includeLevel, false, includeProgram), "DURACIÓN CANCIÓN (MM:SS)", "ID", "ID INSCRIPCIÓN", "ID EDICIÓN", "TOKEN VINCULACIÓN"];

    return [
      `<tr><td colspan="${headers.length - 3}" style="font-weight:700;background:#f0f0f0;">${toProgramHtmlValue(block.title)}</td></tr>`,
      `<tr>${headers.map((header,index) => `<th${index>=headers.length-3 ? ' style="display:none;mso-hide:all"' : ''}>${toProgramHtmlValue(header)}</th>`).join("")}</tr>`,
      ...block.rows.map((row) => `<tr>${[...getProgramRowDisplay(row, includeLevel, includeProgram), getProgramMusicDurationLabel(row), issuedIds.get(row.danceId)].map((value) => `<td>${toProgramHtmlValue(value, Boolean(row.program))}</td>`).join("")}${[row.danceId, issued.registrationEventId, issued.token].map(value => `<td style="display:none;mso-hide:all">${toProgramHtmlValue(value, true)}</td>`).join("")}</tr>`),
    ];
  });
  const worksheet = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <style>
      table { border-collapse: collapse; font-family: Arial, sans-serif; }
      th, td { border: 1px solid #999; padding: 6px 8px; mso-number-format:"\\@"; }
      th { background: #111; color: #fff; font-weight: 700; }
    </style>
  </head>
  <body>
    <table>${rows.join("")}</table>
  </body>
</html>`;
  const blob = createUtf8EncodedBlob(worksheet, "application/vnd.ms-excel;charset=utf-8");
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = eventId ? `levitate-programa-${eventId}.xls` : "levitate-programa.xls";
  link.click();
  URL.revokeObjectURL(url);
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

function isUnauthorizedRegistrationError(error: unknown) {
  return error instanceof RegistrationApiError && error.status === 401;
}

function redirectRegistrationAdmin(session: RegistrationSession | RegistrationBootstrap) {
  if (typeof window === "undefined" ||
    (session.user.role !== "admin" && session.user.role !== "judging_admin" && session.user.role !== "judging_viewer" && session.user.role !== "judge")) {
    return false;
  }

  window.location.replace(getRegistrationHomePath(session.user.role));
  return true;
}

function LevitateAdminLogo() {
  return (
    <div className="levitate-admin-logo" aria-label="Levitate MX">
      <img src="/assets/levitate-logo-mx.png" alt="Levitate MX" />
    </div>
  );
}

function AdminSocials() {
  return (
    <div className="levitate-admin-socials" aria-label="Redes sociales">
      <a href="https://www.facebook.com/mx.levitate/" aria-label="Facebook" rel="noreferrer" target="_blank">
        f
      </a>
      <a href="https://www.instagram.com/levitate.mx/" aria-label="Instagram" rel="noreferrer" target="_blank">
        ◎
      </a>
      <span aria-label="YouTube">▶</span>
    </div>
  );
}

function AdminTopBrand({ showBack = false }: { showBack?: boolean }) {
  return (
    <header className={`levitate-admin-topbar${showBack ? " levitate-admin-topbar--with-back" : ""}`}>
      {showBack ? (
        <a className="levitate-admin-back" href="/inscripciones">
          <ArrowLeft aria-hidden="true" size={18} />
          <span>Volver</span>
        </a>
      ) : null}
      <a className="levitate-admin-logo-link" href={showBack ? "/inscripciones" : "/"} aria-label="Levitate MX inicio">
        <LevitateAdminLogo />
      </a>
      {showBack ? null : <AdminSocials />}
    </header>
  );
}

function AdminField({ label, helper, icon: Icon, children, className = "" }: AdminFieldProps) {
  return (
    <label className={`levitate-admin-field ${className}`}>
      <span className="levitate-admin-field__label">
        {Icon ? <Icon aria-hidden="true" size={17} /> : null}
        {label}
      </span>
      {children}
      {helper ? <small>{helper}</small> : null}
    </label>
  );
}

function AdminSelect({
  id,
  name,
  options,
  defaultValue,
  disabled = false,
  placeholder,
  value,
  onChange,
}: {
  id: string;
  name?: string;
  options: FieldOption[];
  defaultValue?: string;
  disabled?: boolean;
  placeholder?: string;
  value?: string;
  onChange?: (event: ChangeEvent<HTMLSelectElement>) => void;
}) {
  return (
    <span className="levitate-admin-select">
      <select
        defaultValue={value === undefined ? (defaultValue ?? options[0]?.value) : undefined}
        disabled={disabled}
        id={id}
        name={name ?? id}
        onChange={onChange}
        required
        value={value}
      >
        {placeholder ? (
          <option disabled value="">
            {placeholder}
          </option>
        ) : null}
        {options.map((option) => (
          <option disabled={option.disabled} key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown aria-hidden="true" size={18} />
    </span>
  );
}

function AdminPanel({
  title,
  eyebrow,
  children,
  className = "",
}: {
  title: string;
  eyebrow?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`levitate-admin-panel ${className}`}>
      <div className="levitate-admin-panel__heading">
        {eyebrow ? <p>{eyebrow}</p> : null}
        <h1>{title}</h1>
      </div>
      {children}
    </section>
  );
}

function AdminStatusMessage({ message, tone = "success" }: { message: string; tone?: StatusTone }) {
  if (!message) {
    return null;
  }

  const Icon = tone === "success" ? ShieldCheck : CircleAlert;
  const toneClass =
    tone === "error"
      ? " levitate-auth-message--error"
      : tone === "warning"
        ? " levitate-auth-message--warning"
        : "";

  return (
    <p className={`levitate-auth-message${toneClass}`}>
      <Icon aria-hidden="true" size={17} />
      {message}
    </p>
  );
}

function SaveButton({
  disabled = false,
  isSaving = false,
  label = "Guardar registro",
}: {
  disabled?: boolean;
  isSaving?: boolean;
  label?: string;
}) {
  return (
    <button className="levitate-admin-save" disabled={disabled} type="submit">
      <Save aria-hidden="true" size={18} />
      {isSaving ? "Guardando..." : label}
    </button>
  );
}

function TransferList({
  sourceTitle,
  assignedTitle,
  sourceItems,
  selectedIds,
  onSelectionChange,
  emptyMessage,
  maxSelection,
  selectionHint,
}: {
  sourceTitle: string;
  assignedTitle: string;
  sourceItems: RegistrationDanceRelation[];
  selectedIds: string[];
  onSelectionChange: (ids: string[]) => void;
  emptyMessage: string;
  maxSelection?: number | null;
  selectionHint?: string;
}) {
  const [query, setQuery] = useState("");
  const selectedIdSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const selectedItems = sourceItems.filter((item) => selectedIdSet.has(item.id));
  const normalizedQuery = query.trim().toLowerCase();
  const filteredItems = normalizedQuery
    ? sourceItems.filter((item) => item.fullName.toLowerCase().includes(normalizedQuery))
    : sourceItems;
  const hasReachedLimit = Boolean(maxSelection && selectedIds.length >= maxSelection);

  const toggleItem = (id: string) => {
    if (selectedIdSet.has(id)) {
      onSelectionChange(selectedIds.filter((selectedId) => selectedId !== id));
      return;
    }

    if (maxSelection === 1) {
      onSelectionChange([id]);
      return;
    }

    if (hasReachedLimit) {
      return;
    }

    onSelectionChange([...selectedIds, id]);
  };

  return (
    <section className="levitate-admin-picker" aria-label={sourceTitle}>
      <header className="levitate-admin-picker__header">
        <div className="levitate-admin-picker__title">
          <Users aria-hidden="true" size={20} />
          <div>
            <h3>{sourceTitle}</h3>
            <p>{selectionHint || `Selecciona ${sourceTitle.toLowerCase()} para esta coreografía.`}</p>
          </div>
        </div>

        <div className="levitate-admin-picker__actions" aria-label={`${sourceTitle} acciones`}>
          <span>
            {selectedIds.length}
            {maxSelection ? `/${maxSelection}` : ""} seleccionados
          </span>
          <button
            disabled={sourceItems.length === 0 || Boolean(maxSelection)}
            onClick={() => onSelectionChange(sourceItems.map((item) => item.id))}
            type="button"
          >
            Todos
          </button>
          <button disabled={selectedIds.length === 0} onClick={() => onSelectionChange([])} type="button">
            Limpiar
          </button>
        </div>
      </header>

      <label className="levitate-admin-picker__search">
        <Search aria-hidden="true" size={17} />
        <span>Buscar</span>
        <input placeholder={`Buscar ${sourceTitle.toLowerCase()}`} value={query} onChange={(event) => setQuery(event.target.value)} type="search" />
      </label>

      <div className="levitate-admin-picker__selected" aria-label={assignedTitle}>
        <BadgeCheck aria-hidden="true" size={18} />
        <div>
          <strong>{assignedTitle}</strong>
          {selectedItems.map((item) => (
            <button key={item.id} onClick={() => toggleItem(item.id)} type="button">
              <X aria-hidden="true" size={14} />
              {item.fullName}
            </button>
          ))}
          {selectedItems.length === 0 ? <span>Sin selección todavía.</span> : null}
        </div>
      </div>

      <ul className="levitate-admin-picker__options" aria-label={sourceTitle}>
        {filteredItems.map((item) => {
          const isSelected = selectedIdSet.has(item.id);
          const isDisabled = !isSelected && hasReachedLimit && maxSelection !== 1;
          const actionLabel = isSelected ? "Seleccionado" : isDisabled ? "Límite alcanzado" : hasReachedLimit && maxSelection === 1 ? "Reemplazar" : "Agregar";

          return (
            <li key={item.id}>
              <button
                aria-pressed={isSelected}
                className={isSelected ? "is-selected" : ""}
                disabled={isDisabled}
                onClick={() => toggleItem(item.id)}
                type="button"
              >
                <span className="levitate-admin-picker__check" aria-hidden="true">
                  {isSelected ? <CheckCircle2 size={18} /> : <Plus size={18} />}
                </span>
                <span>{item.fullName}</span>
                <small>{actionLabel}</small>
              </button>
            </li>
          );
        })}
        {filteredItems.length === 0 ? <li className="levitate-admin-picker__empty">{emptyMessage}</li> : null}
      </ul>
    </section>
  );
}

function RegistrationPageScaffold({ children }: { children: ReactNode }) {
  return (
    <main className="levitate-admin-page">
      <AdminTopBrand />
      <div className="levitate-admin-rule" aria-hidden="true" />
      <div className="levitate-admin-page__body">{children}</div>
    </main>
  );
}

function LoadingRegistrationScreen() {
  return (
    <main className="levitate-admin-page levitate-auth-page">
      <AdminTopBrand showBack />
      <div className="levitate-admin-rule" aria-hidden="true" />
      <section className="levitate-auth-shell">
        <div className="levitate-auth-copy">
          <p>Panel de academias</p>
          <h1>Acceso Levitate</h1>
          <span aria-hidden="true" />
          <div>
            <ShieldCheck aria-hidden="true" size={22} />
            <strong>Preparando tu sesión de registro.</strong>
          </div>
        </div>
        <section className="levitate-auth-card" aria-label="Cargando acceso">
          <div className="levitate-auth-form">
            <AdminStatusMessage message="Validando sesión..." />
          </div>
        </section>
      </section>
    </main>
  );
}

export function LevitateRegistrationEntryRoute() {
  return (
    <main className="levitate-admin-page levitate-auth-page">
      <AdminTopBrand showBack />
      <div className="levitate-admin-rule" aria-hidden="true" />

      <section className="levitate-registration-choice">
        <div className="levitate-registration-choice__copy">
          <p>Registro Levitate</p>
          <h1>Elige tu acceso.</h1>
          <span aria-hidden="true" />
          <strong>
            Academias administran participantes y coreografías. Participantes consultan pagos y materiales asociados directamente a su CURP.
          </strong>
        </div>

        <div className="levitate-registration-choice__cards" aria-label="Tipos de registro">
          <a className="levitate-registration-choice-card" href="/registro/academias">
            <Building2 aria-hidden="true" size={28} />
            <span>Academias</span>
            <h2>Registrar academia</h2>
            <p>Acceso para titulares de academia: participantes, coreógrafos y coreografías.</p>
          </a>
          <a className="levitate-registration-choice-card" href="/registro/alumnos">
            <GraduationCap aria-hidden="true" size={28} />
            <span>Participantes</span>
            <h2>Ingresar con CURP</h2>
            <p>Consulta pagos, hojas de jueceo, fotos y videos sin usuario ni contraseña.</p>
          </a>
        </div>
      </section>
    </main>
  );
}

function LevitateAuthScreen({
  allowRegistration = true,
  onAuthenticated,
  systemMessage = "",
}: {
  allowRegistration?: boolean;
  onAuthenticated: (session: RegistrationSession | RegistrationBootstrap) => void;
  systemMessage?: string;
}) {
  const getInitialToken = (name: string) => {
    if (typeof window === "undefined") {
      return "";
    }

    return new URLSearchParams(window.location.search).get(name) || "";
  };
  const [verifyToken] = useState(() => getInitialToken("verifyToken"));
  const [resetToken] = useState(() => getInitialToken("resetToken"));
  const [mode, setMode] = useState<AuthMode>(() => {
    if (getInitialToken("verifyToken")) {
      return "verify";
    }

    if (getInitialToken("resetToken")) {
      return "reset";
    }

    return "login";
  });
  const [loginNotice, setLoginNotice] = useState(() =>
    getInitialToken("confirmed") ? "Correo confirmado. Ya puedes ingresar al panel." : "",
  );
  const [loginError, setLoginError] = useState("");
  const [registerError, setRegisterError] = useState("");
  const [forgotNotice, setForgotNotice] = useState("");
  const [forgotError, setForgotError] = useState("");
  const [resetError, setResetError] = useState("");
  const [verifyError, setVerifyError] = useState("");
  const [debugActionUrl, setDebugActionUrl] = useState("");
  const [academyOriginType, setAcademyOriginType] = useState("mexico");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleLoginSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    setIsSubmitting(true);
    setLoginNotice("");
    setLoginError("");
    setDebugActionUrl("");

    try {
      const username = getFormValue(formData, "username");
      const password = getFormValue(formData, "password");

      const session = await requestRegistrationApi<RegistrationSession>("/api/registration/auth/login", {
        body: JSON.stringify({
          username,
          password,
        }),
        method: "POST",
      });

      onAuthenticated(session);
    } catch (error) {
      setLoginError(getErrorMessage(error, "No se pudo iniciar sesión."));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotPasswordSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    setIsSubmitting(true);
    setForgotNotice("");
    setForgotError("");
    setDebugActionUrl("");

    try {
      const response = await requestRegistrationApi<RegistrationAuthActionResponse>(
        "/api/registration/auth/forgot-password",
        {
          body: JSON.stringify({
            identifier: getFormValue(formData, "identifier"),
          }),
          method: "POST",
        },
      );

      setForgotNotice(response.message || "Si encontramos una cuenta confirmada, enviaremos un enlace.");
      setDebugActionUrl(response.debugResetUrl || "");
    } catch (error) {
      setForgotError(getErrorMessage(error, "No se pudo solicitar el cambio de contraseña."));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetPasswordSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const password = getFormValue(formData, "password");
    const passwordConfirmation = getFormValue(formData, "passwordConfirmation");
    setIsSubmitting(true);
    setResetError("");

    try {
      if (password !== passwordConfirmation) {
        throw new Error("Las contraseñas no coinciden.");
      }

      const session = await requestRegistrationApi<RegistrationSession>("/api/registration/auth/reset-password", {
        body: JSON.stringify({
          password,
          token: resetToken,
        }),
        method: "POST",
      });

      onAuthenticated(session);
    } catch (error) {
      setResetError(getErrorMessage(error, "No se pudo cambiar la contraseña."));
    } finally {
      setIsSubmitting(false);
    }
  };

  const submitEmailVerification = useCallback(async () => {
    if (!verifyToken) {
      setVerifyError("El enlace de confirmación no incluye token.");
      return;
    }

    setIsSubmitting(true);
    setVerifyError("");

    try {
      const session = await requestRegistrationApi<RegistrationSession>("/api/registration/auth/verify-email", {
        body: JSON.stringify({
          token: verifyToken,
        }),
        method: "POST",
      });

      onAuthenticated(session);
    } catch (error) {
      setVerifyError(getErrorMessage(error, "No se pudo confirmar el correo."));
    } finally {
      setIsSubmitting(false);
    }
  }, [onAuthenticated, verifyToken]);

  const handleRegisterSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);
    setIsSubmitting(true);
    setRegisterError("");
    setDebugActionUrl("");

    try {
      const response = await requestRegistrationApi<RegistrationAuthActionResponse>("/api/registration/auth/register", {
        body: JSON.stringify({
          name: getFormValue(formData, "name"),
          username: getFormValue(formData, "username"),
          email: getFormValue(formData, "email"),
          password: getFormValue(formData, "password"),
          academy: getFormValue(formData, "academy"),
          phone: getFormValue(formData, "phone"),
          academyOriginType,
          academyState: getFormValue(formData, "academyState"),
          academyCountry: getFormValue(formData, "academyCountry"),
        }),
        method: "POST",
      });

      form.reset();
      setAcademyOriginType("mexico");
      setLoginNotice(response.message || "Te enviamos un correo para confirmar tu cuenta antes de ingresar.");
      setDebugActionUrl(response.debugVerificationUrl || "");
      setMode("login");
    } catch (error) {
      setRegisterError(getErrorMessage(error, "No se pudo crear el usuario."));
    } finally {
      setIsSubmitting(false);
    }
  };

  const showTabs = allowRegistration && (mode === "login" || mode === "register");

  return (
    <main className="levitate-admin-page levitate-auth-page">
      <AdminTopBrand showBack />
      <div className="levitate-admin-rule" aria-hidden="true" />

      <section className="levitate-auth-shell">
        <div className="levitate-auth-copy">
          <p>Panel de academias</p>
          <h1>Acceso Levitate</h1>
          <span aria-hidden="true" />
          <div>
            <ShieldCheck aria-hidden="true" size={22} />
            <strong>
              Gestión privada para titulares y responsables de academias. Registra a tus participantes, maestros y
              coreografías.
            </strong>
          </div>
        </div>

        <section className={`levitate-auth-card levitate-auth-card--${mode}`} aria-label="Acceso de usuario">
          {showTabs ? (
            <div className="levitate-auth-tabs" role="tablist" aria-label="Acceso o registro">
              <button
                aria-selected={mode === "login"}
                className={mode === "login" ? "is-active" : ""}
                onClick={() => {
                  setMode("login");
                  setLoginError("");
                  setRegisterError("");
                  setDebugActionUrl("");
                }}
                role="tab"
                type="button"
              >
                <LogIn aria-hidden="true" size={17} />
                Ingresar
              </button>
              <button
                aria-selected={mode === "register"}
                className={mode === "register" ? "is-active" : ""}
                onClick={() => {
                  setMode("register");
                  setLoginNotice("");
                  setLoginError("");
                  setRegisterError("");
                  setDebugActionUrl("");
                }}
                role="tab"
                type="button"
              >
                <UserPlus aria-hidden="true" size={17} />
                Crear usuario
              </button>
            </div>
          ) : null}

          {mode === "login" ? (
            <form className="levitate-auth-form levitate-auth-form--login" onSubmit={handleLoginSubmit}>
              <AdminStatusMessage message={systemMessage} tone="error" />
              <AdminStatusMessage message={loginNotice} />
              {debugActionUrl ? (
                <a className="levitate-auth-debug-link" href={debugActionUrl}>
                  Abrir enlace local
                </a>
              ) : null}
              <AdminField icon={AtSign} label="Usuario o correo">
                <input autoComplete="username" name="username" required type="text" />
              </AdminField>
              <AdminField icon={KeyRound} label="Contraseña">
                <input autoComplete="current-password" name="password" required type="password" />
              </AdminField>
              <button
                className="levitate-auth-text-button"
                onClick={() => {
                  setMode("forgot");
                  setForgotNotice("");
                  setForgotError("");
                  setDebugActionUrl("");
                }}
                type="button"
              >
                Olvidé mi contraseña
              </button>
              <AdminStatusMessage message={loginError} tone="error" />
              <button className="levitate-auth-submit" disabled={isSubmitting} type="submit">
                <LogIn aria-hidden="true" size={18} />
                {isSubmitting ? "Ingresando..." : "Ingresar"}
              </button>
            </form>
          ) : null}

          {allowRegistration && mode === "register" ? (
            <form className="levitate-auth-form levitate-auth-form--register" onSubmit={handleRegisterSubmit}>
              <AdminStatusMessage message={systemMessage} tone="error" />
              <span className="levitate-auth-form__section-label">Responsable</span>
              <AdminField icon={Users} label="Nombre del responsable">
                <input autoComplete="name" name="name" required type="text" />
              </AdminField>
              <AdminField icon={AtSign} label="Usuario">
                <input autoComplete="username" name="username" required type="text" />
              </AdminField>
              <AdminField icon={Mail} label="Correo electrónico">
                <input autoComplete="email" name="email" required type="email" />
              </AdminField>
              <AdminField helper="Mínimo 8 caracteres." icon={KeyRound} label="Contraseña">
                <input autoComplete="new-password" minLength={8} name="password" required type="password" />
              </AdminField>
              <span className="levitate-auth-form__section-label">Academia</span>
              <AdminField icon={Building2} label="Nombre de la Academia o Escuela">
                <input name="academy" required type="text" />
              </AdminField>
              <AdminField icon={Phone} label="Teléfono">
                <input autoComplete="tel" name="phone" required type="tel" />
              </AdminField>
              <AdminField icon={Globe2} label="Origen de la academia">
                <AdminSelect
                  id="academy-origin-type"
                  name="academyOriginType"
                  onChange={(event) => setAcademyOriginType(event.target.value)}
                  options={academyOriginTypeOptions}
                  value={academyOriginType}
                />
              </AdminField>
              {academyOriginType === "mexico" ? (
                <AdminField icon={MapPin} label="Estado">
                  <AdminSelect defaultValue="" id="academy-origin-state" name="academyState" options={mexicoStateOptions} placeholder="Selecciona un estado" />
                </AdminField>
              ) : (
                <AdminField icon={Globe2} label="País">
                  <input autoComplete="country-name" name="academyCountry" placeholder="País de la academia" required type="text" />
                </AdminField>
              )}
              <AdminStatusMessage message={registerError} tone="error" />
              <button className="levitate-auth-submit" disabled={isSubmitting} type="submit">
                <UserPlus aria-hidden="true" size={18} />
                {isSubmitting ? "Creando..." : "Crear usuario"}
              </button>
            </form>
          ) : null}

          {mode === "forgot" ? (
            <form className="levitate-auth-form levitate-auth-form--forgot" onSubmit={handleForgotPasswordSubmit}>
              <div className="levitate-auth-action-heading">
                <Mail aria-hidden="true" size={20} />
                <div>
                  <span>Recuperar contraseña</span>
                  <p>Escribe tu usuario o correo confirmado y te enviaremos un enlace temporal.</p>
                </div>
              </div>
              <AdminField icon={AtSign} label="Usuario o correo">
                <input autoComplete="username" name="identifier" required type="text" />
              </AdminField>
              <AdminStatusMessage message={forgotNotice} />
              {debugActionUrl ? (
                <a className="levitate-auth-debug-link" href={debugActionUrl}>
                  Abrir enlace local
                </a>
              ) : null}
              <AdminStatusMessage message={forgotError} tone="error" />
              <button className="levitate-auth-submit" disabled={isSubmitting} type="submit">
                <Mail aria-hidden="true" size={18} />
                {isSubmitting ? "Enviando..." : "Enviar enlace"}
              </button>
              <button
                className="levitate-auth-text-button levitate-auth-text-button--center"
                onClick={() => {
                  setMode("login");
                  setForgotNotice("");
                  setForgotError("");
                  setDebugActionUrl("");
                }}
                type="button"
              >
                Volver al login
              </button>
            </form>
          ) : null}

          {mode === "reset" ? (
            <form className="levitate-auth-form levitate-auth-form--reset" onSubmit={handleResetPasswordSubmit}>
              <div className="levitate-auth-action-heading">
                <KeyRound aria-hidden="true" size={20} />
                <div>
                  <span>Nueva contraseña</span>
                  <p>Define una contraseña nueva para entrar al panel de academias.</p>
                </div>
              </div>
              <AdminField helper="Mínimo 8 caracteres." icon={KeyRound} label="Contraseña nueva">
                <input autoComplete="new-password" minLength={8} name="password" required type="password" />
              </AdminField>
              <AdminField icon={KeyRound} label="Confirmar contraseña">
                <input autoComplete="new-password" minLength={8} name="passwordConfirmation" required type="password" />
              </AdminField>
              <AdminStatusMessage message={resetError} tone="error" />
              <button className="levitate-auth-submit" disabled={isSubmitting || !resetToken} type="submit">
                <KeyRound aria-hidden="true" size={18} />
                {isSubmitting ? "Guardando..." : "Cambiar contraseña"}
              </button>
              <button
                className="levitate-auth-text-button levitate-auth-text-button--center"
                onClick={() => {
                  setMode("login");
                  setResetError("");
                }}
                type="button"
              >
                Volver al login
              </button>
            </form>
          ) : null}

          {mode === "verify" ? (
            <form
              className="levitate-auth-form levitate-auth-form--verify"
              onSubmit={(event) => {
                event.preventDefault();
                void submitEmailVerification();
              }}
            >
              <div className="levitate-auth-action-heading">
                <ShieldCheck aria-hidden="true" size={20} />
                <div>
                  <span>Confirmando correo</span>
                  <p>Estamos validando el enlace para activar tu acceso de academia.</p>
                </div>
              </div>
              <AdminStatusMessage message={verifyError} tone="error" />
              <button className="levitate-auth-submit" disabled={isSubmitting || !verifyToken} type="submit">
                <ShieldCheck aria-hidden="true" size={18} />
                {isSubmitting ? "Confirmando..." : "Confirmar correo"}
              </button>
              <button
                className="levitate-auth-text-button levitate-auth-text-button--center"
                onClick={() => {
                  setMode("login");
                  setVerifyError("");
                }}
                type="button"
              >
                Volver al login
              </button>
            </form>
          ) : null}
        </section>
      </section>
    </main>
  );
}

function LevitateStudentAuthScreen({
  onAuthenticated,
  systemMessage = "",
}: {
  onAuthenticated: (session: StudentRegistrationSession) => void;
  systemMessage?: string;
}) {
  const [accessError, setAccessError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleAccessSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    setIsSubmitting(true);
    setAccessError("");

    try {
      const curp = getFormValue(formData, "curp").toUpperCase();

      const session = await requestRegistrationApi<StudentRegistrationSession>("/api/registration/student/login", {
        body: JSON.stringify({
          curp,
        }),
        method: "POST",
      });

      onAuthenticated(session);
    } catch (error) {
      setAccessError(getErrorMessage(error, "No se pudo acceder al portal."));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="levitate-admin-page levitate-auth-page">
      <AdminTopBrand showBack />
      <div className="levitate-admin-rule" aria-hidden="true" />

      <section className="levitate-auth-shell levitate-student-auth-shell">
        <div className="levitate-auth-copy">
          <p>Portal de participante</p>
          <h1>Ingresa con tu CURP.</h1>
          <span aria-hidden="true" />
          <div>
            <ShieldCheck aria-hidden="true" size={22} />
            <strong>Consulta pagos, hojas de jueceo, fotos y videos asociados a la CURP registrada por tu academia.</strong>
          </div>
        </div>

        <section className="levitate-auth-card" aria-label="Acceso de participante">
          <form className="levitate-auth-form" onSubmit={handleAccessSubmit}>
            <AdminStatusMessage message={systemMessage} tone="error" />
            <AdminField helper="La CURP debe tener 18 caracteres." icon={ClipboardList} label="CURP">
              <input autoComplete="off" maxLength={18} minLength={18} name="curp" required type="text" />
            </AdminField>
            <AdminStatusMessage message={accessError} tone="error" />
            <button className="levitate-auth-submit" disabled={isSubmitting} type="submit">
              <LogIn aria-hidden="true" size={18} />
              {isSubmitting ? "Ingresando..." : "Ingresar con CURP"}
            </button>
          </form>
        </section>
      </section>
    </main>
  );
}

function LevitateStudentPortal({
  session,
  onLogout,
}: {
  session: StudentRegistrationSession;
  onLogout: () => void;
}) {
  return (
    <main className="levitate-admin-page levitate-student-portal">
      <AdminTopBrand />
      <div className="levitate-admin-rule" aria-hidden="true" />

      <section className="levitate-student-portal__hero">
        <div>
          <p>Portal de participante</p>
          <h1>Hola, {session.registrations[0]?.fullName || "participante Levitate"}.</h1>
          <div className="levitate-student-portal__meta">
            <span>CURP: {session.user.curp}</span>
            <span>{session.registrations.length} registro(s) asociado(s)</span>
            <span>{session.dances.length} coreografía(s)</span>
          </div>
        </div>
        <button className="levitate-admin-save levitate-student-portal__logout" onClick={onLogout} type="button">
          <LogOut aria-hidden="true" size={18} />
          Salir
        </button>
      </section>

      <section className="levitate-student-module-grid" aria-label="Acciones de participante">
        {studentPortalModules.map((module) => {
          const Icon = module.icon;
          const resource = module.resourceType
            ? session.resources.find((item) => item.type === module.resourceType && item.url)
            : undefined;
          const href = resource?.url || module.href;
          const isAvailable = Boolean(href);

          return isAvailable ? (
            <a className="levitate-student-module-card" href={href} key={module.title}>
              <Icon aria-hidden="true" size={24} />
              <h2>{module.title}</h2>
              <p>{resource?.title || module.text}</p>
              <span>{module.action}</span>
            </a>
          ) : (
            <article className="levitate-student-module-card is-disabled" key={module.title}>
              <Icon aria-hidden="true" size={24} />
              <h2>{module.title}</h2>
              <p>{module.text}</p>
              <span>Próximamente</span>
            </article>
          );
        })}
      </section>

      <section className="levitate-student-data-grid">
        <AdminPanel title="Registros asociados" eyebrow="CURP">
          <div className="levitate-student-list">
            {session.registrations.map((registration) => (
              <article key={registration.id}>
                <strong>{registration.fullName}</strong>
                <span>{registration.academyName}</span>
                <p>
                  {getProgramDivisionLabel(registration.division)} · Playera {getOptionLabel(shirtSizes, registration.shirtSize)}
                </p>
              </article>
            ))}
            {session.registrations.length === 0 ? (
              <p className="levitate-admin-empty-state">
                Todavía no hay registros de academia asociados a este CURP. Cuando una academia te registre, aparecerá aquí.
              </p>
            ) : null}
          </div>
        </AdminPanel>

        <AdminPanel title="Coreografías" eyebrow="Competencia">
          <div className="levitate-student-list">
            {session.dances.map((dance) => (
              <article key={dance.id}>
                <strong>{dance.title}</strong>
                <span>{dance.academyName}</span>
                <p>
                  {getVenueLabel(dance.venue)} · {getOptionLabel(danceCategories, dance.category)} ·{" "}
                  {getDanceLevelLabel(dance.level)}
                </p>
              </article>
            ))}
            {session.dances.length === 0 ? <p className="levitate-admin-empty-state">Aún no hay coreografías asociadas a tu CURP.</p> : null}
          </div>
        </AdminPanel>
      </section>
    </main>
  );
}

function AdminSidebar({
  activeScreen,
  onScreenChange,
  onLogout,
}: {
  activeScreen: AdminScreenId;
  onScreenChange: (screen: AdminScreenId) => void;
  onLogout: () => void;
}) {
  const visibleMenuItems = adminMenuItems.filter((item) => item.screen !== "releve");

  return (
    <aside className="levitate-admin-sidebar" aria-label="Menú administrativo">
      <h2>Registro</h2>
      <nav>
        {visibleMenuItems.map((item) => {
          const Icon = item.icon;
          const isActive = item.screen === activeScreen;

          return (
            <button
              aria-current={isActive ? "page" : undefined}
              className={isActive ? "is-active" : ""}
              key={item.label}
              onClick={() => {
                if (item.action === "logout") {
                  onLogout();
                  return;
                }

                if (item.screen) {
                  onScreenChange(item.screen);
                }
              }}
              type="button"
            >
              <Icon aria-hidden="true" size={17} />
              {item.label}
            </button>
          );
        })}
      </nav>
    </aside>
  );
}

function RegistrationDashboardMetricCard({
  accent,
  detail,
  icon: Icon,
  label,
  meta,
  onClick,
  progress,
  value,
}: {
  accent: "pink" | "purple" | "green" | "cyan" | "amber";
  detail?: string;
  icon: LucideIcon;
  label: string;
  meta: string;
  onClick: () => void;
  progress?: number | null;
  value: string;
}) {
  return (
    <button className={`registration-dashboard-metric registration-dashboard-metric--${accent}`} onClick={onClick} type="button">
      <span className="registration-dashboard-metric__icon" aria-hidden="true">
        <Icon size={24} />
      </span>
      <span className="registration-dashboard-metric__body">
        <span>{label}</span>
        <strong>{value}</strong>
        {detail ? <small>{detail}</small> : null}
      </span>
      {progress != null ? (
        <span
          className="registration-dashboard-metric__progress"
          style={{ "--dashboard-progress": `${Math.max(0, Math.min(100, progress))}%` } as CSSProperties}
          aria-hidden="true"
        />
      ) : null}
      <em>
        {meta}
        <ArrowUpRight aria-hidden="true" size={15} />
      </em>
    </button>
  );
}

function RegistrationDashboardSectionHeader({
  actionLabel,
  children,
  onAction,
  title,
}: {
  actionLabel?: string;
  children?: ReactNode;
  onAction?: () => void;
  title: string;
}) {
  return (
    <header className="registration-dashboard-panel__header">
      <div>
        <h2>{title}</h2>
        {children}
      </div>
      {actionLabel && onAction ? (
        <button onClick={onAction} type="button">
          {actionLabel}
        </button>
      ) : null}
    </header>
  );
}

function RegistrationAdminFollowup({
  customEndDate,
  customStartDate,
  dateRange,
  dateWindow,
  isLoading,
  isParticipantsLoading,
  isProgramLoading,
  lastUpdatedAt,
  onCustomEndDateChange,
  onCustomStartDateChange,
  onDateRangeChange,
  onNavigate,
  onOpenWorkItem,
  onRefresh,
  orders,
  participants,
  programDances,
  venueFilter,
  venueMetric,
}: {
  customEndDate: string;
  customStartDate: string;
  dateRange: RegistrationDashboardDateRangeId;
  dateWindow: RegistrationDashboardDateWindow;
  isLoading: boolean;
  isParticipantsLoading: boolean;
  isProgramLoading: boolean;
  lastUpdatedAt: string;
  onCustomEndDateChange: (value: string) => void;
  onCustomStartDateChange: (value: string) => void;
  onDateRangeChange: (value: RegistrationDashboardDateRangeId) => void;
  onNavigate: (target: RegistrationDashboardTarget) => void;
  onOpenWorkItem: (target: AdminWorkQueueTarget) => void;
  onRefresh: () => void;
  orders: RegistrationInscriptionOrder[];
  participants: RegistrationAdminParticipant[];
  programDances: RegistrationDance[];
  venueFilter: string;
  venueMetric: RegistrationDashboardVenueMetric;
}) {
  const effectiveVenueFilter = getDashboardEffectiveVenueFilter(dateWindow, venueFilter);
  const scopedOrders = useMemo(() => getDashboardScopedOrders(orders, dateWindow, venueFilter), [dateWindow, orders, venueFilter]);
  const scopedParticipants = useMemo(
    () => getDashboardScopedParticipants(participants, dateWindow, venueFilter),
    [dateWindow, participants, venueFilter],
  );
  const scopedProgramDances = useMemo(
    () => getDashboardScopedDances(programDances, dateWindow, venueFilter),
    [dateWindow, programDances, venueFilter],
  );
  const previousDateWindow = useMemo(() => getPreviousDashboardDateWindow(dateWindow), [dateWindow]);
  const previousOrders = useMemo(
    () => (previousDateWindow ? getDashboardScopedOrders(orders, previousDateWindow, venueFilter) : []),
    [orders, previousDateWindow, venueFilter],
  );
  const previousParticipants = useMemo(
    () => (previousDateWindow ? getDashboardScopedParticipants(participants, previousDateWindow, venueFilter) : []),
    [participants, previousDateWindow, venueFilter],
  );
  const ticketRows = useMemo(() => getTicketDashboardRows(scopedOrders), [scopedOrders]);
  const ticketTotals = useMemo(() => getTicketDashboardTotals(ticketRows), [ticketRows]);
  const previousTicketTotals = useMemo(() => getTicketDashboardTotals(getTicketDashboardRows(previousOrders)), [previousOrders]);
  const mediaOrders = useMemo(
    () => scopedOrders.filter((order) => getAdminOrderType(order) === "shop" && getOrderMediaLineItems(order).length > 0),
    [scopedOrders],
  );
  const mediaTotals = useMemo(() => getMediaDashboardTotals(mediaOrders), [mediaOrders]);
  const previousMediaOrders = useMemo(
    () => previousOrders.filter((order) => getAdminOrderType(order) === "shop" && getOrderMediaLineItems(order).length > 0),
    [previousOrders],
  );
  const academyCount = getDashboardAcademyKeys(scopedParticipants, scopedOrders).size;
  const previousAcademyCount = getDashboardAcademyKeys(previousParticipants, previousOrders).size;
  const participantCount = getDashboardUniqueParticipantCount(scopedParticipants);
  const previousParticipantCount = getDashboardUniqueParticipantCount(previousParticipants);
  const participantPaymentCounts = getDashboardParticipantPaymentCounts(scopedParticipants, scopedOrders);
  const paidMediaPackages = mediaOrders.reduce(
    (total, order) => total + (order.status === "paid" ? getOrderMediaItemCount(order) : 0),
    0,
  );
  const previousPaidMediaPackages = previousMediaOrders.reduce(
    (total, order) => total + (order.status === "paid" ? getOrderMediaItemCount(order) : 0),
    0,
  );
  const confirmedRevenue = getDashboardPaidRevenue(scopedOrders);
  const previousConfirmedRevenue = getDashboardPaidRevenue(previousOrders);
  const pendingRevenue = getDashboardPendingVerificationRevenue(scopedOrders);
  const venueSlices = useMemo(
    () =>
      buildDashboardVenueSlices({
        metric: venueMetric,
        orders: scopedOrders,
        participants: scopedParticipants,
        programDances: scopedProgramDances,
        ticketRows,
      }),
    [scopedOrders, scopedParticipants, scopedProgramDances, ticketRows, venueMetric],
  );
  const hasAnyDashboardData = scopedOrders.length > 0 || scopedParticipants.length > 0 || scopedProgramDances.length > 0;
  const isDashboardLoading = isLoading || isParticipantsLoading || isProgramLoading;
  const ticketProgress = ticketTotals.requestedTickets > 0 ? (ticketTotals.paidTickets / ticketTotals.requestedTickets) * 100 : 0;
  const lastUpdatedLabel = lastUpdatedAt ? getDashboardActivityTimeLabel(lastUpdatedAt) : "Sin actualizar";

  const handleExportDashboard = () => {
    downloadRegistrationDashboardCsv({
      dateWindow,
      mediaTotals,
      orders: scopedOrders,
      participants: scopedParticipants,
      programDances: scopedProgramDances,
      ticketTotals,
      venueFilter: effectiveVenueFilter,
      venueMetric,
      venueSlices,
    });
  };

  return (
    <section className="registration-dashboard-overview" aria-label="Panel operativo Levitate">
      <div className="registration-dashboard-topline">
        <div>
          <span className="admin-eyebrow">OPERACIÓN</span>
          <h1>Seguimiento<span className="admin-title-dot">.</span></h1>
          <p>Pagos, música y datos pendientes.</p>
        </div>
        <div className="registration-dashboard-controls" aria-label="Controles globales del panel">
          <label>
            <CalendarRange aria-hidden="true" size={17} />
            <span>Periodo</span>
            <select
              onChange={(event) => onDateRangeChange(event.target.value as RegistrationDashboardDateRangeId)}
              value={dateRange}
            >
              {registrationDashboardDateRangeOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDown aria-hidden="true" size={15} />
          </label>
          {dateRange === "custom" ? (
            <>
              <label className="registration-dashboard-controls__date">
                <span>Inicio</span>
                <input onChange={(event) => onCustomStartDateChange(event.target.value)} type="date" value={customStartDate} />
              </label>
              <label className="registration-dashboard-controls__date">
                <span>Fin</span>
                <input onChange={(event) => onCustomEndDateChange(event.target.value)} type="date" value={customEndDate} />
              </label>
            </>
          ) : null}
          <button className="registration-dashboard-icon-button" onClick={onRefresh} type="button">
            <RefreshCw aria-hidden="true" size={17} />
            Actualizar
          </button>
          <button className="registration-dashboard-export" disabled={!hasAnyDashboardData} onClick={handleExportDashboard} type="button">
            <Download aria-hidden="true" size={17} />
            Exportar CSV
          </button>
        </div>
      </div>

      <div className="registration-dashboard-filterbar">
        <span>
          <ListFilter aria-hidden="true" size={16} />
          {dateWindow.label}
          {effectiveVenueFilter !== "all" ? ` · Viendo: ${getVenueLabel(effectiveVenueFilter)}` : ""}
        </span>
        <small>Actualizado: {lastUpdatedLabel}</small>
      </div>

      {isDashboardLoading && !hasAnyDashboardData ? (
        <div className="registration-dashboard-skeleton-grid" aria-label="Cargando panel">
          {Array.from({ length: 7 }).map((_, index) => (
            <span key={index} />
          ))}
        </div>
      ) : null}

      <AdminWorkQueue
        orders={scopedOrders}
        participants={scopedParticipants}
        dances={scopedProgramDances}
        isLoading={isDashboardLoading}
        scopeKey={JSON.stringify([dateRange, customStartDate, customEndDate, effectiveVenueFilter])}
        venueLabel={getVenueLabel}
        onOpen={onOpenWorkItem}
      />

      <details className="admin-report-disclosure">
        <summary><span><Wallet size={18} aria-hidden="true" /> Cifras del periodo</span><span>Ver resumen <ChevronDown size={16} aria-hidden="true" /></span></summary>
        <section className="registration-dashboard-metrics" aria-label="Métricas principales">
        <RegistrationDashboardMetricCard
          accent="pink"
          detail={`${academyCount} activas con registros u órdenes`}
          icon={Building2}
          label="Academias con actividad"
          meta={previousDateWindow ? getDashboardTrendLabel(academyCount, previousAcademyCount) : "Agrupadas desde registros actuales"}
          onClick={() => onNavigate({ section: "registrations" })}
          value={academyCount.toLocaleString("es-MX")}
        />
        <RegistrationDashboardMetricCard
          accent="purple"
          detail={`${participantPaymentCounts.incomplete} con información incompleta`}
          icon={Users}
          label="Participantes"
          meta={previousDateWindow ? getDashboardTrendLabel(participantCount, previousParticipantCount) : `${participantPaymentCounts.withoutConfirmedOrder} sin inscripción confirmada`}
          onClick={() => onNavigate({ section: "registrations" })}
          value={participantCount.toLocaleString("es-MX")}
        />
        <RegistrationDashboardMetricCard
          accent="pink"
          detail={`${ticketTotals.paidTickets.toLocaleString("es-MX")} de ${ticketTotals.requestedTickets.toLocaleString("es-MX")} pedidos`}
          icon={Ticket}
          label="Boletos vendidos"
          meta={previousDateWindow ? getDashboardTrendLabel(ticketTotals.paidTickets, previousTicketTotals.paidTickets) : `${ticketTotals.pendingTickets} pendientes`}
          onClick={() => onNavigate({ section: "tickets", ticketStatusFilter: "paid" })}
          progress={ticketProgress}
          value={ticketTotals.paidTickets.toLocaleString("es-MX")}
        />
        <RegistrationDashboardMetricCard
          accent="purple"
          detail={`${mediaTotals.pending} compras pendientes de pago`}
          icon={Camera}
          label="Paquetes Foto/Video"
          meta={previousDateWindow ? getDashboardTrendLabel(paidMediaPackages, previousPaidMediaPackages) : `${mediaTotals.requestedItems} paquetes pedidos`}
          onClick={() => onNavigate({ section: "media", mediaStatusFilter: "paid" })}
          value={paidMediaPackages.toLocaleString("es-MX")}
        />
        <RegistrationDashboardMetricCard
          accent="green"
          detail={`Pendiente verificación: ${formatAdminCurrency(pendingRevenue)}`}
          icon={Wallet}
          label="Ingresos confirmados"
          meta={previousDateWindow ? getDashboardPercentTrendLabel(confirmedRevenue, previousConfirmedRevenue) : "Solo pagos aprobados"}
          onClick={() => onNavigate({ section: "payments", statusFilter: "paid" })}
          value={formatAdminCurrency(confirmedRevenue)}
        />
      </section>
      </details>

    </section>
  );
}

function RegistrationAcademySummaryCard({
  icon: Icon,
  label,
  meta,
  onClick,
  tone,
  value,
}: {
  icon: LucideIcon;
  label: string;
  meta: string;
  onClick: () => void;
  tone: "pink" | "purple" | "green" | "amber" | "red";
  value: string;
}) {
  return (
    <button className={`registration-academies-summary-card registration-academies-summary-card--${tone}`} onClick={onClick} type="button">
      <span aria-hidden="true">
        <Icon size={22} />
      </span>
      <strong>{value}</strong>
      <small>{label}</small>
      <em>{meta}</em>
    </button>
  );
}

function RegistrationAcademyLogo({ initials, name }: { initials: string; name: string }) {
  return (
    <span className="registration-academies-logo" aria-label={`Logo de ${name}`}>
      {initials}
    </span>
  );
}

function RegistrationAcademyAlerts({ alerts, limit = 2 }: { alerts: string[]; limit?: number }) {
  if (alerts.length === 0) {
    return <span className="registration-academies-alerts registration-academies-alerts--clear">Sin alertas</span>;
  }

  const visibleAlerts = alerts.slice(0, limit);
  const hiddenCount = alerts.length - visibleAlerts.length;

  return (
    <span className="registration-academies-alerts">
      {visibleAlerts.map((alert) => (
        <em key={alert}>{alert}</em>
      ))}
      {hiddenCount > 0 ? <em>+{hiddenCount}</em> : null}
    </span>
  );
}

function RegistrationAcademiesDirectoryPanel({
  deletingEntityKey = "",
  filteredSummaries,
  isLoading,
  onDeleteAcademy,
  onMetricNavigate,
  onNewAcademy,
  onOpenAcademy,
  onQueryChange,
  onSortChange,
  onStatusFilterChange,
  query,
  sort,
  statusFilter,
  summaries,
}: {
  deletingEntityKey?: string;
  filteredSummaries: RegistrationAcademyDirectorySummary[];
  isLoading: boolean;
  onDeleteAcademy?: (academyId: string, academyName: string) => void;
  onMetricNavigate: (target: RegistrationDashboardTarget) => void;
  onNewAcademy: () => void;
  onOpenAcademy: (academyId: string, tab?: RegistrationAcademyProfileTab) => void;
  onQueryChange: (value: string) => void;
  onSortChange: (value: RegistrationAcademyDirectorySort) => void;
  onStatusFilterChange: (value: string) => void;
  query: string;
  sort: RegistrationAcademyDirectorySort;
  statusFilter: string;
  summaries: RegistrationAcademyDirectorySummary[];
}) {
  const pagination = useAdminPagination(filteredSummaries, JSON.stringify([query, sort, statusFilter]));
  const activeCount = summaries.filter((summary) => summary.status === "active").length;
  const withRegistrationsCount = summaries.filter((summary) => summary.registrationOrderCount > 0).length;
  const incompleteCount = summaries.filter((summary) => summary.status === "incomplete").length;
  const inactiveCount = summaries.filter((summary) => summary.status === "inactive" || summary.status === "archived").length;
  const newAcademiesThisWeek = summaries.filter((summary) => {
    const createdAt = Date.parse(summary.academy.createdAt);

    return Number.isFinite(createdAt) && Date.now() - createdAt <= 7 * 24 * 60 * 60 * 1000;
  }).length;

  return (
    <section className="registration-academies-panel" aria-label="Directorio de academias">
      <section className="registration-academies-summary" aria-label="Resumen de academias">
        <RegistrationAcademySummaryCard
          icon={Building2}
          label="Total academias"
          meta={`+${newAcademiesThisWeek} esta semana`}
          onClick={() => onStatusFilterChange("all")}
          tone="pink"
          value={summaries.length.toLocaleString("es-MX")}
        />
        <RegistrationAcademySummaryCard
          icon={UserPlus}
          label="Academias activas"
          meta={`${summaries.length > 0 ? Math.round((activeCount / summaries.length) * 100) : 0}% del total`}
          onClick={() => onStatusFilterChange("active")}
          tone="purple"
          value={activeCount.toLocaleString("es-MX")}
        />
        <RegistrationAcademySummaryCard
          icon={CheckCircle2}
          label="Con inscripciones"
          meta={`${summaries.length > 0 ? Math.round((withRegistrationsCount / summaries.length) * 100) : 0}% del total`}
          onClick={() => onStatusFilterChange("with_registrations")}
          tone="green"
          value={withRegistrationsCount.toLocaleString("es-MX")}
        />
        <RegistrationAcademySummaryCard
          icon={Clock}
          label="Pendientes de completar"
          meta={`${summaries.length > 0 ? Math.round((incompleteCount / summaries.length) * 100) : 0}% del total`}
          onClick={() => onStatusFilterChange("incomplete")}
          tone="amber"
          value={incompleteCount.toLocaleString("es-MX")}
        />
        <RegistrationAcademySummaryCard
          icon={XCircle}
          label="Inactivas"
          meta={`${summaries.length > 0 ? Math.round((inactiveCount / summaries.length) * 100) : 0}% del total`}
          onClick={() => onStatusFilterChange("inactive")}
          tone="red"
          value={inactiveCount.toLocaleString("es-MX")}
        />
      </section>

      <section className="registration-academies-toolbar" aria-label="Filtros de academias">
        <label className="registration-academies-search">
          <Search aria-hidden="true" size={17} />
          <input
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Buscar academia, contacto o ciudad..."
            type="search"
            value={query}
          />
        </label>
        <label>
          <span>Estado</span>
          <select onChange={(event) => onStatusFilterChange(event.target.value)} value={statusFilter}>
            {registrationAcademyStatusOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown aria-hidden="true" size={16} />
        </label>
        <label>
          <span>Ordenar por</span>
          <select onChange={(event) => onSortChange(event.target.value as RegistrationAcademyDirectorySort)} value={sort}>
            {registrationAcademySortOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown aria-hidden="true" size={16} />
        </label>
        <button onClick={() => onStatusFilterChange("needs_attention")} type="button">
          <ListFilter aria-hidden="true" size={17} />
          Alertas
        </button>
        <button className="registration-academies-new-mobile" onClick={onNewAcademy} type="button">
          <Plus aria-hidden="true" size={17} />
          Nueva academia
        </button>
      </section>

      <section className="registration-academies-directory" aria-label="Academias registradas">
        <div className="registration-academies-directory__head" role="row">
          <span role="columnheader">Academia</span>
          <span role="columnheader">Ubicación</span>
          <span role="columnheader">Inscripciones</span>
          <span role="columnheader">Participantes</span>
          <span role="columnheader">Coreógrafos</span>
          <span role="columnheader">Última actividad</span>
          <span role="columnheader">Alertas</span>
          <span role="columnheader">Acciones</span>
        </div>

        {pagination.visibleItems.map((summary) => (
          <article
            className="registration-academies-directory__row"
            key={summary.academy.id}
            onClick={() => onOpenAcademy(summary.academy.id)}
            onKeyDown={(event) => {
              if (event.target !== event.currentTarget) return;
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onOpenAcademy(summary.academy.id);
              }
            }}
            role="button"
            tabIndex={0}
          >
            <div className="registration-academies-directory__academy">
              <RegistrationAcademyLogo initials={summary.initials} name={summary.academy.name} />
              <span>
                <strong>{summary.academy.name}</strong>
                <small>{summary.academy.contactName || "Sin contacto principal"}</small>
                <small>{[summary.academy.email, summary.academy.phone].filter(Boolean).join(" · ") || "Sin correo o teléfono"}</small>
              </span>
            </div>
            <div>
              <strong>{summary.locationLabel}</strong>
              <small>{summary.locationDetail}</small>
            </div>
            <button
              className="registration-academies-directory__metric"
              onClick={(event) => {
                event.stopPropagation();
                onMetricNavigate({ purchaseTypeFilter: "registration", query: summary.academy.name, section: "payments" });
              }}
              type="button"
            >
              <strong>{summary.registrationOrderCount.toLocaleString("es-MX")}</strong>
              <small>{summary.confirmedRegistrationCount} confirmadas</small>
              <small>{summary.pendingRegistrationCount} pendientes</small>
            </button>
            <button
              className="registration-academies-directory__metric"
              onClick={(event) => {
                event.stopPropagation();
                onMetricNavigate({ query: summary.academy.name, section: "registrations" });
              }}
              type="button"
            >
              <strong>{summary.academy.participantCount.toLocaleString("es-MX")}</strong>
              <small>Ver detalle</small>
            </button>
            <button
              className="registration-academies-directory__metric"
              onClick={(event) => {
                event.stopPropagation();
                onOpenAcademy(summary.academy.id, "choreographers");
              }}
              type="button"
            >
              <strong>{summary.academy.choreographerCount.toLocaleString("es-MX")}</strong>
              <small>Ver detalle</small>
            </button>
            <div>
              <strong>{getDashboardActivityTimeLabel(summary.latestActivity.date)}</strong>
              <small>{summary.latestActivity.title}</small>
            </div>
            <RegistrationAcademyAlerts alerts={summary.alerts} />
            <div className="registration-academies-directory__actions">
              <button
                className="registration-academies-directory__action"
                onClick={(event) => {
                  event.stopPropagation();
                  onOpenAcademy(summary.academy.id);
                }}
                type="button"
                aria-label={`Abrir ${summary.academy.name}`}
              >
                <Eye aria-hidden="true" size={17} />
              </button>
              {onDeleteAcademy ? (
                <DeleteIconButton
                  disabled={deletingEntityKey === `academy:${summary.academy.id}`}
                  label={`Eliminar ${summary.academy.name}`}
                  onClick={() => onDeleteAcademy(summary.academy.id, summary.academy.name)}
                />
              ) : null}
            </div>
          </article>
        ))}

        {filteredSummaries.length === 0 ? (
          <p className="registration-academies-empty">
            {isLoading ? "Cargando academias..." : "No hay academias que coincidan con esos filtros."}
          </p>
        ) : null}

        <AdminPagination {...pagination} itemLabel="academias" label="directorio de academias" />
      </section>
    </section>
  );
}

function RegistrationAcademyProfileList({
  emptyMessage,
  items,
}: {
  emptyMessage: string;
  items: Array<{
    detail?: string;
    meta?: string;
    title: string;
  }>;
}) {
  if (items.length === 0) {
    return <p className="registration-academy-profile__empty">{emptyMessage}</p>;
  }

  return (
    <div className="registration-academy-profile__list">
      {items.map((item) => (
        <article key={`${item.title}-${item.meta ?? item.detail ?? ""}`}>
          <strong>{item.title}</strong>
          {item.detail ? <span>{item.detail}</span> : null}
          {item.meta ? <small>{item.meta}</small> : null}
        </article>
      ))}
    </div>
  );
}

function getRegistrationAcademyProfileActivity(summary: RegistrationAcademyDirectorySummary) {
  const activities: Array<{ date: string; detail: string; title: string }> = [];

  for (const participant of summary.participants) {
    activities.push({
      date: participant.createdAt,
      detail: participant.fullName,
      title: "Participante agregado",
    });
  }

  for (const dance of summary.choreographies) {
    activities.push({
      date: dance.createdAt,
      detail: dance.title,
      title: "Coreografía registrada",
    });

    if (dance.musicUpload) {
      activities.push({
        date: dance.musicUpload.uploadedAt,
        detail: dance.title,
        title: "Música cargada",
      });
    }
  }

  for (const order of summary.orders) {
    activities.push({
      date: order.reviewedAt || order.proof?.uploadedAt || order.updatedAt || order.createdAt,
      detail: `${getRegistrationInscriptionPaymentReference(order)} · ${getAdminPaymentStatusLabel(order.status)}`,
      title: getAdminOrderTypeLabel(order),
    });
  }

  return activities
    .filter((activity) => Number.isFinite(Date.parse(activity.date)))
    .sort((left, right) => Date.parse(right.date) - Date.parse(left.date));
}

function RegistrationAcademyQuickPanel({
  onClose,
  onNavigate,
  onTabChange,
  summary,
  tab,
  reportUnavailableReason,
}: {
  reportUnavailableReason: string;
  onClose: () => void;
  onNavigate: (target: RegistrationDashboardTarget) => void;
  onTabChange: (value: RegistrationAcademyProfileTab) => void;
  summary: RegistrationAcademyDirectorySummary;
  tab: RegistrationAcademyProfileTab;
}) {
  const ticketOrders = summary.orders.filter((order) => getOrderRequestedTicketCount(order) > 0);
  const mediaOrders = summary.orders.filter((order) => getOrderMediaItemCount(order) > 0);
  const choreographerNames = Array.from(
    new Set(summary.choreographies.flatMap((dance) => dance.choreographers.map((choreographer) => choreographer.fullName)).filter(Boolean)),
  ).sort((left, right) => left.localeCompare(right, "es"));
  const activities = getRegistrationAcademyProfileActivity(summary);
  const pendingReport = buildAcademyPendingReport(getAcademyPendingSources(summary));

  return (
    <aside className="registration-academy-profile" aria-label={`Perfil de ${summary.academy.name}`}>
      <header className="registration-academy-profile__header">
        <RegistrationAcademyLogo initials={summary.initials} name={summary.academy.name} />
        <div>
          <span>Academia</span>
          <h2>{summary.academy.name}</h2>
          <p>{summary.academy.contactName || "Sin contacto principal"}</p>
        </div>
        <button onClick={onClose} type="button" aria-label="Cerrar perfil">
          <X aria-hidden="true" size={18} />
        </button>
      </header>

      <div className="registration-academy-profile__meta">
        <span>{summary.locationLabel}</span>
        <span>{summary.locationDetail}</span>
      </div>

      <nav className="registration-academy-profile__tabs" aria-label="Secciones del perfil de academia">
        {registrationAcademyProfileTabs.map((profileTab) => (
          <button
            className={tab === profileTab.value ? "is-active" : ""}
            key={profileTab.value}
            onClick={() => onTabChange(profileTab.value)}
            type="button"
          >
            {profileTab.label}
          </button>
        ))}
      </nav>

      <div className="registration-academy-profile__body">
        {tab === "overview" ? (
          <>
            <section className="registration-academy-profile__stats" aria-label="Resumen rápido">
              <button onClick={() => onNavigate({ purchaseTypeFilter: "registration", query: summary.academy.name, section: "payments" })} type="button">
                <span>Inscripciones</span>
                <strong>{summary.registrationOrderCount}</strong>
                <small>{summary.confirmedRegistrationCount} confirmadas · {summary.pendingRegistrationCount} pendientes</small>
              </button>
              <button onClick={() => onNavigate({ query: summary.academy.name, section: "registrations" })} type="button">
                <span>Participantes</span>
                <strong>{summary.academy.participantCount}</strong>
                <small>{summary.participants.length} en datos cargados</small>
              </button>
              <button onClick={() => onTabChange("choreographies")} type="button">
                <span>Coreografías</span>
                <strong>{summary.academy.danceCount}</strong>
                <small>{summary.choreographies.length} en programa</small>
              </button>
              <button onClick={() => onTabChange("pending")} type="button">
                <span>Pendientes</span>
                <strong>{pendingReport.items.length}</strong>
                <small>Ver detalle por categoría</small>
              </button>
            </section>
            <section className="registration-academy-profile__block">
              <h3>Última acción</h3>
              <p>
                <strong>{summary.latestActivity.title}</strong>
                <span>{summary.latestActivity.description} · {getDashboardActivityTimeLabel(summary.latestActivity.date)}</span>
              </p>
            </section>
            <section className="registration-academy-profile__block">
              <h3>Alertas</h3>
              <RegistrationAcademyAlerts alerts={summary.alerts} limit={6} />
            </section>
            <button className="academy-pending__download" onClick={() => onTabChange("pending")} type="button">
              <FileText aria-hidden="true" size={17} /> Ver pendientes, PDF y WhatsApp
            </button>
          </>
        ) : null}

        {tab === "pending" ? <AcademyPendingPanel key={summary.academy.id} source={getAcademyPendingSources(summary)} unavailableReason={reportUnavailableReason} /> : null}

        {tab === "participants" ? (
          <RegistrationAcademyProfileList
            emptyMessage="No hay participantes asociados en los datos cargados."
            items={summary.participants.map((participant) => ({
              detail: `${participant.curp} · ${getProgramDivisionLabel(participant.division)} · ${getParticipantPaymentStatusLabel(getParticipantPaymentStatus(participant, summary.orders))}`,
              meta: `Edad ${participant.age ?? "sin dato"} · Playera ${getOptionLabel(shirtSizes, participant.shirtSize)}`,
              title: participant.fullName,
            }))}
          />
        ) : null}

        {tab === "choreographers" ? (
          <RegistrationAcademyProfileList
            emptyMessage="No hay coreógrafos asociados a coreografías del programa cargado."
            items={choreographerNames.map((name) => ({
              detail: `${summary.choreographies.filter((dance) => dance.choreographers.some((choreographer) => choreographer.fullName === name)).length} coreografía(s)`,
              title: name,
            }))}
          />
        ) : null}

        {tab === "choreographies" ? (
          <RegistrationAcademyProfileList
            emptyMessage="No hay coreografías para esta academia en el programa cargado."
            items={summary.choreographies.map((dance) => {
              const isReleve = isReleveDance(dance);

              return {
                detail: isReleve
                  ? `${getVenueLabel(dance.venue)} · Relevé · ${getOptionLabel(danceGenres, dance.genre)} · ${getDanceSubgenreLabel(dance)}`
                  : `${getVenueLabel(dance.venue)} · ${getOptionLabel(danceCategories, dance.category)} · ${getDanceLevelLabel(dance.level)}`,
                meta: isReleve
                  ? `${dance.choreographers.length} coreógrafo(s) · ${dance.musicUpload ? "Música cargada" : "Música pendiente"}`
                  : `${dance.participants.length} participante(s) · ${dance.musicUpload ? "Música cargada" : "Música pendiente"}`,
                title: dance.title,
              };
            })}
          />
        ) : null}

        {tab === "payments" ? (
          <RegistrationAcademyProfileList
            emptyMessage="No hay pagos u órdenes para esta academia."
            items={summary.orders.map((order) => ({
              detail: `${getAdminOrderTypeLabel(order)} · ${formatAdminCurrency(order.amount, getRegistrationOrderCurrency(order))}`,
              meta: `${getAdminPaymentStatusLabel(order.status)} · ${getAdminDateLabel(order.updatedAt || order.createdAt)}`,
              title: getRegistrationInscriptionPaymentReference(order),
            }))}
          />
        ) : null}

        {tab === "tickets" ? (
          <RegistrationAcademyProfileList
            emptyMessage="No hay órdenes de boletos para esta academia."
            items={ticketOrders.map((order) => ({
              detail: `${getOrderRequestedTicketCount(order)} boleto(s) · ${getAdminPaymentStatusLabel(order.status)}`,
              meta: getRegistrationOrderBuyerLabel(order),
              title: getRegistrationInscriptionPaymentReference(order),
            }))}
          />
        ) : null}

        {tab === "media" ? (
          <RegistrationAcademyProfileList
            emptyMessage="No hay paquetes Foto/Video para esta academia."
            items={mediaOrders.map((order) => ({
              detail: `${getOrderMediaItemCount(order)} paquete(s) · ${getAdminPaymentStatusLabel(order.status)}`,
              meta: getOrderMediaConcept(order),
              title: getRegistrationInscriptionPaymentReference(order),
            }))}
          />
        ) : null}

        {tab === "activity" ? (
          <RegistrationAcademyProfileList
            emptyMessage="No hay actividad reciente para esta academia."
            items={activities.slice(0, 12).map((activity) => ({
              detail: activity.detail,
              meta: getDashboardActivityTimeLabel(activity.date),
              title: activity.title,
            }))}
          />
        ) : null}
      </div>
    </aside>
  );
}

function RegistrationAdminChoreographersPanel({
  academyFilter,
  academyOptions,
  activityFilter,
  choreographers,
  deletingEntityKey = "",
  filteredChoreographers,
  isLoading,
  onAcademyFilterChange,
  onActivityFilterChange,
  onDeleteChoreographer,
  onExportChoreographer,
  onOpenAcademy,
  onOpenChoreographer,
  onQueryChange,
  onShirtFilterChange,
  onSortChange,
  query,
  selectedChoreographerId,
  shirtFilter,
  sort,
}: {
  academyFilter: string;
  academyOptions: FieldOption[];
  activityFilter: string;
  choreographers: RegistrationAdminChoreographer[];
  deletingEntityKey?: string;
  filteredChoreographers: RegistrationAdminChoreographer[];
  isLoading: boolean;
  onAcademyFilterChange: (value: string) => void;
  onActivityFilterChange: (value: string) => void;
  onDeleteChoreographer?: (choreographer: RegistrationAdminChoreographer) => void;
  onExportChoreographer: (choreographer: RegistrationAdminChoreographer) => void;
  onOpenAcademy: (academyId: string) => void;
  onOpenChoreographer: (choreographerId: string) => void;
  onQueryChange: (value: string) => void;
  onShirtFilterChange: (value: string) => void;
  onSortChange: (value: RegistrationChoreographerDirectorySort) => void;
  query: string;
  selectedChoreographerId: string;
  shirtFilter: string;
  sort: RegistrationChoreographerDirectorySort;
}) {
  const academyCount = new Set(choreographers.map((choreographer) => choreographer.academyId || choreographer.academyName)).size;
  const withDancesCount = choreographers.filter((choreographer) => choreographer.danceCount > 0).length;
  const withoutDancesCount = choreographers.filter((choreographer) => choreographer.danceCount === 0).length;
  const withoutContactCount = choreographers.filter((choreographer) => !choreographer.email && !choreographer.phone).length;
  const releveTeacherCount = choreographers.filter((choreographer) => choreographer.isReleveTeacher).length;

  const pagination = useAdminPagination(filteredChoreographers, JSON.stringify([query, academyFilter, activityFilter, shirtFilter, sort]));

  return (
    <section className="registration-choreographers-panel" aria-label="Directorio de coreógrafos">
      <section className="registration-academies-summary registration-choreographers-summary" aria-label="Resumen de coreógrafos">
        <RegistrationAcademySummaryCard
          icon={UserRoundPlus}
          label="Total coreógrafos"
          meta={`${academyCount.toLocaleString("es-MX")} academia(s)`}
          onClick={() => onActivityFilterChange("all")}
          tone="purple"
          value={choreographers.length.toLocaleString("es-MX")}
        />
        <RegistrationAcademySummaryCard
          icon={BadgeCheck}
          label="Con coreografías"
          meta="Ligados al programa"
          onClick={() => onActivityFilterChange("with_dances")}
          tone="green"
          value={withDancesCount.toLocaleString("es-MX")}
        />
        <RegistrationAcademySummaryCard
          icon={CircleAlert}
          label="Sin coreografías"
          meta="Requieren seguimiento"
          onClick={() => onActivityFilterChange("without_dances")}
          tone="amber"
          value={withoutDancesCount.toLocaleString("es-MX")}
        />
        <RegistrationAcademySummaryCard
          icon={Mail}
          label="Sin contacto"
          meta="Sin correo ni teléfono"
          onClick={() => onActivityFilterChange("without_contact")}
          tone="red"
          value={withoutContactCount.toLocaleString("es-MX")}
        />
        <RegistrationAcademySummaryCard
          icon={BadgeCheck}
          label="Maestros Relevé"
          meta="Marcados en coreógrafos"
          onClick={() => onActivityFilterChange("releve")}
          tone="pink"
          value={releveTeacherCount.toLocaleString("es-MX")}
        />
      </section>

      <section className="registration-admin-filters registration-admin-filters--choreographers" aria-label="Filtros de coreógrafos">
        <label className="registration-admin-search">
          <Search aria-hidden="true" size={17} />
          <input
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Buscar por nombre, academia o contacto..."
            type="search"
            value={query}
          />
        </label>
        <label>
          <span>Academia</span>
          <select onChange={(event) => onAcademyFilterChange(event.target.value)} value={academyFilter}>
            <option value="all">Todas</option>
            {academyOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown aria-hidden="true" size={16} />
        </label>
        <label>
          <span>Talla</span>
          <select onChange={(event) => onShirtFilterChange(event.target.value)} value={shirtFilter}>
            <option value="all">Todas</option>
            {shirtSizes.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown aria-hidden="true" size={16} />
        </label>
        <label>
          <span>Actividad</span>
          <select onChange={(event) => onActivityFilterChange(event.target.value)} value={activityFilter}>
            <option value="all">Todos</option>
            <option value="with_dances">Con coreografías</option>
            <option value="without_dances">Sin coreografías</option>
            <option value="releve">Maestros Relevé</option>
            <option value="without_contact">Sin contacto</option>
          </select>
          <ChevronDown aria-hidden="true" size={16} />
        </label>
        <label>
          <span>Ordenar por</span>
          <select onChange={(event) => onSortChange(event.target.value as RegistrationChoreographerDirectorySort)} value={sort}>
            <option value="recent">Actividad reciente</option>
            <option value="name">Nombre</option>
            <option value="academy">Academia</option>
            <option value="dances">Más coreografías</option>
          </select>
          <ChevronDown aria-hidden="true" size={16} />
        </label>
      </section>

      <section className="registration-admin-grid">
        <div className="registration-admin-table-card">
          <div className="registration-admin-table registration-admin-choreographers-table" role="table" aria-label="Coreógrafos registrados">
            <div className="registration-admin-table__head" role="row">
              <span role="columnheader">Coreógrafo</span>
              <span role="columnheader">Academia</span>
              <span role="columnheader">Contacto</span>
              <span role="columnheader">Talla</span>
              <span role="columnheader">Maestro Relevé</span>
              <span role="columnheader">Coreografías</span>
              <span role="columnheader">Última actividad</span>
              <span role="columnheader">Acciones</span>
            </div>

            {pagination.visibleItems.map((choreographer) => {
              const latestActivityDate = choreographer.latestDanceAt ?? choreographer.createdAt;
              const openRow = () => onOpenChoreographer(choreographer.id);
              const handleRowKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  openRow();
                }
              };

              return (
                <div
                  className={`registration-admin-table__row registration-choreographers-table__row${selectedChoreographerId === choreographer.id ? " is-selected" : ""}`}
                  key={choreographer.id}
                  onClick={openRow}
                  onKeyDown={handleRowKeyDown}
                  role="row"
                  tabIndex={0}
                >
                  <span role="cell">
                    {choreographer.fullName}
                    <small>Registrado el {getAdminDateLabel(choreographer.createdAt)}</small>
                  </span>
                  <span role="cell">
                    {choreographer.academyName}
                    <button
                      className="registration-choreographers-link"
                      onClick={(event) => {
                        event.stopPropagation();
                        onOpenAcademy(choreographer.academyId);
                      }}
                      type="button"
                    >
                      Ver academia
                    </button>
                  </span>
                  <span role="cell">
                    {choreographer.email || choreographer.phone || "Sin contacto"}
                    <small>{choreographer.email && choreographer.phone ? choreographer.phone : choreographer.email ? "Sin teléfono" : "Sin correo"}</small>
                  </span>
                  <span role="cell">{getOptionLabel(shirtSizes, choreographer.shirtSize)}</span>
                  <span role="cell">{choreographer.isReleveTeacher ? "Sí" : "No"}</span>
                  <span role="cell">
                    <strong className="registration-choreographers-number">{choreographer.danceCount}</strong>
                    <small>{choreographer.danceCount === 1 ? "coreografía" : "coreografías"}</small>
                  </span>
                  <span role="cell">
                    {getDashboardActivityTimeLabel(latestActivityDate)}
                    <small>{choreographer.latestDanceTitle ?? "Registro creado"}</small>
                  </span>
                  <span role="cell">
                    <details className="registration-participants-actions" onClick={(event) => event.stopPropagation()}>
                      <summary aria-label={`Acciones de ${choreographer.fullName}`}>
                        <MoreVertical aria-hidden="true" size={17} />
                      </summary>
                      <div>
                        <button onClick={() => onOpenChoreographer(choreographer.id)} type="button">
                          Ver perfil
                        </button>
                        <button onClick={() => onOpenAcademy(choreographer.academyId)} type="button">
                          Ver academia
                        </button>
                        <button onClick={() => onExportChoreographer(choreographer)} type="button">
                          Exportar resumen
                        </button>
                        {onDeleteChoreographer ? (
                          <button
                            disabled={deletingEntityKey === `choreographer:${choreographer.id}`}
                            onClick={() => onDeleteChoreographer(choreographer)}
                            type="button"
                          >
                            Eliminar
                          </button>
                        ) : null}
                      </div>
                    </details>
                  </span>
                </div>
              );
            })}

            {filteredChoreographers.length === 0 ? (
              <p className="registration-admin-empty">
                {isLoading ? "Cargando coreógrafos..." : "No hay coreógrafos registrados con esos filtros."}
              </p>
            ) : null}
          </div>
          <AdminPagination {...pagination} itemLabel="coreógrafos" label="coreógrafos" />
        </div>
      </section>
    </section>
  );
}

function RegistrationChoreographerQuickPanel({
  choreographer,
  onClose,
  onExport,
  onOpenAcademy,
}: {
  choreographer: RegistrationAdminChoreographer;
  onClose: () => void;
  onExport: (choreographer: RegistrationAdminChoreographer) => void;
  onOpenAcademy: (academyId: string) => void;
}) {
  const latestActivityDate = choreographer.latestDanceAt ?? choreographer.createdAt;

  return (
    <aside className="registration-participant-profile registration-choreographer-profile" aria-label={`Perfil de ${choreographer.fullName}`}>
      <header className="registration-participant-profile__header">
        <div>
          <span>Coreógrafo</span>
          <h2>{choreographer.fullName}</h2>
          <p>{choreographer.academyName}</p>
        </div>
        <button onClick={onClose} type="button" aria-label="Cerrar perfil">
          <X aria-hidden="true" size={19} />
        </button>
      </header>

      <div className="registration-participant-profile__meta">
        <span>{getOptionLabel(shirtSizes, choreographer.shirtSize)}</span>
        <span>{choreographer.isReleveTeacher ? "Maestro Relevé" : "Coreógrafo"}</span>
        <span>{choreographer.danceCount} coreografía(s)</span>
      </div>

      <section className="registration-participant-profile__stats" aria-label="Resumen de coreógrafo">
        <button onClick={() => onOpenAcademy(choreographer.academyId)} type="button">
          <span>Academia</span>
          <strong>{choreographer.academyName}</strong>
          <small>Abrir perfil de academia</small>
        </button>
        <button disabled type="button">
          <span>Coreografías</span>
          <strong>{choreographer.danceCount}</strong>
          <small>{choreographer.latestDanceTitle ?? "Sin coreografías registradas"}</small>
        </button>
      </section>

      <section className="registration-participant-profile__block">
        <h3>Contacto</h3>
        <dl>
          <div>
            <dt>Correo</dt>
            <dd>{choreographer.email || "Sin correo"}</dd>
          </div>
          <div>
            <dt>Teléfono</dt>
            <dd>{choreographer.phone || "Sin teléfono"}</dd>
          </div>
          <div>
            <dt>Talla</dt>
            <dd>{getOptionLabel(shirtSizes, choreographer.shirtSize)}</dd>
          </div>
          <div>
            <dt>Maestro Relevé</dt>
            <dd>{choreographer.isReleveTeacher ? "Sí" : "No"}</dd>
          </div>
        </dl>
      </section>

      <section className="registration-participant-profile__block">
        <h3>Actividad</h3>
        <div className="registration-participant-profile__list">
          <article>
            <strong>{choreographer.latestDanceTitle ?? "Registro creado"}</strong>
            <span>{choreographer.latestDanceTitle ? "Última coreografía relacionada" : "Ficha de coreógrafo"}</span>
            <small>{getDashboardActivityTimeLabel(latestActivityDate)}</small>
          </article>
        </div>
      </section>

      <button className="registration-participant-profile__primary" onClick={() => onExport(choreographer)} type="button">
        <Download aria-hidden="true" size={16} />
        Exportar resumen
      </button>
    </aside>
  );
}

function RegistrationAdminChoreographiesPanel({
  dances,
  deletingEntityKey = "",
  focusedDanceId = "",
  isLoading,
  onClearFocusedDance,
  onDanceDeleted,
}: {
  dances: RegistrationAdminDance[];
  deletingEntityKey?: string;
  focusedDanceId?: string;
  isLoading: boolean;
  onClearFocusedDance?: () => void;
  onDanceDeleted?: (dance: RegistrationDance) => void | Promise<void>;
}) {
  const [query, setQuery] = useState("");
  const [academyFilter, setAcademyFilter] = useState("all");
  const [genreFilter, setGenreFilter] = useState("all");
  const academyOptions = useMemo(() => {
    const academyMap = new Map<string, string>();

    for (const dance of dances) {
      academyMap.set(dance.academyId, dance.academyName);
    }

    const academyEntries = Array.from(academyMap.entries());
    const academyNameCounts = academyEntries.reduce<Map<string, number>>((counts, [, academyName]) => {
      const normalizedName = normalizeDirectoryText(academyName);

      counts.set(normalizedName, (counts.get(normalizedName) ?? 0) + 1);
      return counts;
    }, new Map());

    return academyEntries
      .map(([academyId, academyName]) => ({
        label:
          (academyNameCounts.get(normalizeDirectoryText(academyName)) ?? 0) > 1
            ? `${academyName} · ${academyId.slice(0, 8)}`
            : academyName,
        value: academyId,
      }))
      .sort((left, right) => left.label.localeCompare(right.label, "es"));
  }, [dances]);
  const filteredDances = useMemo(() => {
    const normalizedQuery = normalizeDirectoryText(query);

    return dances
      .filter((dance) => {
        if (focusedDanceId) return dance.id === focusedDanceId;
        const categoryLabel = getOptionLabel(danceCategoriesByGenre[dance.genre] ?? danceCategories, dance.category);
        const divisionLabel = getProgramDivisionLabel(getDanceProgramDivision(dance));
        const matchesAcademy = academyFilter === "all" || dance.academyId === academyFilter;
        const matchesGenre = genreFilter === "all" || dance.genre === genreFilter;
        const matchesQuery =
          !normalizedQuery ||
          [
            dance.title,
            dance.academyName ?? "",
            getDanceDisciplineLabel(dance),
            categoryLabel,
            getDanceLevelLabel(dance.level),
            divisionLabel,
            getVenueLabel(dance.venue),
            ...dance.choreographers.map((choreographer) => choreographer.fullName),
            ...dance.participants.map((participant) => participant.fullName),
            dance.musicUpload?.fileName ?? "",
          ]
            .map(normalizeDirectoryText)
            .join(" ")
            .includes(normalizedQuery);

        return matchesAcademy && matchesGenre && matchesQuery;
      })
      .sort(
        (left, right) =>
          Date.parse(right.createdAt) - Date.parse(left.createdAt) ||
          (left.academyName ?? "").localeCompare(right.academyName ?? "", "es") ||
          left.title.localeCompare(right.title, "es"),
      );
  }, [academyFilter, dances, focusedDanceId, genreFilter, query]);

  const pagination = useAdminPagination(filteredDances, JSON.stringify([query, academyFilter, genreFilter, focusedDanceId]));

  return (
    <section className="registration-choreographies-panel" aria-label="Coreografías registradas">
      {focusedDanceId ? (
        <div className="admin-work-queue-focus" role="status">
          <span>Mostrando la coreografía seleccionada en Pendientes por resolver.</span>
          <button onClick={onClearFocusedDance} type="button">Ver todas las coreografías</button>
        </div>
      ) : null}
      {!focusedDanceId ? <section className="registration-admin-filters admin-event-filters registration-admin-filters--choreographies" aria-label="Filtros de coreografías">
        <label className="registration-admin-search">
          <Search aria-hidden="true" size={17} />
          <input
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar por coreografía, academia o persona..."
            type="search"
            value={query}
          />
        </label>
        <label>
          <span>Academia</span>
          <select onChange={(event) => setAcademyFilter(event.target.value)} value={academyFilter}>
            <option value="all">Todas</option>
            {academyOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown aria-hidden="true" size={16} />
        </label>
        <label>
          <span>Disciplina</span>
          <select onChange={(event) => setGenreFilter(event.target.value)} value={genreFilter}>
            <option value="all">Todas</option>
            {danceGenres.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown aria-hidden="true" size={16} />
        </label>
      </section> : null}

      <section className="registration-admin-grid">
        <div className="registration-admin-table-card">
          <div className="registration-admin-table registration-admin-choreographies-table" role="table" aria-label="Coreografías registradas">
            <div className="registration-admin-table__head" role="row">
              <span role="columnheader">Coreografía</span>
              <span role="columnheader">Academia</span>
              <span role="columnheader">Disciplina</span>
              <span role="columnheader">Sede</span>
              <span role="columnheader">Personas</span>
              <span role="columnheader">Música</span>
              <span role="columnheader">Eliminar</span>
            </div>

            {pagination.visibleItems.map((dance) => {
              const isReleve = isReleveDance(dance);
              const categoryLabel = isReleve ? "Relevé" : getOptionLabel(danceCategoriesByGenre[dance.genre] ?? danceCategories, dance.category);
              const divisionLabel = getProgramDivisionLabel(getDanceProgramDivision(dance));
              const levelLabel = !isReleve && dance.genre === "aereo" ? getDanceLevelLabel(dance.level) : "";
              const detailLabel = [categoryLabel, levelLabel, divisionLabel].filter(Boolean).join(" · ");
              const participantCount = dance.participants.length;
              const choreographerCount = dance.choreographers.length;
              const participantLabel = participantCount === 1 ? "participante" : "participantes";
              const choreographerLabel = choreographerCount === 1 ? "coreógrafo" : "coreógrafos";

              return (
                <div className="registration-admin-table__row registration-admin-table__row--static registration-choreographies-table__row" key={dance.id} role="row">
                  <span role="cell">
                    {dance.title}
                    <small>Registrada el {getAdminDateLabel(dance.createdAt)}</small>
                  </span>
                  <span role="cell">{dance.academyName ?? "Sin academia"}</span>
                  <span role="cell">
                    {getDanceDisciplineLabel(dance)}
                    <small>{detailLabel}</small>
                  </span>
                  <span role="cell">{getVenueLabel(dance.venue)}</span>
                  <span role="cell">
                    <strong className="registration-choreographies-number">{isReleve ? choreographerCount : participantCount}</strong>
                    <small>
                      {isReleve ? `${choreographerCount} ${choreographerLabel} · Relevé` : `${participantLabel} · ${choreographerCount} ${choreographerLabel}`}
                    </small>
                  </span>
                  <span role="cell">
                    {dance.musicUpload ? "Lista" : "Pendiente"}
                    <small>{dance.musicUpload?.fileName ?? "Sin archivo"}</small>
                  </span>
                  <span role="cell">
                    {onDanceDeleted ? (
                      <DeleteIconButton
                        disabled={deletingEntityKey === `dance:${dance.id}`}
                        label={`Eliminar ${dance.title}`}
                        onClick={() => {
                          void onDanceDeleted(dance);
                        }}
                      />
                    ) : null}
                  </span>
                </div>
              );
            })}

            {filteredDances.length === 0 ? (
              <p className="registration-admin-empty">{isLoading ? "Cargando coreografías..." : "No hay coreografías registradas con esos filtros."}</p>
            ) : null}
          </div>
          <AdminPagination {...pagination} itemLabel="coreografías" label="coreografías" />
        </div>
      </section>
    </section>
  );
}

function RegistrationParticipantsOperationalPanel({
  academyFilter,
  academyOptions,
  deletingEntityKey = "",
  disciplineFilter,
  disciplineOptions,
  filteredRows,
  isLoading,
  onAcademyFilterChange,
  onDeleteParticipant,
  onDisciplineFilterChange,
  onExportRow,
  onOpenOrder,
  onOpenParticipant,
  onPaymentFilterChange,
  onQueryChange,
  onStatusFilterChange,
  onTicketFilterChange,
  onDivisionFilterChange,
  paymentFilter,
  query,
  rows,
  selectedParticipantId,
  statusFilter,
  ticketFilter,
  divisionFilter,
}: {
  academyFilter: string;
  academyOptions: FieldOption[];
  deletingEntityKey?: string;
  disciplineFilter: string;
  disciplineOptions: FieldOption[];
  filteredRows: RegistrationParticipantOperationalRow[];
  isLoading: boolean;
  onAcademyFilterChange: (value: string) => void;
  onDeleteParticipant?: (participant: RegistrationAdminParticipant) => void;
  onDisciplineFilterChange: (value: string) => void;
  onExportRow: (row: RegistrationParticipantOperationalRow) => void;
  onOpenOrder: (orderId: string) => void;
  onOpenParticipant: (participantId: string) => void;
  onPaymentFilterChange: (value: string) => void;
  onQueryChange: (value: string) => void;
  onStatusFilterChange: (value: string) => void;
  onTicketFilterChange: (value: string) => void;
  onDivisionFilterChange: (value: string) => void;
  paymentFilter: string;
  query: string;
  rows: RegistrationParticipantOperationalRow[];
  selectedParticipantId: string;
  statusFilter: string;
  ticketFilter: string;
  divisionFilter: string;
}) {
  const activeAdvancedFilters = [paymentFilter, ticketFilter, academyFilter, divisionFilter, disciplineFilter].filter((value) => value !== "all").length;
  const quickFilters = [
    { label: "Registrados", value: "registered" },
    { label: "Falta pago", value: "requires_payment" },
    { label: "Faltan boletos", value: "requires_tickets" },
    { label: "Faltan ambos", value: "requires_both" },
  ];
  const getQuickFilterCount = (value: string) =>
    rows.filter((row) => {
      if (value === "registered") {
        return row.status === "registered";
      }

      if (value === "requires_payment") {
        return row.paymentPercent < PARTICIPANT_REGISTRATION_PAYMENT_MINIMUM_PERCENT;
      }

      if (value === "requires_tickets") {
        return row.confirmedTicketCount < TICKET_BLOCK_MINIMUM;
      }

      return row.paymentPercent < PARTICIPANT_REGISTRATION_PAYMENT_MINIMUM_PERCENT && row.confirmedTicketCount < TICKET_BLOCK_MINIMUM;
    }).length;

  const pagination = useAdminPagination(filteredRows, JSON.stringify([query, academyFilter, disciplineFilter, divisionFilter, paymentFilter, statusFilter, ticketFilter]));

  return (
    <section className="registration-participants-panel" aria-label="Participantes registrados">
      <section className="registration-participants-quick-filters" aria-label="Filtros rápidos de participantes">
        {quickFilters.map((filter) => (
          <button
            className={statusFilter === filter.value ? "is-active" : ""}
            key={filter.value}
            onClick={() => onStatusFilterChange(statusFilter === filter.value ? "all" : filter.value)}
            type="button"
          >
            <span>{filter.label}</span>
            <strong>{getQuickFilterCount(filter.value).toLocaleString("es-MX")}</strong>
          </button>
        ))}
      </section>

      <section className="registration-admin-filters registration-admin-filters--participants" aria-label="Filtros de participantes">
        <label className="registration-admin-search">
          <Search aria-hidden="true" size={17} />
          <input
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Buscar por nombre, CURP o academia..."
            type="search"
            value={query}
          />
        </label>
        <label>
          <span>Estado</span>
          <select onChange={(event) => onStatusFilterChange(event.target.value)} value={statusFilter}>
            <option value="all">Todos</option>
            <option value="registered">Registrado</option>
            <option value="pending_payment">Pendiente de pago</option>
            <option value="pending_tickets">Pendiente de boletos</option>
            <option value="incomplete">Incompleto</option>
            <option value="requires_payment">Falta pago</option>
            <option value="requires_tickets">Faltan boletos</option>
            <option value="requires_both">Faltan ambos</option>
          </select>
          <ChevronDown aria-hidden="true" size={16} />
        </label>
        <details className="admin-advanced-filters">
          <summary><ListFilter size={16} aria-hidden="true" /><span>Más filtros{activeAdvancedFilters ? ` · ${activeAdvancedFilters} activos` : ""}</span><ChevronDown size={15} aria-hidden="true" /></summary>
          <div className="admin-advanced-filters__fields">
        <label>
          <span>% inscripción</span>
          <select onChange={(event) => onPaymentFilterChange(event.target.value)} value={paymentFilter}>
            <option value="all">Todos</option>
            <option value="minimum_met">60% o más</option>
            <option value="below_minimum">Menos de 60%</option>
            <option value="complete">100%</option>
            <option value="none">0%</option>
          </select>
          <ChevronDown aria-hidden="true" size={16} />
        </label>
        <label>
          <span>Boletos</span>
          <select onChange={(event) => onTicketFilterChange(event.target.value)} value={ticketFilter}>
            <option value="all">Todos</option>
            <option value="complete">3 o más</option>
            <option value="partial">1 a 2</option>
            <option value="none">0</option>
          </select>
          <ChevronDown aria-hidden="true" size={16} />
        </label>
        <label>
          <span>Academia</span>
          <select onChange={(event) => onAcademyFilterChange(event.target.value)} value={academyFilter}>
            <option value="all">Todas</option>
            {academyOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown aria-hidden="true" size={16} />
        </label>
        <label>
          <span>División</span>
          <select onChange={(event) => onDivisionFilterChange(event.target.value)} value={divisionFilter}>
            <option value="all">Todas</option>
            {divisions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown aria-hidden="true" size={16} />
        </label>
        <label>
          <span>Disciplina</span>
          <select onChange={(event) => onDisciplineFilterChange(event.target.value)} value={disciplineFilter}>
            <option value="all">Todas</option>
            {disciplineOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown aria-hidden="true" size={16} />
        </label>
          </div>
        </details>
        {query || statusFilter !== "all" || activeAdvancedFilters > 0 ? <button className="admin-clear-filters" type="button" onClick={() => { onQueryChange(""); onStatusFilterChange("all"); onPaymentFilterChange("all"); onTicketFilterChange("all"); onAcademyFilterChange("all"); onDivisionFilterChange("all"); onDisciplineFilterChange("all"); }}>Limpiar filtros</button> : null}
      </section>

      <section className="registration-admin-grid">
        <div className="registration-admin-table-card">
          <div className="registration-admin-table registration-admin-participants-table" role="table" aria-label="Estado operativo de participantes">
            <div className="registration-admin-table__head" role="row">
              <span role="columnheader">Participante</span>
              <span role="columnheader">Academia</span>
              <span role="columnheader">División / disciplina</span>
              <span role="columnheader">Inscripción</span>
              <span role="columnheader">% inscripción</span>
              <span role="columnheader">Boletos</span>
              <span role="columnheader">Estado</span>
              <span role="columnheader">Última actividad</span>
              <span role="columnheader">Acciones</span>
            </div>

            {pagination.visibleItems.map((row) => {
              const registrationOrder = row.registrationOrders.find((order) => order.status !== "paid") ?? row.registrationOrders[0] ?? null;
              const ticketOrder = row.ticketOrders.find((order) => order.status !== "paid") ?? row.ticketOrders[0] ?? null;
              const openRow = () => onOpenParticipant(row.participant.id);
              const handleRowKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
                if (event.target !== event.currentTarget) return;
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  openRow();
                }
              };

              return (
                <div
                  className={`registration-admin-table__row registration-participants-table__row${selectedParticipantId === row.participant.id ? " is-selected" : ""}`}
                  key={row.participant.id}
                  onClick={openRow}
                  onKeyDown={handleRowKeyDown}
                  role="row"
                  tabIndex={0}
                >
                  <span role="cell">
                    {row.participant.fullName}
                    <small>CURP: {row.participant.curp}</small>
                  </span>
                  <span role="cell">
                    {row.participant.academyName}
                  </span>
                  <span role="cell">
                    {getProgramDivisionLabel(row.participant.division)}
                    <small>{row.discipline}</small>
                  </span>
                  <span role="cell">
                    <button
                      className="registration-participants-metric-button"
                      disabled={!registrationOrder}
                      onClick={(event) => {
                        event.stopPropagation();

                        if (registrationOrder) {
                          onOpenOrder(registrationOrder.id);
                        }
                      }}
                      type="button"
                    >
                      <strong>
                        {formatAdminCurrency(row.confirmedPaymentAmount)} / {formatAdminCurrency(row.registrationTotal)}
                      </strong>
                      <small>Solo pagos aprobados</small>
                    </button>
                  </span>
                  <span role="cell">
                    <button
                      className="registration-participants-progress-button"
                      disabled={!registrationOrder}
                      onClick={(event) => {
                        event.stopPropagation();

                        if (registrationOrder) {
                          onOpenOrder(registrationOrder.id);
                        }
                      }}
                      type="button"
                    >
                      <strong>{row.paymentPercent}%</strong>
                      <span className="registration-participants-progress" aria-hidden="true">
                        <span style={{ width: `${row.progressPercent}%` }} />
                      </span>
                    </button>
                  </span>
                  <span role="cell">
                    <button
                      className={`registration-participants-ticket-button${
                        row.confirmedTicketCount >= TICKET_BLOCK_MINIMUM ? " is-complete" : row.confirmedTicketCount > 0 ? " is-partial" : " is-empty"
                      }`}
                      disabled={!ticketOrder}
                      onClick={(event) => {
                        event.stopPropagation();

                        if (ticketOrder) {
                          onOpenOrder(ticketOrder.id);
                        }
                      }}
                      type="button"
                    >
                      <strong>{row.confirmedTicketCount}</strong>
                      <small>{row.ticketProgressLabel}</small>
                    </button>
                  </span>
                  <span role="cell">
                    <em className={getParticipantOperationalStatusClass(row.status)}>{getParticipantOperationalStatusLabel(row.status)}</em>
                    <small>{row.statusDetail}</small>
                  </span>
                  <span role="cell">
                    {getDashboardActivityTimeLabel(row.latestActivity.date)}
                    <small>{row.latestActivity.title}</small>
                  </span>
                  <span role="cell">
                    <div className="registration-participants-row-actions">
                      <details className="registration-participants-actions" onClick={(event) => event.stopPropagation()}>
                        <summary aria-label={`Acciones de ${row.participant.fullName}`}>
                          <MoreVertical aria-hidden="true" size={17} />
                        </summary>
                        <div>
                          <button onClick={() => onOpenParticipant(row.participant.id)} type="button">
                            Ver perfil
                          </button>
                          <button disabled={!registrationOrder} onClick={() => registrationOrder && onOpenOrder(registrationOrder.id)} type="button">
                            Revisar pagos
                          </button>
                          <button disabled={!ticketOrder} onClick={() => ticketOrder && onOpenOrder(ticketOrder.id)} type="button">
                            Ver boletos
                          </button>
                          <button onClick={() => onExportRow(row)} type="button">
                            Exportar resumen
                          </button>
                        </div>
                      </details>
                      {onDeleteParticipant ? (
                        <DeleteIconButton
                          disabled={deletingEntityKey === `participant:${row.participant.id}`}
                          label={`Eliminar ${row.participant.fullName}`}
                          onClick={() => onDeleteParticipant(row.participant)}
                        />
                      ) : null}
                    </div>
                  </span>
                </div>
              );
            })}

            {filteredRows.length === 0 ? (
              <p className="registration-admin-empty">
                {isLoading ? "Cargando participantes..." : "No hay participantes registrados con esos filtros."}
              </p>
            ) : null}
          </div>
          <AdminPagination {...pagination} itemLabel="participantes" label="participantes" />
        </div>
      </section>
    </section>
  );
}

function RegistrationParticipantQuickPanel({
  onClose,
  onOpenFullProfile,
  onOpenOrder,
  row,
}: {
  onClose: () => void;
  onOpenFullProfile: (row: RegistrationParticipantOperationalRow) => void;
  onOpenOrder: (orderId: string) => void;
  row: RegistrationParticipantOperationalRow;
}) {
  const confirmedRegistrationOrders = row.registrationOrders.filter((order) => order.status === "paid");
  const recentActivities = [
    row.latestActivity,
    ...row.allOrders
      .filter((order) => order.id !== row.latestActivity.orderId)
      .slice(0, 4)
      .map((order) => ({
        date: order.updatedAt || order.createdAt,
        detail: getRegistrationInscriptionPaymentReference(order),
        orderId: order.id,
        title: getParticipantOrderActivityTitle(order),
      })),
  ];

  return (
    <aside className="registration-participant-profile" aria-label={`Perfil de ${row.participant.fullName}`}>
      <header className="registration-participant-profile__header">
        <div>
          <span>Participante</span>
          <h2>{row.participant.fullName}</h2>
          <p>{row.participant.curp}</p>
        </div>
        <button onClick={onClose} type="button" aria-label="Cerrar perfil">
          <X aria-hidden="true" size={19} />
        </button>
      </header>

      <div className="registration-participant-profile__meta">
        <span>{row.participant.academyName}</span>
        <span>{getProgramDivisionLabel(row.participant.division)}</span>
        <span>{row.discipline}</span>
      </div>

      <section className="registration-participant-profile__stats" aria-label="Resumen de requisitos">
        <button disabled={row.registrationOrders.length === 0} onClick={() => row.registrationOrders[0] && onOpenOrder(row.registrationOrders[0].id)} type="button">
          <span>Inscripción</span>
          <strong>{row.paymentPercent}%</strong>
          <small>
            {formatAdminCurrency(row.confirmedPaymentAmount)} / {formatAdminCurrency(row.registrationTotal)}
          </small>
        </button>
        <button disabled={row.ticketOrders.length === 0} onClick={() => row.ticketOrders[0] && onOpenOrder(row.ticketOrders[0].id)} type="button">
          <span>Boletos</span>
          <strong>
            {row.confirmedTicketCount} / {TICKET_BLOCK_MINIMUM}
          </strong>
          <small>{row.ticketProgressLabel}</small>
        </button>
      </section>

      <section className="registration-participant-profile__block">
        <h3>Datos personales</h3>
        <dl>
          <div>
            <dt>Academia</dt>
            <dd>{row.participant.academyName}</dd>
          </div>
          <div>
            <dt>Talla</dt>
            <dd>{getOptionLabel(shirtSizes, row.participant.shirtSize)}</dd>
          </div>
        </dl>
      </section>

      <section className="registration-participant-profile__block">
        <h3>Requisitos pendientes</h3>
        <div className="registration-participant-profile__chips">
          {row.missingRequirements.length > 0 ? row.missingRequirements.map((item) => <span key={item}>{item}</span>) : <span className="is-complete">Todo completo</span>}
        </div>
      </section>

      <section className="registration-participant-profile__block">
        <h3>Coreografías registradas</h3>
        {row.registeredDances.length > 0 ? (
          <div className="registration-participant-profile__list">
            {row.registeredDances.map((dance) => (
              <article key={dance.id}>
                <strong>{dance.title}</strong>
                <span>
                  {getDanceDisciplineLabel(dance) || "Sin disciplina"} · {getVenueLabel(dance.venue)}
                </span>
              </article>
            ))}
          </div>
        ) : (
          <p>Sin coreografías registradas.</p>
        )}
      </section>

      <section className="registration-participant-profile__block">
        <h3>Pagos y boletos confirmados</h3>
        <dl>
          <div>
            <dt>Pagos aprobados</dt>
            <dd>{confirmedRegistrationOrders.length}</dd>
          </div>
          <div>
            <dt>Boletos aprobados</dt>
            <dd>{row.confirmedTicketCount}</dd>
          </div>
          <div>
            <dt>Boletos pendientes</dt>
            <dd>{row.pendingTicketCount}</dd>
          </div>
        </dl>
      </section>

      <section className="registration-participant-profile__block">
        <h3>Órdenes y comprobantes</h3>
        {row.allOrders.length > 0 ? (
          <div className="registration-participant-profile__list">
            {row.allOrders.map((order) => (
              <button key={order.id} onClick={() => onOpenOrder(order.id)} type="button">
                <strong>{getRegistrationInscriptionPaymentReference(order)}</strong>
                <span>
                  {getAdminOrderTypeLabel(order)} · {getAdminPaymentStatusLabel(order.status)}
                </span>
                <small>{order.proof ? "Comprobante cargado" : "Sin comprobante"}</small>
              </button>
            ))}
          </div>
        ) : (
          <p>Sin órdenes todavía.</p>
        )}
      </section>

      <section className="registration-participant-profile__block">
        <h3>Actividad reciente</h3>
        <div className="registration-participant-profile__list">
          {recentActivities.map((activity, index) => (
            <article key={`${activity.title}-${activity.date}-${index}`}>
              <strong>{activity.title}</strong>
              <span>{activity.detail}</span>
              <small>{getDashboardActivityTimeLabel(activity.date)}</small>
            </article>
          ))}
        </div>
      </section>

      <button className="registration-participant-profile__primary" onClick={() => onOpenFullProfile(row)} type="button">
        <ArrowUpRight aria-hidden="true" size={16} />
        Abrir perfil completo
      </button>
    </aside>
  );
}

function ParticipantRegistrationPanel({
  registration,
  isAcademyInternational,
  onParticipantCreated,
}: {
  registration: AcademyRegistration;
  isAcademyInternational: boolean;
  onParticipantCreated: (participant: RegistrationParticipant) => void;
}) {
  // Participants are shared across venues. Each choreography recalculates their division.
  const reference = registration.selected;
  const isInternational = isAcademyInternational;
  const [curp, setCurp] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const age = calculateAgeAtDate(birthDate, reference.startDate);
  const division = age === null ? "baby" : getDivisionFromAge(age);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const documentFieldLabel = isInternational ? "Número de Documento" : "CURP";

  useEffect(() => {
    setCurp("");
    setBirthDate("");
  }, [isInternational]);

  const handleCurpChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextCurp = isInternational ? normalizeDocumentInput(event.target.value) : normalizeCurpInput(event.target.value);
    setCurp(nextCurp);
    setErrorMessage("");

    if (isInternational) {
      return;
    }

    const nextBirthDate = getBirthDateFromCurp(nextCurp, reference.startDate);
    setBirthDate(nextBirthDate);
    if (nextCurp.length === 18 && !nextBirthDate) {
      setErrorMessage("No pudimos leer la fecha de nacimiento. Revisa la CURP.");
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);
    setIsSaving(true);
    setStatusMessage("");
    setErrorMessage("");

    try {
      const response = await requestRegistrationApi<{ participant: RegistrationParticipant }>("/api/registration/participants", {
        body: JSON.stringify({
          fullName: getFormValue(formData, "fullName"),
          curp: getFormValue(formData, "curp"),
          birthDate: getFormValue(formData, "birthDate"),
          age: getFormValue(formData, "age"),
          division: getFormValue(formData, "division"),
          eventId: reference.eventId,
          shirtSize: getFormValue(formData, "shirtSize"),
          isInternational,
        }),
        method: "POST",
      });

      onParticipantCreated(response.participant);
      form.reset();
      setCurp("");
      setBirthDate("");
      setStatusMessage("Participante guardado. Ya puedes elegirlo en cualquier sede.");
    } catch (error) {
      setErrorMessage(getErrorMessage(error, "No se pudo guardar el participante."));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AdminPanel title="Registro de nuevo participante" eyebrow="Directorio de la academia">
      <form className="levitate-admin-form" onSubmit={handleSubmit}>
        <AdminField icon={Users} label="Nombre del participante">
          <input name="fullName" required type="text" />
        </AdminField>
        <AdminField icon={ClipboardList} label={documentFieldLabel}>
          <input
            maxLength={isInternational ? 32 : 18}
            minLength={isInternational ? 3 : 18}
            name="curp"
            onChange={handleCurpChange}
            required
            type="text"
            value={curp}
          />
        </AdminField>
        <AdminField icon={CalendarDays} label="Fecha de nacimiento">
          <input
            aria-readonly={!isInternational}
            name="birthDate"
            onChange={(event) => setBirthDate(event.target.value)}
            readOnly={!isInternational}
            required
            type="date"
            value={birthDate}
          />
        </AdminField>
        <AdminField icon={BadgeCheck} label={`Edad en ${reference.city}`}>
          <input aria-readonly="true" min={0} name="age" readOnly required type="number" value={age ?? ""} />
        </AdminField>
        <AdminField icon={GraduationCap} label={`División en ${reference.city}`} helper="La división se calcula para cada sede. Solo necesitas registrar al participante una vez.">
          <input name="division" type="hidden" value={division} />
          <AdminSelect
            disabled
            id="participant-division"
            name="participantDivisionDisplay"
            options={divisions}
            value={division}
          />
        </AdminField>
        <AdminField icon={Shirt} label="Talla playera">
          <AdminSelect defaultValue="6_8" id="participant-shirt" name="shirtSize" options={shirtSizes} />
        </AdminField>
        <div className="levitate-admin-form__wide-block">
          <AdminStatusMessage message={statusMessage} />
          <AdminStatusMessage message={errorMessage} tone="error" />
        </div>
        <div className="levitate-admin-form__actions">
          <SaveButton disabled={isSaving} isSaving={isSaving} />
        </div>
      </form>
    </AdminPanel>
  );
}

function ChoreographerRegistrationPanel({
  academyName,
  onChoreographerCreated,
}: {
  academyName: string;
  onChoreographerCreated: (choreographer: RegistrationChoreographer) => void;
}) {
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);
    setIsSaving(true);
    setStatusMessage("");
    setErrorMessage("");

    try {
      const response = await requestRegistrationApi<{ choreographer: RegistrationChoreographer }>(
        "/api/registration/choreographers",
        {
          body: JSON.stringify({
            fullName: getFormValue(formData, "fullName"),
            phone: getFormValue(formData, "phone"),
            shirtSize: getFormValue(formData, "shirtSize"),
          }),
          method: "POST",
        },
      );

      onChoreographerCreated(response.choreographer);
      form.reset();
      setStatusMessage("Coreógrafo guardado. Ya puedes elegirlo en cualquier sede.");
    } catch (error) {
      setErrorMessage(getErrorMessage(error, "No se pudo guardar el coreógrafo."));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AdminPanel title="Registro de nuevo coreógrafo" eyebrow="Directorio de la academia">
      <form className="levitate-admin-form levitate-admin-form--compact" onSubmit={handleSubmit}>
        <AdminField icon={Users} label="Nombre del coreógrafo">
          <input name="fullName" required type="text" />
        </AdminField>
        <AdminField icon={Phone} label="Teléfono">
          <input name="phone" required type="tel" />
        </AdminField>
        <AdminField icon={Shirt} label="Talla playera">
          <AdminSelect defaultValue="m" id="choreographer-shirt" name="shirtSize" options={shirtSizes} />
        </AdminField>
        <AdminField icon={Building2} label="Nombre de la academia">
          <input readOnly required type="text" value={academyName} />
        </AdminField>
        <div className="levitate-admin-form__wide-block">
          <AdminStatusMessage message={statusMessage} />
          <AdminStatusMessage message={errorMessage} tone="error" />
        </div>
        <div className="levitate-admin-form__actions">
          <SaveButton disabled={isSaving} isSaving={isSaving} />
        </div>
      </form>
    </AdminPanel>
  );
}

function ReleveRegistrationPanel({
  registration,
  choreographers,
  dances,
  onDanceCreated,
}: {
  registration: AcademyRegistration;
  choreographers: RegistrationChoreographer[];
  dances: RegistrationDance[];
  onDanceCreated: (dance: RegistrationDance) => void;
}) {
  const { options, selected, selectedVenue, setSelectedVenue, notice } = registration;
  const [selectedChoreographerIds, setSelectedChoreographerIds] = useState<string[]>([]);
  const [selectedGenre, setSelectedGenre] = useState("");
  const [selectedSubgenre, setSelectedSubgenre] = useState("");
  const [openOtherApparatus, setOpenOtherApparatus] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const subgenreOptions = selectedGenre ? (danceSubgenresByGenre[selectedGenre] ?? []) : [];
  const shouldShowOpenOtherApparatus = selectedGenre === "aereo" && selectedSubgenre === "open_otro";
  const relevePresaleDescription = selectedVenue === "veracruz"
    ? `Preventa ${relevePresaleCost} hasta el 5 de febrero de 2027, inclusive (CDMX). Desde el 6 de febrero: ${releveRegularCost}.`
    : selectedVenue === "cdmx-2027"
      ? `Preventa ${relevePresaleCost} hasta el 10 de marzo de 2027, inclusive (CDMX). Desde el 11 de marzo: ${releveRegularCost}.`
      : "Selecciona la sede para consultar la vigencia de preventa.";
  const choreographerItems = choreographers.map((choreographer) => ({
    id: choreographer.id,
    fullName: choreographer.fullName,
  }));
  const choreographerSelectionMessage =
    choreographers.length > 0 && selectedChoreographerIds.length !== 1
      ? "Selecciona un solo maestro para la coreografía Relevé."
      : "";
  const cannotSave = isSaving || !selected || selected.disabled || choreographers.length === 0;

  const handleGenreChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const nextGenre = event.target.value;

    setSelectedGenre(nextGenre);
    setSelectedSubgenre("");
    setOpenOtherApparatus("");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);
    setHasAttemptedSubmit(true);
    setStatusMessage("");
    setErrorMessage("");

    if (!selected || selected.disabled) {
      setErrorMessage(notice || "Selecciona una sede abierta.");
      return;
    }

    if (choreographerSelectionMessage) {
      return;
    }

    if (shouldShowOpenOtherApparatus && !openOtherApparatus.trim()) {
      setErrorMessage("Escribe qué aparato usarán en OPEN: Otro.");
      return;
    }

    setIsSaving(true);

    try {
      const response = await requestRegistrationApi<{ dance: RegistrationDance }>("/api/registration/dances", {
        body: JSON.stringify({
          title: getFormValue(formData, "title"),
          genre: getFormValue(formData, "genre"),
          subgenre: getFormValue(formData, "subgenre"),
          subgenreDetail: shouldShowOpenOtherApparatus ? getFormValue(formData, "subgenreDetail") : "",
          category: releveDefaultCategory,
          level: selectedGenre === "aereo" ? releveDefaultAerialLevel : null,
          venue: selected.value,
          eventId: selected.eventId,
          choreographerIds: selectedChoreographerIds,
          participantIds: [],
          isReleve: true,
        }),
        method: "POST",
      });

      onDanceCreated(response.dance);
      form.reset();
      setSelectedGenre("");
      setSelectedSubgenre("");
      setOpenOtherApparatus("");
      setSelectedChoreographerIds([]);
      setHasAttemptedSubmit(false);
      setStatusMessage(`Inscripción Relevé guardada en ${selected.city}. También aparecerá en Subir música.`);
    } catch (error) {
      setErrorMessage(getErrorMessage(error, "No se pudo guardar la inscripción Relevé."));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="levitate-admin-releve-page">
      <AdminPanel className="levitate-admin-panel--releve" title="Inscripción Relevé" eyebrow={selected ? `${selected.city} · ${selected.dates}` : "Premio Relevé"}>
        <AdminStatusMessage message={notice} tone="warning" />
        <form className="levitate-admin-form levitate-admin-form--releve" onSubmit={handleSubmit}>
          <div className="levitate-admin-releve-intro">
            <article>
              <span>Qué es</span>
              <p>Relevé es la modalidad donde los alumnos crean la pieza y el maestro la interpreta en escenario.</p>
            </article>
            <article>
              <span>Costo</span>
              <p>
                {isReleveHotPresaleActive()
                  ? `Hot Presale 30%: ${releveHotPresalePrice} hasta el 8 de octubre a las 10:00 a. m. (CDMX).`
                  : relevePresaleDescription}
              </p>
            </article>
            <article>
              <span>Premio</span>
              <p>Premio en efectivo de {releveCashPrize} al maestro ganador.</p>
            </article>
            <article>
              <span>Logística</span>
              <p>Selecciona un solo maestro para la coreografía. Relevé no admite dúos, tríos ni grupos.</p>
            </article>
          </div>

          <AdminField className="levitate-admin-field--wide" icon={Music2} label="Nombre de la coreografía Relevé">
            <input name="title" required type="text" />
          </AdminField>
          <AdminField icon={MapPin} label="Sede de competencia">
            <AdminSelect
              id="releve-venue"
              name="venue"
              onChange={(event) => {
                setSelectedVenue(event.target.value);
                setStatusMessage("");
                setErrorMessage("");
              }}
              options={options}
              placeholder="Selecciona una sede"
              value={selectedVenue}
            />
          </AdminField>
          <AdminField icon={Trophy} label="Modalidad">
            <AdminSelect
              id="releve-genre"
              name="genre"
              onChange={handleGenreChange}
              options={danceGenres}
              placeholder="Selecciona una modalidad"
              value={selectedGenre}
            />
          </AdminField>
          <AdminField icon={Music2} label="Género o subgénero">
            <AdminSelect
              disabled={!selectedGenre}
              id="releve-subgenre"
              name="subgenre"
              onChange={(event) => {
                setSelectedSubgenre(event.target.value);
                if (event.target.value !== "open_otro") {
                  setOpenOtherApparatus("");
                }
              }}
              options={subgenreOptions}
              placeholder={selectedGenre ? "Selecciona género o subgénero" : "Selecciona primero modalidad"}
              value={selectedSubgenre}
            />
            {shouldShowOpenOtherApparatus ? (
              <input
                autoComplete="off"
                className="levitate-admin-open-subgenre-input"
                maxLength={60}
                name="subgenreDetail"
                onChange={(event) => setOpenOtherApparatus(event.target.value)}
                placeholder="Escribe el aparato que usarán"
                required
                type="text"
                value={openOtherApparatus}
              />
            ) : null}
          </AdminField>

          <div className="levitate-admin-form__wide-block">
            <TransferList
              assignedTitle="Maestro Relevé"
              emptyMessage="Registra un coreógrafo primero."
              maxSelection={1}
              onSelectionChange={setSelectedChoreographerIds}
              selectedIds={selectedChoreographerIds}
              selectionHint="Selecciona un solo maestro para esta coreografía Relevé."
              sourceItems={choreographerItems}
              sourceTitle="Maestros y coreógrafos"
            />
          </div>

          <div className="levitate-admin-form__wide-block">
            <AdminStatusMessage message={statusMessage} />
            <AdminStatusMessage message={hasAttemptedSubmit ? choreographerSelectionMessage : ""} tone="error" />
            <AdminStatusMessage message={errorMessage} tone="error" />
          </div>
          <div className="levitate-admin-form__actions">
            <SaveButton disabled={cannotSave} isSaving={isSaving} />
          </div>
        </form>
      </AdminPanel>
      <RelevePaymentsPanel key={selected.eventId} eventId={selected.eventId} dances={dances} />
    </div>
  );
}

function RelevePaymentsPanel({ eventId, dances }: { eventId: string; dances: RegistrationDance[] }) {
  const [orders, setOrders] = useState<RegistrationReleveOrder[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const releveDanceIds = dances.filter((dance) => dance.isReleve).map((dance) => dance.id).join("|");

  const loadOrders = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage("");
    try {
      const payload = await requestRegistrationApi<{ orders: RegistrationReleveOrder[] }>("/api/registration/releve/orders", {
        method: "POST",
        body: JSON.stringify({ eventId }),
      });
      const ids = new Set(releveDanceIds.split("|"));
      setOrders(payload.orders.filter((order) => ids.has(order.danceId)));
    } catch (error) {
      setErrorMessage(getErrorMessage(error, "No se pudieron cargar los pagos Relevé."));
    } finally {
      setIsLoading(false);
    }
  }, [eventId, releveDanceIds]);

  useEffect(() => {
    if (releveDanceIds) void loadOrders();
    else setOrders([]);
  }, [releveDanceIds, loadOrders]);

  return (
    <AdminPanel className="levitate-admin-panel--releve-payments" title="Pago de Relevé" eyebrow="Comprobantes">
      <div className="levitate-admin-releve-payments__toolbar">
        <p className="levitate-admin-releve-payments__intro">Sube el comprobante de pago de cada coreografía Relevé.</p>
        <button className="levitate-admin-save" disabled={isLoading || !releveDanceIds} onClick={() => void loadOrders()} type="button">
          <RefreshCw aria-hidden="true" size={18} />
          Actualizar estado
        </button>
      </div>
      <AdminStatusMessage message={errorMessage} tone="error" />
      {isLoading ? <p className="levitate-admin-empty-state">Cargando pagos Relevé...</p> : null}
      {!isLoading && orders.length === 0 ? <p className="levitate-admin-empty-state">Registra una coreografía Relevé para ver sus datos de pago.</p> : null}
      <div className="levitate-admin-releve-payments__list">
        {orders.map((order) => (
          <RelevePaymentCard
            key={order.id}
            onOrderUpdated={(updatedOrder) => setOrders((current) => current.map((item) => item.id === updatedOrder.id ? updatedOrder : item))}
            order={order}
          />
        ))}
      </div>
    </AdminPanel>
  );
}

function RelevePaymentCard({ order, onOrderUpdated }: {
  order: RegistrationReleveOrder;
  onOrderUpdated: (order: RegistrationReleveOrder) => void;
}) {
  const { isVenueAcquisitionClosed, policy } = useRegistrationPolicy();
  const isAcquisitionClosed = isVenueAcquisitionClosed(order.venue);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const banamex = registrationPaymentMethodSections.find((method) => method.id === "banamex");
  const canUpload = !isAcquisitionClosed && (!order.proof || order.status === "rejected");

  const handleUpload = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedFile || !canUpload) return;
    const form = event.currentTarget;
    setIsUploading(true);
    setErrorMessage("");
    setStatusMessage("");
    try {
      const proof = await readPaymentProofFileAsDataUrl(selectedFile);
      const payload = await requestRegistrationApi<{ order: RegistrationReleveOrder }>("/api/registration/releve/order/proof", {
        body: JSON.stringify({ orderId: order.id, ...proof }),
        method: "POST",
      });
      onOrderUpdated(payload.order);
      setSelectedFile(null);
      form.reset();
      setStatusMessage(payload.order.amount > order.amount
        ? `Comprobante recibido. La preventa terminó y el monto vigente es ${formatAdminCurrency(payload.order.amount, "MXN")}. Administración revisará tu pago.`
        : "Comprobante recibido. Administración revisará tu pago.");
    } catch (error) {
      setErrorMessage(getErrorMessage(error, "No se pudo subir el comprobante."));
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <article className="levitate-admin-releve-payment-card">
      <header>
        <div>
          <span>{getVenueLabel(order.venue)} · Relevé</span>
          <h3>{order.participantName}</h3>
        </div>
        <strong>{formatAdminCurrency(order.amount, "MXN")}</strong>
      </header>
      <div className="levitate-admin-releve-payment-card__summary">
        <div><span>Concepto de transferencia</span><strong>{order.reference}</strong></div>
        <div><span>Estado</span><strong>{getInscriptionOrderStatusLabel(order.status)}</strong></div>
      </div>
      {isAcquisitionClosed ? (
        <AdminStatusMessage message={policy.acquisitionsMessage} tone="warning" />
      ) : banamex ? (
        <section className="levitate-admin-releve-payment-card__bank" aria-label="Datos bancarios Banamex">
          <h4>{banamex.title}</h4>
          <dl>{banamex.rows.map((row) => <div key={row.label}><dt>{row.label}</dt><dd>{row.value}</dd></div>)}</dl>
        </section>
      ) : null}
      {!isAcquisitionClosed ? (
        <p className="levitate-admin-releve-payment-card__note">Usa exactamente <strong>{order.reference}</strong> como concepto para identificar tu pago.</p>
      ) : null}
      {order.proof ? (
        <div className="levitate-admin-releve-payment-card__proof">
          <span>{order.status === "rejected" ? "Comprobante anterior" : "Comprobante recibido"}: {order.proof.fileName}</span>
          <a download={order.proof.fileName} href={order.proof.dataUrl}>Descargar</a>
        </div>
      ) : null}
      {order.status === "rejected" && order.rejectionMessage ? <p className="levitate-admin-releve-payment-card__rejection">{order.rejectionMessage}</p> : null}
      {canUpload ? (
        <form onSubmit={handleUpload}>
          <label htmlFor={`releve-proof-${order.id}`}>{order.status === "rejected" ? "Subir nuevo comprobante" : "Subir comprobante"}</label>
          <input
            accept={paymentProofAccept}
            id={`releve-proof-${order.id}`}
            onChange={(event) => setSelectedFile(event.target.files?.[0] ?? null)}
            type="file"
          />
          <button className="levitate-admin-save" disabled={!selectedFile || isUploading} type="submit">
            <Upload aria-hidden="true" size={18} />
            {isUploading ? "Enviando..." : "Enviar comprobante"}
          </button>
        </form>
      ) : null}
      <AdminStatusMessage message={statusMessage} />
      <AdminStatusMessage message={errorMessage} tone="error" />
    </article>
  );
}

function DanceRegistrationPanel({
  registration,
  choreographers,
  participants,
  onDanceCreated,
}: {
  registration: AcademyRegistration;
  choreographers: RegistrationChoreographer[];
  participants: RegistrationParticipant[];
  onDanceCreated: (dance: RegistrationDance) => void;
}) {
  const { options, selected, selectedVenue, setSelectedVenue, notice } = registration;
  const [selectedChoreographerIds, setSelectedChoreographerIds] = useState<string[]>([]);
  const [selectedParticipantIds, setSelectedParticipantIds] = useState<string[]>([]);
  const [selectedGenre, setSelectedGenre] = useState("");
  const [selectedSubgenre, setSelectedSubgenre] = useState("");
  const [openOtherApparatus, setOpenOtherApparatus] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const subgenreOptions = selectedGenre ? (danceSubgenresByGenre[selectedGenre] ?? []) : [];
  const categoryOptions = selectedGenre ? (danceCategoriesByGenre[selectedGenre] ?? []) : [];
  const selectedParticipants = participants
    .filter((participant) => selectedParticipantIds.includes(participant.id))
    .map((participant) => getParticipantClassificationForVenue(participant, selectedVenue));
  const selectedDivision = getProgramDivisionFromParticipants(selectedParticipants, selectedCategory);
  const shouldShowLevel = selectedGenre === "aereo" && selectedDivision !== "baby";
  const shouldShowOpenOtherApparatus = selectedGenre === "aereo" && selectedSubgenre === "open_otro";
  const choreographerItems = choreographers.map((choreographer) => ({
    id: choreographer.id,
    fullName: choreographer.fullName,
  }));
  const participantItems = participants.map((participant) => ({
    id: participant.id,
    fullName: participant.fullName,
  }));
  const participantRequirement = danceCategoryParticipantRequirements[selectedCategory] ?? null;
  const participantRequirementMessage =
    participantRequirement && selectedParticipantIds.length !== participantRequirement
      ? `Esta categoría requiere exactamente ${participantRequirement} ${participantRequirement === 1 ? "participante" : "participantes"}. Seleccionaste ${selectedParticipantIds.length}.`
      : "";
  const choreographerSelectionMessage =
    choreographers.length > 0 && selectedChoreographerIds.length === 0 ? "Selecciona al menos un coreógrafo." : "";
  const participantSelectionMessage =
    participantRequirementMessage ||
    (participants.length > 0 && selectedParticipantIds.length === 0 ? "Selecciona al menos un participante." : "");
  const cannotSave = isSaving || !selected || selected.disabled || choreographers.length === 0 || participants.length === 0;

  const handleGenreChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const nextGenre = event.target.value;

    setSelectedGenre(nextGenre);
    setSelectedSubgenre("");
    setOpenOtherApparatus("");
    setSelectedCategory("");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);
    setHasAttemptedSubmit(true);
    setStatusMessage("");
    setErrorMessage("");

    if (!selected || selected.disabled) {
      setErrorMessage(notice || "Selecciona una sede abierta.");
      return;
    }

    if (choreographerSelectionMessage || participantSelectionMessage) {
      return;
    }

    if (shouldShowOpenOtherApparatus && !openOtherApparatus.trim()) {
      setErrorMessage("Escribe qué aparato usarán en OPEN: Otro.");
      return;
    }

    setIsSaving(true);

    try {
      const response = await requestRegistrationApi<{ dance: RegistrationDance }>("/api/registration/dances", {
        body: JSON.stringify({
          title: getFormValue(formData, "title"),
          genre: getFormValue(formData, "genre"),
          subgenre: getFormValue(formData, "subgenre"),
          subgenreDetail: shouldShowOpenOtherApparatus ? getFormValue(formData, "subgenreDetail") : "",
          category: getFormValue(formData, "category"),
          level: shouldShowLevel ? getFormValue(formData, "level") : null,
          venue: selected.value,
          eventId: selected.eventId,
          choreographerIds: selectedChoreographerIds,
          participantIds: selectedParticipantIds,
        }),
        method: "POST",
      });

      onDanceCreated(response.dance);
      form.reset();
      setSelectedGenre("");
      setSelectedSubgenre("");
      setOpenOtherApparatus("");
      setSelectedCategory("");
      setSelectedChoreographerIds([]);
      setSelectedParticipantIds([]);
      setHasAttemptedSubmit(false);
      setStatusMessage(`Coreografía registrada en ${selected.city}.`);
    } catch (error) {
      setErrorMessage(getErrorMessage(error, "No se pudo guardar la coreografía."));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AdminPanel className="levitate-admin-panel--dance" title="Registro de nueva coreografía" eyebrow={selected ? `${selected.city} · ${selected.dates}` : "Competencia"}>
      <AdminStatusMessage message={notice} tone="warning" />
      <form className="levitate-admin-form levitate-admin-form--dance" onSubmit={handleSubmit}>
        <AdminField className="levitate-admin-field--wide" icon={Music2} label="Nombre de la coreografía">
          <input name="title" required type="text" />
        </AdminField>
        <AdminField icon={MapPin} label="Sede de competencia">
          <AdminSelect
            id="dance-venue"
            name="venue"
            onChange={(event) => {
              setSelectedVenue(event.target.value);
              setStatusMessage("");
              setErrorMessage("");
            }}
            options={options}
            placeholder="Selecciona una sede"
            value={selectedVenue}
          />
        </AdminField>
        <AdminField icon={Music2} label="Género de coreografía">
          <AdminSelect
            id="dance-genre"
            name="genre"
            onChange={handleGenreChange}
            options={danceGenres}
            placeholder="Selecciona un género"
            value={selectedGenre}
          />
        </AdminField>
        <AdminField icon={Music2} label="Subgénero">
          <AdminSelect
            disabled={!selectedGenre}
            id="dance-subgenre"
            name="subgenre"
            onChange={(event) => {
              setSelectedSubgenre(event.target.value);
              if (event.target.value !== "open_otro") {
                setOpenOtherApparatus("");
              }
            }}
            options={subgenreOptions}
            placeholder={selectedGenre ? "Selecciona un subgénero" : "Selecciona primero un género"}
            value={selectedSubgenre}
          />
          {shouldShowOpenOtherApparatus ? (
            <input
              autoComplete="off"
              className="levitate-admin-open-subgenre-input"
              maxLength={60}
              name="subgenreDetail"
              onChange={(event) => setOpenOtherApparatus(event.target.value)}
              placeholder="Escribe el aparato que usarán"
              required
              type="text"
              value={openOtherApparatus}
            />
          ) : null}
        </AdminField>
        <AdminField icon={Users} label="Categoría">
          <AdminSelect
            disabled={!selectedGenre}
            id="dance-category"
            name="category"
            onChange={(event) => setSelectedCategory(event.target.value)}
            options={categoryOptions}
            placeholder={selectedGenre ? "Selecciona una categoría" : "Selecciona primero un género"}
            value={selectedCategory}
          />
        </AdminField>
        {shouldShowLevel ? (
          <AdminField icon={BadgeCheck} label="Nivel">
            <AdminSelect defaultValue="" id="dance-level" name="level" options={danceLevels} placeholder="Selecciona un nivel" />
          </AdminField>
        ) : null}

        <div className="levitate-admin-form__wide-block">
          <TransferList
            assignedTitle="Coreógrafos inscritos"
            emptyMessage="Registra un coreógrafo primero."
            onSelectionChange={setSelectedChoreographerIds}
            selectedIds={selectedChoreographerIds}
            selectionHint="Marca uno o más coreógrafos responsables."
            sourceItems={choreographerItems}
            sourceTitle="Coreógrafos"
          />
        </div>

        <div className="levitate-admin-form__wide-block">
          <TransferList
            assignedTitle="Participantes inscritos"
            emptyMessage="Registra un participante primero."
            maxSelection={participantRequirement}
            onSelectionChange={setSelectedParticipantIds}
            selectedIds={selectedParticipantIds}
            selectionHint={
              participantRequirement
                ? `Marca exactamente ${participantRequirement} ${participantRequirement === 1 ? "participante" : "participantes"} para esta categoría.`
                : "Marca los participantes de esta coreografía."
            }
            sourceItems={participantItems}
            sourceTitle="Participantes"
          />
        </div>

        <div className="levitate-admin-form__wide-block">
          <AdminStatusMessage message={statusMessage} />
          <AdminStatusMessage message={hasAttemptedSubmit ? choreographerSelectionMessage : ""} tone="error" />
          <AdminStatusMessage message={hasAttemptedSubmit ? participantSelectionMessage : ""} tone="error" />
          <AdminStatusMessage message={errorMessage} tone="error" />
        </div>
        <div className="levitate-admin-form__actions">
          <SaveButton disabled={cannotSave} isSaving={isSaving} />
        </div>
      </form>
    </AdminPanel>
  );
}

function ProgramPanel({
  academyName = "",
  dances,
  eventId,
  emptyMessage = "Todavía no hay coreografías para armar el programa.",
  isLoading = false,
  onDanceDeleted,
}: {
  academyName?: string;
  dances: RegistrationDance[];
  eventId: string;
  emptyMessage?: string;
  isLoading?: boolean;
  onDanceDeleted?: (row: ProgramRow) => void;
}) {
  const [genreFilter, setGenreFilter] = useState("all");
  const [expandedBlocks, setExpandedBlocks] = useState<Set<string>>(() => new Set());
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  const allProgramRows = useMemo(() => buildProgramRows(dances, academyName), [academyName, dances]);
  const programRows = useMemo(
    () => allProgramRows.filter((row) => genreFilter === "all" || row.genre === genreFilter),
    [allProgramRows, genreFilter],
  );
  const programBlocks = useMemo(() => buildProgramBlocks(programRows), [programRows]);
  const totalRows = programRows.length;
  const assignedBlockCount = programBlocks.filter((block) => block.id !== "99").length;
  const hasDeleteAction = Boolean(onDanceDeleted);
  const hasFilters = genreFilter !== "all";
  const allBlocksExpanded = programBlocks.length > 0 && programBlocks.every((block) => expandedBlocks.has(block.id));
  const anyBlockExpanded = programBlocks.some((block) => expandedBlocks.has(block.id));

  const toggleBlock = (blockId: string) => {
    setExpandedBlocks((current) => {
      const next = new Set(current);
      if (next.has(blockId)) next.delete(blockId);
      else next.add(blockId);
      return next;
    });
  };
  const handleDownload = async () => {
    if (isExporting) return;
    setIsExporting(true); setExportError("");
    try { await downloadProgramXls(programBlocks, eventId); }
    catch (cause) { setExportError(getErrorMessage(cause, "No se pudo preparar el programa. Vuelve a intentarlo.")); }
    finally { setIsExporting(false); }
  };

  return (
    <section className="levitate-admin-program" aria-label="Programa de competencia" aria-busy={isLoading}>
      <header className="levitate-admin-program__toolbar">
        <div aria-live="polite">
          <strong>
            {assignedBlockCount} {assignedBlockCount === 1 ? "bloque" : "bloques"}
            <span> · {totalRows} {totalRows === 1 ? "coreografía" : "coreografías"}{hasFilters ? ` de ${dances.length}` : ""}</span>
          </strong>
          <p>Abre un bloque para ver sus coreografías en orden de salida.</p>
        </div>
        <button disabled={totalRows === 0 || isExporting} onClick={() => void handleDownload()} type="button" aria-busy={isExporting}>
          <Download aria-hidden="true" size={16} />
          {isExporting ? "Preparando programa…" : "Descargar XLS"}
        </button>
      </header>
      <AdminStatusMessage message={exportError} tone="error" />

      <div className="levitate-admin-program__filters">
        <label>
          <span>Disciplina</span>
          <select disabled={isExporting} value={genreFilter} onChange={(event) => setGenreFilter(event.target.value)}>
            <option value="all">Todas las disciplinas</option>
            <option value="motion">Motion</option>
            <option value="aereo">Aerial</option>
          </select>
        </label>
        <div className="levitate-admin-program__expand-actions">
          <button disabled={programBlocks.length === 0 || allBlocksExpanded} onClick={() => setExpandedBlocks(new Set(programBlocks.map((block) => block.id)))} type="button">Abrir todos</button>
          <button disabled={!anyBlockExpanded} onClick={() => setExpandedBlocks(new Set())} type="button">Cerrar todos</button>
        </div>
      </div>

      {programBlocks.map((block) => {
        const includeLevel = isAerialProgramBlock(block);
        const includeProgram = block.rows.some((row) => row.program);
        const headers = getProgramHeaders(includeLevel, hasDeleteAction, includeProgram);
        const rowStyle = includeProgram ? { gridTemplateColumns: headers.map((header) => header === "#" ? "64px" : header === "ACCIÓN" ? "44px" : "minmax(140px, 1fr)").join(" ") } : undefined;
        const isExpanded = expandedBlocks.has(block.id);
        const isUnassigned = block.id === "99";
        const discipline = isUnassigned ? "Revisar división" : includeLevel ? "Aerial" : "Motion";
        const title = block.title.replace(/^BLOQUE\s+\d+\s*[AB]?\s*:\s*/i, "");
        const regionId = `admin-program-block-${block.id}`;
        const headingId = `${regionId}-heading`;

        return (
          <section className={`levitate-admin-program-block${isExpanded ? " is-expanded" : ""}${isUnassigned ? " is-unassigned" : ""}`} key={block.id} aria-labelledby={headingId}>
            <h2 className="levitate-admin-program-block__heading">
              <button
                aria-controls={regionId}
                aria-expanded={isExpanded}
                className="levitate-admin-program-block__toggle"
                id={headingId}
                onClick={() => toggleBlock(block.id)}
                type="button"
              >
                <span className="levitate-admin-program-block__number" aria-hidden="true">{isUnassigned ? "—" : block.id.toUpperCase().padStart(2, "0")}</span>
                <span className="levitate-admin-program-block__label">
                  <span className="levitate-admin-program-block__eyebrow">{isUnassigned ? "Sin asignar" : `Bloque ${block.id.toUpperCase()}`} <span>· {discipline}</span></span>
                  <span className="levitate-admin-program-block__title">{title}</span>
                </span>
                <span className="levitate-admin-program-block__count">{block.rows.length} {block.rows.length === 1 ? "coreografía" : "coreografías"}</span>
                <ChevronDown aria-hidden="true" className="levitate-admin-program-block__chevron" size={20} />
              </button>
            </h2>
            <div
              aria-labelledby={headingId}
              className="levitate-admin-program-table-scroll"
              hidden={!isExpanded}
              id={regionId}
              role="region"
              tabIndex={isExpanded ? 0 : -1}
            >
              {isExpanded ? (
                <div
                  className={["levitate-admin-program-table", includeLevel ? "levitate-admin-program-table--aerial" : "", hasDeleteAction ? "levitate-admin-program-table--with-action" : ""].filter(Boolean).join(" ")}
                  role="table"
                  style={includeProgram ? { minWidth: `${headers.length * 145}px` } : undefined}
                  aria-label={`Programa ${block.title}`}
                >
                  <div className="levitate-admin-program-table__head" role="row" style={rowStyle}>
                    {headers.map((header) => <span key={header} role="columnheader">{header}</span>)}
                  </div>
                  {block.rows.map((row) => (
                    <div className="levitate-admin-program-table__row" key={row.danceId} role="row" style={rowStyle}>
                      {getProgramRowDisplay(row, includeLevel, includeProgram).map((value, index) => (
                        <span key={`${row.danceId}-${index}`} role="cell">{row.program ? value : toProgramUpper(value)}</span>
                      ))}
                      {hasDeleteAction ? (
                        <span role="cell"><DeleteIconButton label={`Eliminar ${row.danceTitle}`} onClick={() => onDanceDeleted?.(row)} /></span>
                      ) : null}
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </section>
        );
      })}

      {totalRows === 0 ? (
        <div className="levitate-admin-program__empty" role="status">
          <ClipboardList aria-hidden="true" size={30} />
          <p>{isLoading || !hasFilters ? emptyMessage : "No hay coreografías para esta sede y disciplina."}</p>
          {hasFilters ? <button onClick={() => { setGenreFilter("all"); }} type="button">Limpiar filtros</button> : null}
        </div>
      ) : null}
    </section>
  );
}

function MusicUploadPanel({
  academyName,
  dances,
  onDanceUpdated,
}: {
  academyName: string;
  dances: RegistrationDance[];
  onDanceUpdated: (dance: RegistrationDance) => void;
}) {
  const { isVenueAcquisitionClosed } = useRegistrationPolicy();
  const [selectedDanceId, setSelectedDanceId] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedMusicDurationCheck, setSelectedMusicDurationCheck] = useState<ReturnType<typeof getMusicDurationCheck> | null>(null);
  const [fileInputVersion, setFileInputVersion] = useState(0);
  const [isCheckingMusicDuration, setIsCheckingMusicDuration] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isDeletingMusic, setIsDeletingMusic] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");
  const [uploadError, setUploadError] = useState("");
  const selectedDance = dances.find((dance) => dance.id === selectedDanceId) ?? dances[0] ?? null;
  const selectedDanceValue = selectedDance?.id ?? "";
  const currentMusicUpload = selectedDance?.musicUpload ?? null;
  const selectedDanceIsReleve = selectedDance ? isReleveDance(selectedDance) : false;
  const isSelectedVenueClosed = isVenueAcquisitionClosed(selectedDance?.venue);
  const musicClosureMessage = "Esta edición está cerrada. Puedes consultar la música registrada.";
  const selectedCategoryOptions = selectedDance ? danceCategoriesByGenre[selectedDance.genre] ?? danceCategories : danceCategories;
  const selectedDivision = selectedDance ? getDanceProgramDivision(selectedDance) : "";
  const selectedDivisionLabel = selectedDivision ? getProgramDivisionLabel(selectedDivision).split(":")[0] : "";
  const suggestedFileName = selectedDance
    ? selectedDanceIsReleve
      ? `${selectedDance.title} - ${academyName} - Relevé ${getOptionLabel(danceGenres, selectedDance.genre)} ${getDanceSubgenreLabel(selectedDance)}${selectedDivisionLabel ? ` - ${selectedDivisionLabel}` : ""}`
      : `${selectedDance.title} - ${academyName} - ${getOptionLabel(danceGenres, selectedDance.genre)} ${getDanceSubgenreLabel(selectedDance)} - ${getOptionLabel(selectedCategoryOptions, selectedDance.category)}${selectedDivisionLabel ? ` - ${selectedDivisionLabel}` : ""}`
    : "";
  const danceOptions = dances.map((dance) => ({
    value: dance.id,
    label: isReleveDance(dance) ? `${dance.title} · Relevé` : dance.title,
  }));

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = event.target.files?.[0] ?? null;

    setUploadError("");
    setUploadMessage("");
    setSelectedFile(null);
    setSelectedMusicDurationCheck(null);

    if (!file) {
      return;
    }

    if (!selectedDance) {
      input.value = "";
      setUploadError("Selecciona una coreografía antes de subir la música.");
      return;
    }

    if (file.size > maxMusicUploadBytes) {
      input.value = "";
      setUploadError("La canción debe pesar menos de 12 MB.");
      return;
    }

    if (!isMp3File(file)) {
      input.value = "";
      setUploadError("Solo se aceptan archivos en formato MP3.");
      return;
    }

    setIsCheckingMusicDuration(true);

    try {
      const durationSeconds = await readMusicDuration(file);
      const durationCheck = getMusicDurationCheck(selectedDance, durationSeconds);

      setSelectedMusicDurationCheck(durationCheck);

      if (durationCheck.status === "blocked") {
        input.value = "";
        setUploadError(durationCheck.message);
        return;
      }

      setSelectedFile(file);
    } catch (error) {
      input.value = "";
      setUploadError(error instanceof Error ? error.message : "No pudimos verificar la duración del archivo.");
    } finally {
      setIsCheckingMusicDuration(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!selectedDance) {
      setUploadError("Selecciona una coreografía.");
      return;
    }

    if (isSelectedVenueClosed) {
      setUploadError(musicClosureMessage);
      return;
    }

    if (!selectedFile) {
      setUploadError("Selecciona un archivo MP3.");
      return;
    }

    if (!selectedMusicDurationCheck || selectedMusicDurationCheck.status === "blocked") {
      setUploadError("Selecciona un archivo MP3 con duración válida.");
      return;
    }

    setIsUploading(true);
    setUploadError("");
    setUploadMessage("");

    try {
      const musicFile = await readMusicFileAsDataUrl(selectedFile);

      const response = await requestRegistrationApi<{ dance: RegistrationDance; musicUpload: RegistrationMusicUpload }>(
        "/api/registration/music",
        {
          body: JSON.stringify({
            danceId: selectedDance.id,
            durationSeconds: selectedMusicDurationCheck.durationSeconds,
            ...musicFile,
          }),
          method: "POST",
        },
      );

      onDanceUpdated(response.dance);
      setUploadMessage("Música subida para la coreografía seleccionada.");
      setSelectedFile(null);
      setSelectedMusicDurationCheck(null);
      setFileInputVersion((current) => current + 1);
    } catch (error) {
      setUploadError(getErrorMessage(error, "No pudimos subir la música."));
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteMusic = async () => {
    if (!selectedDance || !currentMusicUpload) {
      return;
    }

    if (isSelectedVenueClosed) {
      setUploadError(musicClosureMessage);
      return;
    }

    if (
      !confirmRegistrationDelete(
        `Eliminar musica de ${selectedDance.title}`,
        "Se quitara el archivo de musica asociado a esta coreografia.",
      )
    ) {
      return;
    }

    setIsDeletingMusic(true);
    setUploadError("");
    setUploadMessage("");

    try {
      await requestRegistrationDelete("/api/registration/music", { danceId: selectedDance.id });
      onDanceUpdated({ ...selectedDance, musicUpload: null });
      setUploadMessage("Música eliminada.");
      setSelectedFile(null);
      setSelectedMusicDurationCheck(null);
      setFileInputVersion((current) => current + 1);
    } catch (error) {
      setUploadError(getErrorMessage(error, "No pudimos eliminar la música."));
    } finally {
      setIsDeletingMusic(false);
    }
  };

  return (
    <AdminPanel className="levitate-admin-panel--music" eyebrow="Música" title="Subir música">
      <form className="levitate-admin-music-form" onSubmit={handleSubmit}>
        <AdminField icon={Music2} label="Coreografía">
          <AdminSelect
            disabled={dances.length === 0}
            id="music-dance"
            name="danceId"
            onChange={(event) => {
              setSelectedDanceId(event.target.value);
              setSelectedFile(null);
              setSelectedMusicDurationCheck(null);
              setFileInputVersion((current) => current + 1);
              setUploadMessage("");
              setUploadError("");
            }}
            options={danceOptions}
            value={selectedDanceValue}
          />
        </AdminField>

        {selectedDance ? (
          <div className="levitate-admin-music-selected">
            <span>{selectedDanceIsReleve ? `Relevé · ${getOptionLabel(danceGenres, selectedDance.genre)}` : getOptionLabel(danceGenres, selectedDance.genre)}</span>
            <strong>{selectedDance.title}</strong>
            <p>
              {selectedDanceIsReleve
                ? selectedDance.choreographers.map((choreographer) => choreographer.fullName).join(", ") || "Sin coreógrafos seleccionados"
                : selectedDance.participants.map((participant) => participant.fullName).join(", ") || "Sin participantes asignados"}
            </p>
            <small>
              {currentMusicUpload
                ? `Música actual: ${currentMusicUpload.fileName}${
                    currentMusicUpload.storageProvider === "google_drive" ? " · Google Drive" : ""
                  }`
                : `${suggestedFileName}.mp3`}
            </small>
          </div>
        ) : null}

        <label className={`levitate-admin-music-dropzone${selectedFile ? " has-file" : ""}`}>
          <Upload aria-hidden="true" size={26} />
          <strong>{selectedFile?.name || "Sube la canción en MP3"}</strong>
          <span>
            {isCheckingMusicDuration
              ? "Verificando duración del archivo..."
              : selectedFile
                ? `Archivo listo para subir · ${formatAdminFileSize(selectedFile.size)} · ${formatMusicDuration(selectedMusicDurationCheck?.durationSeconds ?? 0)}`
              : currentMusicUpload
                ? `Último archivo: ${currentMusicUpload.fileName} · ${formatAdminFileSize(currentMusicUpload.fileSize)}`
                : "Selecciona únicamente un archivo .mp3."}
          </span>
          <input
            key={fileInputVersion}
            accept=".mp3,audio/mpeg"
            disabled={!selectedDance || isSelectedVenueClosed || isUploading || isCheckingMusicDuration || isDeletingMusic}
            onChange={handleFileChange}
            type="file"
          />
        </label>

        <div className="levitate-admin-music-actions">
          <button
            className="levitate-admin-save"
            disabled={!selectedDance || isSelectedVenueClosed || !selectedFile || isUploading || isCheckingMusicDuration || isDeletingMusic || selectedMusicDurationCheck?.status === "blocked"}
            type="submit"
          >
            <Upload aria-hidden="true" size={18} />
            {isUploading ? "Subiendo música..." : "Subir música"}
          </button>
          {currentMusicUpload ? (
            <button className="levitate-admin-delete-text-action" disabled={isSelectedVenueClosed || isDeletingMusic || isUploading} onClick={handleDeleteMusic} type="button">
              <Trash2 aria-hidden="true" size={17} />
              {isDeletingMusic ? "Eliminando..." : "Eliminar música"}
            </button>
          ) : null}
        </div>

        {selectedMusicDurationCheck && selectedMusicDurationCheck.status !== "blocked" ? (
          <AdminStatusMessage
            message={selectedMusicDurationCheck.message}
            tone={selectedMusicDurationCheck.status === "warning" ? "warning" : "success"}
          />
        ) : null}
        {isSelectedVenueClosed ? <AdminStatusMessage message={musicClosureMessage} tone="warning" /> : null}
        <AdminStatusMessage message={uploadMessage} />
        <AdminStatusMessage message={uploadError} tone="error" />
        {dances.length === 0 ? <p className="levitate-admin-empty-state">Registra una coreografía para poder subir su música.</p> : null}
      </form>
    </AdminPanel>
  );
}

function FeedbackPanel({ dances }: { dances: RegistrationDance[] }) {
  return (
    <AdminPanel className="levitate-admin-panel--feedback" eyebrow="Jueceo" title="Hojas de jueceo">
      <AcademyJudgingSheetsPanel dances={dances.map((dance) => ({
        categoryLabel: getOptionLabel(danceCategories, dance.category),
        id: dance.id,
        participantNames: dance.participants.map((participant) => participant.fullName),
        title: dance.title,
      }))} />
    </AdminPanel>
  );
}

function AcademyMexicoPaymentsPanel({
  venue,
  academyName,
  participants,
}: {
  venue: AcademyVenue;
  academyName: string;
  participants: RegistrationParticipant[];
}) {
  const [selectedParticipantId, setSelectedParticipantId] = useState("");
  const [lookup, setLookup] = useState<RegistrationInscriptionLookup | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [exportMessage, setExportMessage] = useState("");
  const [exportErrorMessage, setExportErrorMessage] = useState("");
  const [isExporting, setIsExporting] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const lookupRequestIdRef = useRef(0);
  const participantOptions = useMemo(
    () =>
      [...participants]
        .sort((left, right) => left.fullName.localeCompare(right.fullName, "es"))
        .map((participant) => ({
          value: participant.id,
          label: `${participant.fullName} · ${participant.curp}`,
        })),
    [participants],
  );
  const selectedParticipant = participants.find((participant) => participant.id === selectedParticipantId) ?? null;

  useEffect(() => {
    if (!selectedParticipantId) {
      return;
    }

    if (!participants.some((participant) => participant.id === selectedParticipantId)) {
      lookupRequestIdRef.current += 1;
      setSelectedParticipantId("");
      setLookup(null);
      setErrorMessage("");
    }
  }, [participants, selectedParticipantId]);

  const fetchParticipantPaymentLookup = async (participant: RegistrationParticipant) => {
    const result = await requestRegistrationApi<RegistrationInscriptionLookup>(
      "/api/registration/inscription/lookup",
      {
        body: JSON.stringify({ curp: participant.curp, eventId: venue.eventId }),
        method: "POST",
      },
    );
    if (result.eventId !== venue.eventId || (result.order && result.order.eventId !== venue.eventId)) {
      throw new Error("No se pudo verificar la sede del pago. Actualiza el panel.");
    }
    return result;
  };

  const loadParticipantPayment = async (participant: RegistrationParticipant) => {
    const requestId = lookupRequestIdRef.current + 1;
    lookupRequestIdRef.current = requestId;
    setIsLoading(true);
    setErrorMessage("");
    setExportMessage("");
    setExportErrorMessage("");
    setLookup(null);

    try {
      const nextLookup = await fetchParticipantPaymentLookup(participant);
      if (lookupRequestIdRef.current === requestId) {
        setLookup(nextLookup);
      }
    } catch (error) {
      if (lookupRequestIdRef.current === requestId) {
        setErrorMessage(getErrorMessage(error, "No se pudo consultar el monto del participante."));
      }
    } finally {
      if (lookupRequestIdRef.current === requestId) {
        setIsLoading(false);
      }
    }
  };

  const handleParticipantChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const nextParticipantId = event.target.value;
    const nextParticipant = participants.find((participant) => participant.id === nextParticipantId) ?? null;
    setSelectedParticipantId(nextParticipantId);
    setLookup(null);
    setErrorMessage("");
    setExportMessage("");
    setExportErrorMessage("");

    if (nextParticipant) {
      void loadParticipantPayment(nextParticipant);
    }
  };

  const handleRefreshPayment = () => {
    if (selectedParticipant) {
      void loadParticipantPayment(selectedParticipant);
    }
  };

  const handleExportAcademySummary = async () => {
    if (participants.length === 0) {
      setExportErrorMessage("Registra participantes para poder exportar el resumen.");
      setExportMessage("");
      return;
    }

    setIsExporting(true);
    setExportErrorMessage("");
    setExportMessage("");

    try {
      const sortedParticipants = [...participants].sort((left, right) => left.fullName.localeCompare(right.fullName, "es"));
      const lookups: RegistrationInscriptionLookup[] = [];

      for (const participant of sortedParticipants) {
        lookups.push(await fetchParticipantPaymentLookup(participant));
      }

      const pdf = await createAcademyPaymentSummaryPdfBlob({ academyName: `${academyName} · ${venue.city} · ${venue.dates}`, lookups });
      downloadBlob(pdf, `resumen-pagos-${venue.eventId}-${toAdminFileSlug(academyName, "academia")}.pdf`);
      setExportMessage("Resumen de pagos exportado.");
    } catch (error) {
      setExportErrorMessage(getErrorMessage(error, "No se pudo exportar el resumen de pagos."));
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <AdminPanel className="levitate-admin-panel--mexico-payments" title="Pagos" eyebrow={`${venue.city} · ${venue.dates}`}>
      <div className="levitate-admin-payment-toolbar">
        <AdminField icon={Users} label="Participante">
          <AdminSelect
            disabled={participantOptions.length === 0 || isLoading || isExporting}
            id="mexico-payment-participant"
            name="participantId"
            onChange={handleParticipantChange}
            options={participantOptions}
            placeholder="Selecciona un participante"
            value={selectedParticipantId}
          />
        </AdminField>
        <div className="levitate-admin-payment-toolbar__actions">
          <button className="levitate-admin-save" disabled={isExporting || isLoading || participants.length === 0} onClick={handleExportAcademySummary} type="button">
            <Download aria-hidden="true" size={18} />
            {isExporting ? "Exportando..." : "Exportar PDF"}
          </button>
          <button className="levitate-admin-save" disabled={isLoading || isExporting || !selectedParticipant} onClick={handleRefreshPayment} type="button">
            <CreditCard aria-hidden="true" size={18} />
            {isLoading ? "Consultando..." : "Actualizar monto"}
          </button>
        </div>
      </div>

      <AdminStatusMessage message={errorMessage} tone="error" />
      <AdminStatusMessage message={exportMessage} />
      <AdminStatusMessage message={exportErrorMessage} tone="error" />

      <div className="levitate-admin-payment-list">
        {lookup ? (
          <AcademyMexicoPaymentSummaryCard lookup={lookup} />
        ) : (
          <p className="levitate-admin-empty-state">
            {participants.length === 0
              ? "Los participantes aparecerán aquí cuando los inscribas en una coreografía de esta sede."
              : "Selecciona un participante para consultar su monto final."}
          </p>
        )}
      </div>
    </AdminPanel>
  );
}

function AcademyMexicoPaymentSummaryCard({
  lookup,
}: {
  lookup: RegistrationInscriptionLookup;
}) {
  const currency = lookup.currency || lookup.lines.find((lineItem) => lineItem.currency)?.currency || "MXN";
  const paymentReference = lookup.paymentReference || lookup.reference;
  const orderStatus = lookup.order ? getInscriptionOrderStatusLabel(lookup.order.status) : "Sin orden generada";
  const paidAmount = lookup.order?.paidAmount ?? 0;

  return (
    <article className="levitate-admin-payment-card levitate-admin-payment-card--academy">
      {lookup.acquisitionClosed ? <AdminStatusMessage message="Los pagos de esta edición están cerrados. Puedes consultar tus registros." tone="warning" /> : null}
      <header>
        <div>
          <span>{paymentReference}</span>
          <h3>{lookup.participantName}</h3>
          <p>
            {lookup.curp} · {getVenueLabel(lookup.venue)}
          </p>
        </div>
        <strong>{formatAdminCurrency(lookup.subtotal, currency)}</strong>
      </header>

      <dl>
        <div>
          <dt>Monto final</dt>
          <dd>{formatAdminCurrency(lookup.subtotal, currency)}</dd>
        </div>
        <div>
          <dt>Estado</dt>
          <dd>{orderStatus}</dd>
        </div>
        <div>
          <dt>Coreografías</dt>
          <dd>{lookup.lines.length}</dd>
        </div>
        <div>
          <dt>Pagado</dt>
          <dd>{formatAdminCurrency(paidAmount, currency)}</dd>
        </div>
      </dl>

      {lookup.lines.length > 0 ? (
        <div className="levitate-admin-payment-lines" aria-label="Coreografías incluidas">
          {lookup.lines.map((lineItem, index) => {
            const lineCurrency = lineItem.currency || currency;
            const baseAmount = lineItem.baseAmount ?? lineItem.amount;
            const hasDiscount = Boolean(lineItem.discountAmount);

            return (
              <div className="levitate-admin-payment-line" key={`${lineItem.id || lookup.curp}-${index}`}>
                <span>{lineItem.pricingPosition ?? index + 1}</span>
                <div>
                  <strong>{getRegistrationLineTitle(lineItem)}</strong>
                  <small>{getRegistrationLineMeta(lineItem)}</small>
                  {lineItem.isCourtesy ? <em>Cortesía Levitate</em> : hasDiscount ? <em>Descuento aplicado</em> : null}
                </div>
                <b>
                  {hasDiscount ? <del>{formatAdminCurrency(baseAmount, lineCurrency)}</del> : null}
                  {lineItem.isCourtesy ? "Cortesía" : formatAdminCurrency(lineItem.amount, lineCurrency)}
                </b>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="levitate-admin-empty-state">No hay conceptos pendientes para este participante.</p>
      )}
    </article>
  );
}

function AcademyInternationalPaymentsPanel({
  readOnly,
  venue,
  orders,
  participants,
  onOrderUpdated,
}: {
  readOnly: boolean;
  venue: AcademyVenue;
  orders: RegistrationInscriptionOrder[];
  participants: RegistrationParticipant[];
  onOrderUpdated: (order: RegistrationInscriptionOrder) => void;
}) {
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSyncing, setIsSyncing] = useState(false);
  const [selectedParticipantId, setSelectedParticipantId] = useState(participants[0]?.id ?? "");
  const participantOptions = useMemo(
    () =>
      [...participants]
        .sort((left, right) => left.fullName.localeCompare(right.fullName, "es"))
        .map((participant) => ({
          value: participant.id,
          label: `${participant.fullName} · ${participant.curp}`,
        })),
    [participants],
  );
  const selectedParticipant = participants.find((participant) => participant.id === selectedParticipantId) ?? null;
  const selectedParticipantDocumentKey = selectedParticipant?.curp.trim().toUpperCase() ?? "";
  const registrationOrders = orders
    .filter(
      (order) =>
        getAdminOrderType(order) === "registration" &&
        Boolean(selectedParticipantDocumentKey) &&
        order.curp.trim().toUpperCase() === selectedParticipantDocumentKey,
    )
    .sort((left, right) => left.participantName.localeCompare(right.participantName, "es"));

  useEffect(() => {
    if (participants.length === 0) {
      setSelectedParticipantId("");
      return;
    }

    if (!participants.some((participant) => participant.id === selectedParticipantId)) {
      setSelectedParticipantId(participants[0]?.id ?? "");
    }
  }, [participants, selectedParticipantId]);

  const handleSyncOrder = async () => {
    if (!selectedParticipant) {
      setErrorMessage("Selecciona un participante para generar su orden.");
      return;
    }

    setIsSyncing(true);
    setStatusMessage("");
    setErrorMessage("");

    try {
      const lookup = await requestRegistrationApi<RegistrationInscriptionLookup>(
        "/api/registration/inscription/lookup",
        {
          body: JSON.stringify({ curp: selectedParticipant.curp, eventId: venue.eventId }),
          method: "POST",
        },
      );
      if (lookup.eventId !== venue.eventId) {
        throw new Error("No se pudo verificar la sede del pago. Actualiza el panel.");
      }
      if (lookup.acquisitionClosed) {
        setStatusMessage("Los pagos de esta edición están cerrados. Puedes consultar tus registros.");
        return;
      }
      const response = await requestRegistrationApi<{ order: RegistrationInscriptionOrder | null }>(
        "/api/registration/inscription/order",
        {
          body: JSON.stringify({ curp: selectedParticipant.curp, eventId: venue.eventId }),
          method: "POST",
        },
      );

      if (!response.order) {
        setStatusMessage(`No hay coreografías cobrables para ${selectedParticipant.fullName}.`);
        return;
      }

      if (response.order.eventId !== venue.eventId) {
        throw new Error("No se pudo verificar la sede del pago. Actualiza el panel.");
      }
      onOrderUpdated(response.order);
      setStatusMessage(`Se generó la orden de pago para ${selectedParticipant.fullName}.`);
    } catch (error) {
      setErrorMessage(getErrorMessage(error, "No se pudo generar el pago."));
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <AdminPanel className="levitate-admin-panel--international-payments" title="Pagos internacionales" eyebrow={`${venue.city} · ${venue.dates}`}>
      <div className="levitate-admin-payment-toolbar">
        <AdminField icon={Users} label="Participante">
          <AdminSelect
            disabled={participantOptions.length === 0}
            id="international-payment-participant"
            name="participantId"
            onChange={(event) => {
              setSelectedParticipantId(event.target.value);
              setStatusMessage("");
              setErrorMessage("");
            }}
            options={participantOptions}
            value={selectedParticipantId}
          />
        </AdminField>
        <button
          className="levitate-admin-save"
          disabled={isSyncing || !selectedParticipant || readOnly}
          onClick={handleSyncOrder}
          type="button"
        >
          <CreditCard aria-hidden="true" size={18} />
          {isSyncing ? "Actualizando..." : "Generar / actualizar pago"}
        </button>
      </div>

      <AdminStatusMessage message={statusMessage} />
      <AdminStatusMessage message={errorMessage} tone="error" />

      <div className="levitate-admin-payment-list">
        {registrationOrders.length > 0 ? (
          registrationOrders.map((order) => (
            <AcademyInternationalPaymentCard key={order.id} order={order} />
          ))
        ) : (
          <p className="levitate-admin-empty-state">
            {participants.length === 0
              ? "Los participantes aparecerán aquí cuando los inscribas en una coreografía de esta sede."
              : "Genera el pago para ver la orden de este participante."}
          </p>
        )}
      </div>
    </AdminPanel>
  );
}

function AcademyInternationalPaymentCard({
  order,
}: {
  order: RegistrationInscriptionOrder;
}) {
  const currency = getRegistrationOrderCurrency(order);
  const lineItems = order.lineItems ?? [];

  return (
    <article className="levitate-admin-payment-card levitate-admin-payment-card--academy">
      <header>
        <div>
          <span>{getRegistrationInscriptionPaymentReference(order)}</span>
          <h3>{order.participantName}</h3>
          <p>
            {order.curp} · {getVenueLabel(order.venue)}
          </p>
        </div>
        <strong>{formatAdminCurrency(order.amount, currency)}</strong>
      </header>

      <dl>
        <div>
          <dt>Estado</dt>
          <dd>{getInscriptionOrderStatusLabel(order.status)}</dd>
        </div>
        <div>
          <dt>Moneda</dt>
          <dd>{currency}</dd>
        </div>
        <div>
          <dt>Pagado</dt>
          <dd>{formatAdminCurrency(order.paidAmount, currency)}</dd>
        </div>
      </dl>

      {lineItems.length > 0 ? (
        <div className="levitate-admin-payment-lines" aria-label="Coreografías incluidas">
          {lineItems.map((lineItem, index) => {
            const lineCurrency = lineItem.currency || currency;
            const baseAmount = lineItem.baseAmount ?? lineItem.amount;
            const hasDiscount = Boolean(lineItem.discountAmount);

            return (
              <div className="levitate-admin-payment-line" key={`${order.id}-${lineItem.id || index}`}>
                <span>{lineItem.pricingPosition ?? index + 1}</span>
                <div>
                  <strong>{getRegistrationLineTitle(lineItem)}</strong>
                  <small>{getRegistrationLineMeta(lineItem)}</small>
                  {lineItem.isCourtesy ? <em>Cortesía Levitate</em> : hasDiscount ? <em>Descuento aplicado</em> : null}
                </div>
                <b>
                  {hasDiscount ? <del>{formatAdminCurrency(baseAmount, lineCurrency)}</del> : null}
                  {lineItem.isCourtesy ? "Cortesía" : formatAdminCurrency(lineItem.amount, lineCurrency)}
                </b>
              </div>
            );
          })}
        </div>
      ) : null}
    </article>
  );
}

function InscriptionOrdersPanel({
  emptyMessage = "Todavía no hay órdenes. Se crean cuando una familia consulta una CURP y presiona pagar inscripción.",
  orders,
}: {
  emptyMessage?: string;
  orders: RegistrationInscriptionOrder[];
}) {
  return (
    <AdminPanel title="Pagos de inscripción" eyebrow="Consulta">
      <div className="levitate-admin-payment-list">
        {orders.length > 0 ? (
          orders.map((order) => <InscriptionOrderCard key={order.id} order={order} />)
        ) : (
          <p className="levitate-admin-empty-state">{emptyMessage}</p>
        )}
      </div>
    </AdminPanel>
  );
}

function InscriptionOrderCard({
  order,
}: {
  order: RegistrationInscriptionOrder;
}) {
  const [errorMessage, setErrorMessage] = useState("");

  const handleOpenProof = () => {
    if (!order.proof) {
      return;
    }

    setErrorMessage("");
    void openPaymentProofPdfInNewWindow(order.proof, `Comprobante ${getRegistrationInscriptionPaymentReference(order)}`).catch((error) => {
      setErrorMessage(getErrorMessage(error, "No se pudo abrir el comprobante como PDF."));
    });
  };

  return (
    <article className="levitate-admin-payment-card">
      <header>
        <div>
          <span>{getRegistrationInscriptionPaymentReference(order)}</span>
          <h3>{order.participantName}</h3>
          <p>
            {order.curp} · {getVenueLabel(order.venue)}
          </p>
        </div>
        <strong>{formatAdminCurrency(order.amount, getRegistrationOrderCurrency(order))}</strong>
      </header>

      <dl>
        <div>
          <dt>Academia</dt>
          <dd>{order.academyName}</dd>
        </div>
        <div>
          <dt>Estado actual</dt>
          <dd>{getInscriptionOrderStatusLabel(order.status)}</dd>
        </div>
        <div>
          <dt>Pagado</dt>
          <dd>{formatAdminCurrency(order.paidAmount, getRegistrationOrderCurrency(order))}</dd>
        </div>
        <div>
          <dt>Comprobante</dt>
          <dd>{order.proof ? "Recibido" : "Pendiente"}</dd>
        </div>
      </dl>

      {order.proof ? (
        <div className="levitate-admin-payment-proof">
          <div>
            <span>Comprobante</span>
            <strong>{order.proof.fileName}</strong>
            <p>
              {formatMexicoCityDate(order.proof.uploadedAt)} · {formatAdminFileSize(order.proof.fileSize)}
            </p>
          </div>
          <button onClick={handleOpenProof} type="button">
            Ver comprobante
          </button>
        </div>
      ) : null}

      <div className="levitate-admin-form__wide-block">
        <AdminStatusMessage message={errorMessage} tone="error" />
      </div>
    </article>
  );
}

export function LevitateAdminAccessBoundary({
  children,
}: {
  children: (access: { session: RegistrationSession | null; message: string }) => ReactNode;
}) {
  const [access, setAccess] = useState<{
    session: RegistrationSession | null;
    message: string;
  } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let live = true;
    requestRegistrationApi<RegistrationSession>("/api/registration/me", { signal: controller.signal })
      .then((session) => {
        if (!live) return;
        if (session.user.role === "judging_admin" || session.user.role === "judging_viewer") {
          window.location.replace(getRegistrationHomePath(session.user.role));
          return;
        }
        setAccess({ session, message: "" });
      })
      .catch((error: unknown) => {
        if (!live) return;
        setAccess({
          session: null,
          message: isUnauthorizedRegistrationError(error) ? "" : getErrorMessage(error, "No se pudo validar el acceso admin."),
        });
      });
    return () => {
      live = false;
      controller.abort();
    };
  }, []);

  if (!access) return <LoadingRegistrationScreen />;
  return children(access);
}

export function LevitateRegistrationAdminPaymentsRoute({
  initialSection = "payments",
}: {
  initialSection?: RegistrationAdminDashboardSection;
} = {}) {
  return (
    <LevitateAdminAccessBoundary>
      {(access) => <RegistrationAdminPaymentsWorkspace initialSection={initialSection} initialSession={access.session} initialAuthMessage={access.message} />}
    </LevitateAdminAccessBoundary>
  );
}

function RegistrationAdminPaymentsWorkspace({
  initialSection,
  initialSession,
  initialAuthMessage,
}: {
  initialSection: RegistrationAdminDashboardSection;
  initialSession: RegistrationSession | null;
  initialAuthMessage: string;
}) {
  const [adminSession, setAdminSession] = useState<RegistrationSession | null>(
    initialSession?.user.role === "admin" ? initialSession : null,
  );
  const [activeSection, setActiveSection] = useState<RegistrationAdminDashboardSection>(initialSection);
  const [isAdminMenuOpen, setIsAdminMenuOpen] = useState(false);
  const adminMenuToggleRef = useRef<HTMLButtonElement>(null);
  const adminSidebarRef = useRef<HTMLElement>(null);
  const [activeEvent, setActiveEvent] = useState(adminEventFromLocation);
  const [unassigned, setUnassigned] = useState(() => new URLSearchParams(window.location.search).get("directorio") === "sin-sede");
  const isDirectory = directorySections.includes(activeSection);
  const withoutEvent = isDirectory && unassigned;
  const directoryKey = withoutEvent ? "sin-sede" : activeEvent.eventId;
  const isShopSection = activeSection === "shop";
  const isOrderSection = activeSection === "payments" || isShopSection;
  const [allOrders, setOrders] = useState<RegistrationInscriptionOrder[]>([]);
  const [allAcademies, setAdminAcademies] = useState<RegistrationAdminAcademy[]>([]);
  const [allChoreographers, setAdminChoreographers] = useState<RegistrationAdminChoreographer[]>([]);
  const [allParticipants, setAdminParticipants] = useState<RegistrationAdminParticipant[]>([]);
  const [allDances, setProgramDances] = useState<RegistrationAdminDance[]>([]);
  const { orders, academies: adminAcademies, participants: eventParticipants, choreographers: adminChoreographers, dances: programDances } = useMemo(
    () => getAdminEventRecords(withoutEvent ? null : activeEvent, {
      orders: allOrders, academies: allAcademies, choreographers: allChoreographers,
      participants: allParticipants, dances: allDances,
    }),
    [activeEvent, withoutEvent, allOrders, allAcademies, allParticipants, allChoreographers, allDances],
  );
  const adminParticipants = useMemo(
    () => withoutEvent ? eventParticipants : eventParticipants.map((person) => getParticipantClassificationForVenue(person, activeEvent.value)),
    [eventParticipants, activeEvent, withoutEvent],
  );
  const [totals, setTotals] = useState<RegistrationAdminOrderTotals | null>(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [purchaseTypeFilter, setPurchaseTypeFilter] = useState("all");
  const [registrationQuery, setRegistrationQuery] = useState("");
  const [registrationAcademyFilter, setRegistrationAcademyFilter] = useState("all");
  const [registrationDivisionFilter, setRegistrationDivisionFilter] = useState("all");
  const [registrationPaymentStatusFilter, setRegistrationPaymentStatusFilter] = useState("all");
  const [registrationPaymentProgressFilter, setRegistrationPaymentProgressFilter] = useState("all");
  const [registrationTicketRequirementFilter, setRegistrationTicketRequirementFilter] = useState("all");
  const [registrationDisciplineFilter, setRegistrationDisciplineFilter] = useState("all");
  const [choreographerQuery, setChoreographerQuery] = useState("");
  const [choreographerAcademyFilter, setChoreographerAcademyFilter] = useState("all");
  const [choreographerShirtFilter, setChoreographerShirtFilter] = useState("all");
  const [choreographerActivityFilter, setChoreographerActivityFilter] = useState("all");
  const [choreographerSort, setChoreographerSort] = useState<RegistrationChoreographerDirectorySort>("recent");
  const [academyQuery, setAcademyQuery] = useState("");
  const [academyStatusFilter, setAcademyStatusFilter] = useState("all");
  const [academySort, setAcademySort] = useState<RegistrationAcademyDirectorySort>("recent");
  const [ticketQuery, setTicketQuery] = useState("");
  const [ticketStatusFilter, setTicketStatusFilter] = useState("all");
  const [mediaQuery, setMediaQuery] = useState("");
  const [mediaStatusFilter, setMediaStatusFilter] = useState("all");
  const [dashboardDateRange, setDashboardDateRange] = useState<RegistrationDashboardDateRangeId>("season");
  const [dashboardCustomStartDate, setDashboardCustomStartDate] = useState(() => getDashboardDateInputValue(addDashboardDays(new Date(), -29)));
  const [dashboardCustomEndDate, setDashboardCustomEndDate] = useState(() => getDashboardDateInputValue(new Date()));
  const [dashboardVenueMetric] = useState<RegistrationDashboardVenueMetric>("participants");
  const [adminLastUpdatedAt, setAdminLastUpdatedAt] = useState("");
  const [workshopsRefreshKey, setWorkshopsRefreshKey] = useState(0);
  const [scoresRefreshKey, setScoresRefreshKey] = useState(0);
  const [selectedOrderId, setSelectedOrderId] = useState("");
  const [selectedAcademyId, setSelectedAcademyId] = useState("");
  const [selectedParticipantId, setSelectedParticipantId] = useState("");
  const [selectedChoreographerId, setSelectedChoreographerId] = useState("");
  const [focusedDanceId, setFocusedDanceId] = useState("");
  const [academyProfileTab, setAcademyProfileTab] = useState<RegistrationAcademyProfileTab>("overview");
  const [adminAuthMessage, setAdminAuthMessage] = useState(
    initialAuthMessage || (initialSession && initialSession.user.role !== "admin" ? "Este usuario no tiene acceso al panel admin." : ""),
  );
  const [adminError, setAdminError] = useState("");
  const [adminLoadErrors, setAdminLoadErrors] = useState({ orders: "", participants: "", program: "" });
  const adminDataError = Object.values(adminLoadErrors).filter(Boolean).join(" ");
  const [isOrdersLoading, setIsLoading] = useState(false);
  const [isParticipantsLoading, setIsParticipantsLoading] = useState(false);
  const [isProgramLoading, setIsProgramLoading] = useState(false);
  const adminLoadRequestIds = useRef({ orders: 0, participants: 0, program: 0 });
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [deletingAdminEntityKey, setDeletingAdminEntityKey] = useState("");
  const lastLoaded = useRef({ orders: 0, participants: 0, program: 0 });
  const inFlight = useRef({ orders: false, participants: false, program: false });
  const [paymentDetail, setPaymentDetail] = useState<RegistrationInscriptionOrder | null>(null);
  const [isPaymentDetailLoading, setIsPaymentDetailLoading] = useState(false);
  const paymentDetailRequest = useRef(0);
  const [isExportingPayments, setIsExportingPayments] = useState(false);
  const purchaseType = isShopSection ? "shop" : purchaseTypeFilter;
  const paymentPage = useAdminOrderPage<RegistrationInscriptionOrder>({
    enabled: adminSession?.user.role === "admin" && isOrderSection,
    filters: { query, status: statusFilter, venue: "all", purchaseType, eventId: activeEvent.eventId, totalsPurchaseType: isShopSection ? "shop" : undefined },
    request: requestRegistrationApi,
    onTotals: setTotals,
  });
  const isLoading = isOrdersLoading || paymentPage.isLoading;
  const ticketSalesSummary = useAdminTicketSales({
    eventId: activeEvent.eventId,
    enabled: adminSession?.user.role === "admin" && (activeSection === "dashboard" || activeSection === "tickets"),
    request: requestRegistrationApi,
  });
  const visibleUpdatedAt = isOrderSection ? paymentPage.updatedAt : adminLastUpdatedAt;

  const clearAdminSelection = useCallback(() => {
    paymentDetailRequest.current += 1;
    setIsPaymentDetailLoading(false);
    setPaymentDetail(null);
    setSelectedOrderId("");
    setSelectedAcademyId("");
    setSelectedParticipantId("");
    setSelectedChoreographerId("");
    setFocusedDanceId("");
    setIsAdminMenuOpen(false);
    setAdminError("");
    setTotals(null);
  }, []);

  const changeAdminEvent = useCallback((event: AcademyVenue, showUnassigned = false) => {
    setUnassigned(showUnassigned);
    clearAdminSelection();
    setActiveEvent(event);
    setQuery("");
    setStatusFilter("all");
    setPurchaseTypeFilter("all");
    setTicketQuery("");
    setTicketStatusFilter("all");
    setMediaQuery("");
    setMediaStatusFilter("all");
    setRegistrationQuery("");
    setRegistrationAcademyFilter("all");
    setRegistrationDivisionFilter("all");
    setRegistrationPaymentStatusFilter("all");
    setRegistrationPaymentProgressFilter("all");
    setRegistrationTicketRequirementFilter("all");
    setRegistrationDisciplineFilter("all");
    setChoreographerQuery("");
    setChoreographerAcademyFilter("all");
    setChoreographerShirtFilter("all");
    setChoreographerActivityFilter("all");
    setAcademyQuery("");
    setAcademyStatusFilter("all");
    setDashboardDateRange("season");
  }, [clearAdminSelection]);

  const selectAdminEvent = (event: AcademyVenue | null) => {
    if (event ? !withoutEvent && event.eventId === activeEvent.eventId : withoutEvent) return;
    const next = event ?? activeEvent;
    const params = new URLSearchParams({ sede: next.eventId });
    if (!event) params.set("directorio", "sin-sede");
    window.history.pushState(null, "", adminSectionPaths[activeSection] + "?" + params);
    changeAdminEvent(next, !event);
  };

  useEffect(() => {
    const onPopState = () => {
      const section = getAdminSectionFromPath(window.location.pathname);
      if (!section) return;
      setActiveSection(section);
      changeAdminEvent(adminEventFromLocation(), new URLSearchParams(window.location.search).get("directorio") === "sin-sede");
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [changeAdminEvent]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 981px)");
    const closeOnDesktop = () => { if (desktop.matches) setIsAdminMenuOpen(false); };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  useEffect(() => {
    if (!isAdminMenuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    adminSidebarRef.current?.querySelector<HTMLButtonElement>("button")?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsAdminMenuOpen(false);
      if (event.key !== "Tab") return;
      const buttons = Array.from(adminSidebarRef.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? []);
      const first = buttons[0];
      const last = buttons.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      adminMenuToggleRef.current?.focus();
    };
  }, [isAdminMenuOpen]);

  const handleAdminAuthenticated = useCallback((nextSession: RegistrationSession | RegistrationBootstrap) => {
    if (nextSession.user.role === "judging_admin" || nextSession.user.role === "judging_viewer") {
      window.location.replace(getRegistrationHomePath(nextSession.user.role));
      return;
    }
    if (nextSession.user.role !== "admin") {
      setAdminSession(null);
      setAdminAuthMessage("Este usuario no tiene acceso al panel admin.");
      return;
    }

    setAdminSession({
      user: nextSession.user,
      academy: nextSession.academy,
    });
    setAdminAuthMessage("");
  }, []);

  const loadAdminOrders = useCallback(async (force = false) => {
    if (adminSession?.user.role !== "admin") {
      return;
    }

    if (inFlight.current.orders || (!force && Date.now() - lastLoaded.current.orders < 60000)) return;
    inFlight.current.orders = true;
    const requestId = ++adminLoadRequestIds.current.orders;
    setIsLoading(true);
    setAdminLoadErrors((current) => ({ ...current, orders: "" }));

    try {
      const payload = await requestRegistrationApi<RegistrationAdminOrdersPayload>("/api/registration/admin/inscription-orders");
      if (requestId !== adminLoadRequestIds.current.orders) return;
      lastLoaded.current.orders = Date.now();
      setOrders(payload.orders);
      setAdminLastUpdatedAt(new Date().toISOString());
    } catch (error) {
      if (requestId !== adminLoadRequestIds.current.orders) return;
      setAdminLoadErrors((current) => ({ ...current, orders: getErrorMessage(error, "No se pudo cargar el panel de inscripciones.") }));
    } finally {
      inFlight.current.orders = false;
      if (requestId === adminLoadRequestIds.current.orders) setIsLoading(false);
    }
  }, [adminSession?.user.role]);

  const loadAdminParticipants = useCallback(async (force = false) => {
    if (adminSession?.user.role !== "admin") {
      return;
    }

    if (inFlight.current.participants || (!force && Date.now() - lastLoaded.current.participants < 60000)) return;
    inFlight.current.participants = true;
    const requestId = ++adminLoadRequestIds.current.participants;
    setIsParticipantsLoading(true);
    setAdminLoadErrors((current) => ({ ...current, participants: "" }));

    try {
      const payload = await requestRegistrationApi<RegistrationAdminParticipantsPayload>("/api/registration/admin/participants");
      if (requestId !== adminLoadRequestIds.current.participants) return;
      lastLoaded.current.participants = Date.now();
      setAdminAcademies(payload.academies ?? []);
      setAdminChoreographers(payload.choreographers ?? []);
      setAdminParticipants(payload.participants);
      setAdminLastUpdatedAt(new Date().toISOString());
    } catch (error) {
      if (requestId !== adminLoadRequestIds.current.participants) return;
      setAdminLoadErrors((current) => ({ ...current, participants: getErrorMessage(error, "No se pudieron cargar los participantes.") }));
    } finally {
      inFlight.current.participants = false;
      if (requestId === adminLoadRequestIds.current.participants) setIsParticipantsLoading(false);
    }
  }, [adminSession?.user.role]);

  const loadAdminProgram = useCallback(async (force = false) => {
    if (adminSession?.user.role !== "admin") {
      return;
    }

    if (inFlight.current.program || (!force && Date.now() - lastLoaded.current.program < 60000)) return;
    inFlight.current.program = true;
    const requestId = ++adminLoadRequestIds.current.program;
    setIsProgramLoading(true);
    setAdminLoadErrors((current) => ({ ...current, program: "" }));

    try {
      const payload = await requestRegistrationApi<RegistrationAdminProgramPayload>("/api/registration/admin/program");
      if (requestId !== adminLoadRequestIds.current.program) return;
      lastLoaded.current.program = Date.now();
      setProgramDances(payload.dances);
      setAdminLastUpdatedAt(new Date().toISOString());
    } catch (error) {
      if (requestId !== adminLoadRequestIds.current.program) return;
      setAdminLoadErrors((current) => ({ ...current, program: getErrorMessage(error, "No se pudo cargar el programa.") }));
    } finally {
      inFlight.current.program = false;
      if (requestId === adminLoadRequestIds.current.program) setIsProgramLoading(false);
    }
  }, [adminSession?.user.role]);

  useEffect(() => {
    if (adminSession?.user.role !== "admin" || isOrderSection || activeSection === "workshops" || activeSection === "scores" || activeSection === "releveVoting") return;
    if (activeSection === "program") {
      void loadAdminProgram();
    } else if (activeSection === "tickets") {
      void loadAdminOrders();
    } else if (activeSection === "media") {
      void loadAdminOrders();
      void loadAdminProgram();
    } else {
      void loadAdminOrders();
      void loadAdminParticipants();
      void loadAdminProgram();
    }
    // Fetch when entering a view. The visible Refresh action is the only
    // repeated refresh; idle/background tabs do not read the database.
  }, [activeSection, isOrderSection, adminSession?.user.role, loadAdminOrders, loadAdminParticipants, loadAdminProgram]);

  useEffect(() => {
    if (!selectedOrderId && !selectedAcademyId && !selectedParticipantId && !selectedChoreographerId) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedOrderId("");
        setSelectedAcademyId("");
        setSelectedParticipantId("");
        setSelectedChoreographerId("");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedAcademyId, selectedChoreographerId, selectedOrderId, selectedParticipantId]);

  const paymentsPagination = paymentPage.pagination;
  const visibleOrders = paymentPage.orders;

  const registrationAcademyOptions = useMemo(() => {
    const optionMap = new Map<string, string>();

    for (const academy of adminAcademies) {
      optionMap.set(academy.id, academy.name);
    }

    for (const participant of adminParticipants) {
      optionMap.set(participant.academyId, participant.academyName);
    }

    return Array.from(optionMap.entries())
      .map(([value, label]) => ({ label, value }))
      .sort((left, right) => left.label.localeCompare(right.label, "es"));
  }, [adminAcademies, adminParticipants]);
  const choreographerAcademyOptions = useMemo(() => {
    const optionMap = new Map<string, string>();

    for (const academy of adminAcademies) {
      optionMap.set(academy.id, academy.name);
    }

    for (const choreographer of adminChoreographers) {
      optionMap.set(choreographer.academyId, choreographer.academyName);
    }

    return Array.from(optionMap.entries())
      .map(([value, label]) => ({ label, value }))
      .sort((left, right) => left.label.localeCompare(right.label, "es"));
  }, [adminAcademies, adminChoreographers]);
  const participantOperationalRows = useMemo(
    () => getParticipantOperationalRows(adminParticipants, orders, programDances),
    [adminParticipants, orders, programDances],
  );
  const registrationDisciplineOptions = useMemo(() => {
    const optionMap = new Map<string, string>();

    for (const row of participantOperationalRows) {
      optionMap.set(row.disciplineKey, row.discipline);
    }

    return Array.from(optionMap.entries())
      .map(([value, label]) => ({ label, value }))
      .sort((left, right) => left.label.localeCompare(right.label, "es"));
  }, [participantOperationalRows]);
  const filteredAdminParticipantRows = useMemo(() => {
    const normalizedQuery = normalizeDirectoryText(registrationQuery);

    return participantOperationalRows.filter((row) => {
      const matchesAcademy = registrationAcademyFilter === "all" || row.participant.academyId === registrationAcademyFilter;
      const matchesDivision = registrationDivisionFilter === "all" || row.participant.division === registrationDivisionFilter;
      const matchesDiscipline = registrationDisciplineFilter === "all" || row.disciplineKey === registrationDisciplineFilter;
      const matchesStatus =
        registrationPaymentStatusFilter === "all" ||
        row.status === registrationPaymentStatusFilter ||
        (registrationPaymentStatusFilter === "paid" && row.status === "registered") ||
        (registrationPaymentStatusFilter === "requires_payment" && row.paymentPercent < PARTICIPANT_REGISTRATION_PAYMENT_MINIMUM_PERCENT) ||
        (registrationPaymentStatusFilter === "requires_tickets" && row.confirmedTicketCount < TICKET_BLOCK_MINIMUM) ||
        (registrationPaymentStatusFilter === "requires_both" &&
          row.paymentPercent < PARTICIPANT_REGISTRATION_PAYMENT_MINIMUM_PERCENT &&
          row.confirmedTicketCount < TICKET_BLOCK_MINIMUM);
      const matchesPaymentProgress =
        registrationPaymentProgressFilter === "all" ||
        (registrationPaymentProgressFilter === "minimum_met" && row.paymentPercent >= PARTICIPANT_REGISTRATION_PAYMENT_MINIMUM_PERCENT) ||
        (registrationPaymentProgressFilter === "below_minimum" && row.paymentPercent < PARTICIPANT_REGISTRATION_PAYMENT_MINIMUM_PERCENT) ||
        (registrationPaymentProgressFilter === "complete" && row.paymentPercent >= 100) ||
        (registrationPaymentProgressFilter === "none" && row.paymentPercent === 0);
      const matchesTickets =
        registrationTicketRequirementFilter === "all" ||
        (registrationTicketRequirementFilter === "complete" && row.confirmedTicketCount >= TICKET_BLOCK_MINIMUM) ||
        (registrationTicketRequirementFilter === "partial" && row.confirmedTicketCount > 0 && row.confirmedTicketCount < TICKET_BLOCK_MINIMUM) ||
        (registrationTicketRequirementFilter === "none" && row.confirmedTicketCount === 0);
      const matchesQuery =
        !normalizedQuery ||
        [
          row.participant.fullName,
          row.participant.curp,
          row.participant.academyName,
          row.discipline,
          getProgramDivisionLabel(row.participant.division),
          getParticipantOperationalStatusLabel(row.status),
          row.statusDetail,
        ]
          .map(normalizeDirectoryText)
          .join(" ")
          .includes(normalizedQuery);

      return matchesAcademy && matchesDivision && matchesDiscipline && matchesStatus && matchesPaymentProgress && matchesTickets && matchesQuery;
    });
  }, [
    participantOperationalRows,
    registrationAcademyFilter,
    registrationDisciplineFilter,
    registrationDivisionFilter,
    registrationPaymentProgressFilter,
    registrationPaymentStatusFilter,
    registrationQuery,
    registrationTicketRequirementFilter,
  ]);
  const filteredAdminChoreographers = useMemo(() => {
    const normalizedQuery = normalizeDirectoryText(choreographerQuery);

    return adminChoreographers
      .filter((choreographer) => {
        const matchesAcademy = choreographerAcademyFilter === "all" || choreographer.academyId === choreographerAcademyFilter;
        const matchesShirt = choreographerShirtFilter === "all" || choreographer.shirtSize === choreographerShirtFilter;
        const matchesActivity =
          choreographerActivityFilter === "all" ||
          (choreographerActivityFilter === "with_dances" && choreographer.danceCount > 0) ||
          (choreographerActivityFilter === "without_dances" && choreographer.danceCount === 0) ||
          (choreographerActivityFilter === "releve" && choreographer.isReleveTeacher) ||
          (choreographerActivityFilter === "without_contact" && !choreographer.email && !choreographer.phone);
        const matchesQuery =
          !normalizedQuery ||
          [
            choreographer.fullName,
            choreographer.academyName,
            choreographer.email ?? "",
            choreographer.phone ?? "",
            getOptionLabel(shirtSizes, choreographer.shirtSize),
            choreographer.isReleveTeacher ? "Maestro Relevé" : "",
            choreographer.latestDanceTitle ?? "",
          ]
            .map(normalizeDirectoryText)
            .join(" ")
            .includes(normalizedQuery);

        return matchesAcademy && matchesShirt && matchesActivity && matchesQuery;
      })
      .sort((left, right) => {
        if (choreographerSort === "name") {
          return left.fullName.localeCompare(right.fullName, "es");
        }

        if (choreographerSort === "academy") {
          return left.academyName.localeCompare(right.academyName, "es") || left.fullName.localeCompare(right.fullName, "es");
        }

        if (choreographerSort === "dances") {
          return right.danceCount - left.danceCount || left.fullName.localeCompare(right.fullName, "es");
        }

        return Date.parse(right.latestDanceAt ?? right.createdAt) - Date.parse(left.latestDanceAt ?? left.createdAt);
      });
  }, [
    adminChoreographers,
    choreographerAcademyFilter,
    choreographerActivityFilter,
    choreographerQuery,
    choreographerShirtFilter,
    choreographerSort,
  ]);
  const ticketRows = useMemo(() => getTicketDashboardRows(orders), [orders]);
  const normalizedTicketQuery = ticketQuery.trim().toLowerCase();
  const filteredTicketRows = useMemo(() => {
    return ticketRows.filter((row) => {
      const matchesStatus =
        ticketStatusFilter === "all" ||
        (ticketStatusFilter === "block-ready" && isTicketBlockReady(row)) ||
        (ticketStatusFilter === "paid" && row.paidTickets > 0) ||
        (ticketStatusFilter === "pending" && row.pendingTickets > 0) ||
        (ticketStatusFilter === "rejected" && row.rejectedTickets > 0) ||
        (ticketStatusFilter === "used" && row.usedTickets > 0);
      const matchesQuery =
        !normalizedTicketQuery ||
        [
          row.participantName,
          row.curp,
          row.academyName,
          row.venue,
          ...row.orders.flatMap((order) => [order.reference, order.id]),
        ]
          .join(" ")
          .toLowerCase()
          .includes(normalizedTicketQuery);

      return matchesStatus && matchesQuery;
    });
  }, [ticketRows, normalizedTicketQuery, ticketStatusFilter]);
  const ticketsPagination = useAdminPagination(filteredTicketRows, JSON.stringify([ticketQuery, activeEvent.eventId, ticketStatusFilter]));
  const visibleTicketRows = ticketsPagination.visibleItems;
  const ticketTotals = useMemo(() => getTicketDashboardTotals(filteredTicketRows), [filteredTicketRows]);
  const mediaOrders = useMemo(
    () => orders.filter((order) => getAdminOrderType(order) === "shop" && getOrderMediaLineItems(order).length > 0),
    [orders],
  );
  const filteredMediaOrders = useMemo(() => {
    const normalizedQuery = mediaQuery.trim().toLowerCase();

    return mediaOrders.filter((order) => {
      const matchesStatus = mediaStatusFilter === "all" || order.status === mediaStatusFilter;
      const matchesQuery =
        !normalizedQuery ||
        [
          getRegistrationInscriptionPaymentReference(order),
          order.reference,
          order.curp,
          order.participantName,
          order.buyerName ?? "",
          order.buyerEmail ?? "",
          order.academyName,
          order.buyerPhone ?? "",
          order.venue,
          getOrderMediaConcept(order),
          getOrderMediaChoreographyLabel(order),
          getOrderMediaBlockLabel(order, programDances),
        ]
          .join(" ")
          .toLowerCase()
          .includes(normalizedQuery);

      return matchesStatus && matchesQuery;
    });
  }, [mediaOrders, mediaQuery, mediaStatusFilter, programDances]);
  const mediaPagination = useAdminPagination(filteredMediaOrders, JSON.stringify([mediaQuery, activeEvent.eventId, mediaStatusFilter]));
  const visibleMediaOrders = mediaPagination.visibleItems;
  const mediaTotals = useMemo(() => getMediaDashboardTotals(filteredMediaOrders), [filteredMediaOrders]);
  const academySummaries = useMemo(
    () =>
      adminAcademies.map((academy) =>
        buildRegistrationAcademyDirectorySummary({
          academy,
          orders,
          participants: adminParticipants,
          programDances,
        }),
      ),
    [adminAcademies, adminParticipants, orders, programDances],
  );
  const filteredAcademySummaries = useMemo(() => {
    const normalizedQuery = normalizeDirectoryText(academyQuery);

    return academySummaries
      .filter((summary) => {
        const matchesQuery =
          !normalizedQuery ||
          [
            summary.academy.name,
            summary.academy.contactName,
            summary.academy.email,
            summary.academy.phone ?? "",
            summary.locationLabel,
            summary.locationDetail,
            summary.academy.username ?? "",
            summary.academy.userEmail ?? "",
          ]
            .map(normalizeDirectoryText)
            .join(" ")
            .includes(normalizedQuery);
        const matchesStatus =
          academyStatusFilter === "all" ||
          summary.status === academyStatusFilter ||
          (academyStatusFilter === "with_registrations" && summary.registrationOrderCount > 0) ||
          (academyStatusFilter === "needs_attention" && summary.alerts.length > 0);

        return matchesQuery && matchesStatus;
      })
      .sort((left, right) => {
        if (academySort === "name") {
          return left.academy.name.localeCompare(right.academy.name, "es");
        }

        if (academySort === "registrations") {
          return right.registrationOrderCount - left.registrationOrderCount || left.academy.name.localeCompare(right.academy.name, "es");
        }

        if (academySort === "participants") {
          return right.academy.participantCount - left.academy.participantCount || left.academy.name.localeCompare(right.academy.name, "es");
        }

        if (academySort === "pending") {
          return right.pendingOrderCount - left.pendingOrderCount || left.academy.name.localeCompare(right.academy.name, "es");
        }

        if (academySort === "alerts") {
          return right.alerts.length - left.alerts.length || left.academy.name.localeCompare(right.academy.name, "es");
        }

        return Date.parse(right.latestActivity.date) - Date.parse(left.latestActivity.date);
      });
  }, [academyQuery, academySort, academyStatusFilter, academySummaries]);
  const selectedOrder = paymentDetail && belongsToAdminEvent(paymentDetail, activeEvent) && selectedOrderId === adminOrderKey(paymentDetail)
    ? paymentDetail
    : null;

  const openPaymentOrder = async (
    order: Pick<RegistrationInscriptionOrder, "id" | "orderType">,
    tryShopIfMissing = false,
  ) => {
    const requestId = ++paymentDetailRequest.current;
    setSelectedOrderId(adminOrderKey(order));
    setPaymentDetail(null);
    setIsPaymentDetailLoading(true);
    setAdminError("");
    try {
      const params = new URLSearchParams({ id: order.id, orderType: getAdminOrderType(order) });
      let payload: { order: RegistrationInscriptionOrder };
      try {
        payload = await requestRegistrationApi<{ order: RegistrationInscriptionOrder }>(`/api/registration/admin/payment-order?${params}`);
      } catch (error) {
        if (!tryShopIfMissing || !(error instanceof RegistrationApiError) || error.status !== 404) throw error;
        params.set("orderType", "shop");
        payload = await requestRegistrationApi<{ order: RegistrationInscriptionOrder }>(`/api/registration/admin/payment-order?${params}`);
      }
      if (requestId === paymentDetailRequest.current) {
        if (!belongsToAdminEvent(payload.order, activeEvent)) throw new Error("Este pedido pertenece a otra edición.");
        setSelectedOrderId(adminOrderKey(payload.order));
        setPaymentDetail(payload.order);
      }
    } catch (error) {
      if (requestId === paymentDetailRequest.current) setAdminError(getErrorMessage(error, "No se pudo abrir el pago."));
    } finally {
      if (requestId === paymentDetailRequest.current) setIsPaymentDetailLoading(false);
    }
  };

  const openPaymentOrderById = (orderId: string) => {
    const order = orders.find((item) => item.id === orderId)
      ?? paymentPage.orders.find((item) => item.id === orderId)
      ?? participantOperationalRows.flatMap((row) => row.allOrders).find((item) => item.id === orderId);
    if (order) {
      void openPaymentOrder(order);
    } else {
      void openPaymentOrder({ id: orderId, orderType: "registration" }, true);
    }
  };

  const selectedAcademySummary = useMemo(() => {
    if (!selectedAcademyId) return null;
    const match = academySummaries.find((summary) => summary.academy.id === selectedAcademyId);
    if (match || !withoutEvent) return match ?? null;
    // An unassigned teacher may still belong to a competing academy.
    const academy = allAcademies.find(({ id }) => id === selectedAcademyId);
    if (!academy) return null;
    return buildRegistrationAcademyDirectorySummary({
      academy: {
        ...academy, eventVenues: [], participantCount: adminParticipants.filter((p) => p.academyId === academy.id).length,
        choreographerCount: adminChoreographers.filter((c) => c.academyId === academy.id).length,
        danceCount: 0, musicUploadCount: 0, shopOrderCount: 0, inscriptionOrderCount: 0,
      },
      participants: adminParticipants, orders: [], programDances: [],
    });
  }, [selectedAcademyId, academySummaries, withoutEvent, allAcademies, adminParticipants, adminChoreographers]);
  const selectedParticipantRow = selectedParticipantId ? participantOperationalRows.find((row) => row.participant.id === selectedParticipantId) || null : null;
  const selectedChoreographer = selectedChoreographerId ? adminChoreographers.find((choreographer) => choreographer.id === selectedChoreographerId) || null : null;
  const dashboardDateWindow = useMemo(
    () => getDashboardDateWindow(dashboardDateRange, dashboardCustomStartDate, dashboardCustomEndDate),
    [dashboardCustomEndDate, dashboardCustomStartDate, dashboardDateRange],
  );
  const isDashboardSection = activeSection === "dashboard";
  const isWorkshopsSection = activeSection === "workshops";
  const isFollowupSection = activeSection === "followup";
  const isCommunicationsSection = activeSection === "communications";
  const workQueueItems = useMemo(() => buildAdminWorkQueue({ orders, participants: adminParticipants, dances: programDances }), [orders, adminParticipants, programDances]);
  const reportUnavailableReason = isLoading || isParticipantsLoading || isProgramLoading
    ? "Actualizando órdenes, participantes y coreografías. El reporte estará disponible al terminar."
    : Object.values(adminLoadErrors).some(Boolean)
      ? "No pudimos cargar todos los datos. Usa Actualizar antes de generar o compartir el reporte."
      : "";
  const communicationContacts = useMemo(() => academySummaries.map((summary) => {
    const pendingSource = getAcademyPendingSources(summary);
    const report = buildAcademyPendingReport(pendingSource);
    return {
      id: summary.academy.id, name: summary.academy.name, contactName: summary.academy.contactName,
      phone: summary.academy.phone || "", email: summary.academy.email, initials: summary.initials,
      alerts: pendingCategories.flatMap((category) => {
        const count = report.items.filter((item) => item.category === category.id).length;
        return count ? [`${category.label}: ${count}`] : [];
      }),
      pendingSource,
    };
  }), [academySummaries]);
  const isAcademiesSection = activeSection === "academies";
  const isChoreographersSection = activeSection === "choreographers";
  const isChoreographiesSection = activeSection === "choreographies";
  const isTicketSection = activeSection === "tickets";
  const isProgramSection = activeSection === "program";
  const isScoresSection = activeSection === "scores";
  const isReleveVotingSection = activeSection === "releveVoting";
  const isMediaSection = activeSection === "media";
  const isRegistrationsSection = activeSection === "registrations";
  const adminNavBadges = useMemo(() => {
    const ticketRowsForBadges = getTicketDashboardRows(orders);
    const ticketTotalsForBadges = getTicketDashboardTotals(ticketRowsForBadges);
    const mediaOrdersForBadges = orders.filter((order) => getAdminOrderType(order) === "shop" && getOrderMediaLineItems(order).length > 0);

    return {
      media: mediaOrdersForBadges.filter((order) => order.status === "pending_payment" || order.status === "payment_reported").length,
      payments: activeSection === "payments" && totals ? totals.reported
        : allOrders.filter((order) => order.status === "payment_reported" && belongsToAdminEvent(order, activeEvent)).length,
      program: programDances.filter((dance) => !dance.musicUpload || (!isReleveDance(dance) && dance.participants.length === 0)).length,
      tickets: ticketTotalsForBadges.pendingTickets + ticketTotalsForBadges.rejectedTickets,
    };
  }, [orders, programDances, totals, activeSection, allOrders, activeEvent]);

  const handleOrderUpdated = (order: RegistrationInscriptionOrder) => {
    const snapshot = (isOrderSection ? paymentPage.orders : orders)
      .find((item) => adminOrderKey(item) === adminOrderKey(order));
    // Totals describe the loaded list snapshot. A fresher detail response may
    // already include another administrator's review of the same payment.
    const before = snapshot ? { ...snapshot, proof: selectedOrder?.proof } : selectedOrder;
    if (before && belongsToAdminEvent(order, activeEvent)) {
      setTotals((current) => current ? adjustAdminOrderTotals(current, before, order) : current);
      paymentPage.replaceOrder(before, order);
    }
    // The mutation already returns the complete updated order and its tickets.
    adminLoadRequestIds.current.orders += 1;
    setIsLoading(false);
    setOrders((current) => current.map((item) => adminOrderKey(item) === adminOrderKey(order) ? order : item));
    setPaymentDetail(order);
    setSelectedOrderId(adminOrderKey(order));
    setAdminLastUpdatedAt(new Date().toISOString());
  };

  const handleOrderNotesUpdated = (order: RegistrationInscriptionOrder) => {
    handleOrderUpdated(order);
  };

  const reloadAdminDataAfterDelete = () => {
    lastLoaded.current = { orders: 0, participants: 0, program: 0 };
    if (isOrderSection) {
      paymentPage.refresh();
    } else {
      void loadAdminOrders(true);
      void loadAdminParticipants(true);
      void loadAdminProgram(true);
    }
  };

  const deleteAdminEntity = async ({
    detail,
    entityType,
    id,
    label,
    orderType,
  }: {
    detail: string;
    entityType: RegistrationDeleteEntityType;
    id: string;
    label: string;
    orderType?: "registration" | "shop";
  }) => {
    if (!confirmRegistrationDelete(`Eliminar ${label}`, detail)) {
      return false;
    }

    const deleteKey = `${entityType}:${id}`;
    setDeletingAdminEntityKey(deleteKey);
    setAdminError("");

    try {
      await requestRegistrationDelete("/api/registration/admin/delete", {
        entityType,
        id,
        orderType,
      });
      reloadAdminDataAfterDelete();
      return true;
    } catch (error) {
      setAdminError(getErrorMessage(error, `No se pudo eliminar ${label}.`));
      return false;
    } finally {
      setDeletingAdminEntityKey("");
    }
  };

  const handleAdminOrderDeleted = (orderId: string) => {
    setOrders((current) => current.filter((order) => order.id !== orderId));
    setSelectedOrderId("");
    setPaymentDetail(null);
    reloadAdminDataAfterDelete();
  };

  const handleAdminAcademyDelete = async (academyId: string, academyName: string) => {
    const wasDeleted = await deleteAdminEntity({
      detail: "Se eliminará la cuenta de la academia con todos sus registros y pedidos de todas las sedes.",
      entityType: "academy",
      id: academyId,
      label: academyName,
    });

    if (wasDeleted) {
      setSelectedAcademyId("");
    }
  };

  const handleAdminParticipantDelete = async (participant: RegistrationAdminParticipant) => {
    const wasDeleted = await deleteAdminEntity({
      detail: "Se eliminará del directorio compartido. Solo es posible si no pertenece a ninguna coreografía en ninguna sede.",
      entityType: "participant",
      id: participant.id,
      label: participant.fullName,
    });

    if (wasDeleted) {
      setSelectedParticipantId("");
    }
  };

  const handleAdminChoreographerDelete = async (choreographer: RegistrationAdminChoreographer) => {
    const wasDeleted = await deleteAdminEntity({
      detail: "Se eliminará del directorio y de las coreografías de todas las sedes.",
      entityType: "choreographer",
      id: choreographer.id,
      label: choreographer.fullName,
    });

    if (wasDeleted) {
      setSelectedChoreographerId("");
    }
  };

  const handleAdminDanceDelete = async (dance: RegistrationDance) => {
    await deleteAdminEntity({
      detail: "Se eliminará esta coreografía y sus relaciones.",
      entityType: "dance",
      id: dance.id,
      label: dance.title,
    });
  };

  const handleAdminProgramDanceDelete = async (row: ProgramRow) => {
    await deleteAdminEntity({
      detail: "Se eliminara la coreografia del programa y sus relaciones.",
      entityType: "dance",
      id: row.danceId,
      label: row.danceTitle,
    });
  };

  const updateAdminSectionPath = (section: RegistrationAdminDashboardSection) => {
    const keepUnassigned = withoutEvent && directorySections.includes(section);
    setUnassigned(keepUnassigned);
    const nextPath = adminSectionPaths[section] + "?sede=" + activeEvent.eventId + (keepUnassigned ? "&directorio=sin-sede" : "");
    if (window.location.pathname + window.location.search !== nextPath) window.history.pushState(null, "", nextPath);
    setIsAdminMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  const handleSectionChange = (section: RegistrationAdminDashboardSection) => {
    if (section !== activeSection) {
      clearAdminSelection();
      if (section === "payments" || section === "shop") {
        setQuery("");
        setStatusFilter("all");
        setPurchaseTypeFilter("all");
      }
    }
    setFocusedDanceId("");
    setActiveSection(section);
    updateAdminSectionPath(section);
  };

  const handleOpenWorkQueueItem = (target: AdminWorkQueueTarget) => {
    if (target.type === "order") {
      handleSectionChange("payments");
      openPaymentOrderById(target.id);
    } else if (target.type === "participant") {
      handleSectionChange("registrations");
      setSelectedParticipantId(target.id);
    } else {
      handleSectionChange("choreographies");
      setFocusedDanceId(target.id);
    }
  };

  const handleDashboardNavigate = (target: RegistrationDashboardTarget) => {
    if (target.section !== activeSection) clearAdminSelection();
    setActiveSection(target.section);
    if (target.orderId) openPaymentOrderById(target.orderId);
    else setSelectedOrderId("");
    setSelectedAcademyId("");
    setSelectedParticipantId("");
    setSelectedChoreographerId("");
    updateAdminSectionPath(target.section);

    if (target.section === "payments") {
      setQuery(target.query ?? "");
      setStatusFilter(target.statusFilter ?? "all");
      setPurchaseTypeFilter(target.purchaseTypeFilter ?? "all");
    } else if (target.section === "tickets") {
      setTicketQuery(target.query ?? "");
      setTicketStatusFilter(target.ticketStatusFilter ?? "all");
    } else if (target.section === "media") {
      setMediaQuery(target.query ?? "");
      setMediaStatusFilter(target.mediaStatusFilter ?? "all");
    } else if (target.section === "registrations") {
      setRegistrationQuery(target.query ?? "");
      setRegistrationPaymentStatusFilter(target.registrationPaymentStatusFilter ?? "all");
      setRegistrationPaymentProgressFilter("all");
      setRegistrationTicketRequirementFilter("all");
      setRegistrationDisciplineFilter("all");
      setRegistrationAcademyFilter("all");
      setRegistrationDivisionFilter("all");
    } else if (target.section === "academies") {
      setAcademyQuery(target.query ?? "");
      setAcademyStatusFilter("all");
    }
  };

  const handleOpenAcademyProfile = (academyId: string, tab: RegistrationAcademyProfileTab = "overview") => {
    setSelectedOrderId("");
    setSelectedParticipantId("");
    setSelectedChoreographerId("");
    setSelectedAcademyId(academyId);
    setAcademyProfileTab(tab);
  };

  const handleNewAcademy = () => {
    if (typeof window !== "undefined") {
      window.location.href = "/registro/academias";
    }
  };

  const handleNewParticipant = () => {
    if (typeof window !== "undefined") {
      window.location.href = "/registro/alumnos";
    }
  };

  const handleOpenParticipantProfile = (participantId: string) => {
    setSelectedOrderId("");
    setSelectedAcademyId("");
    setSelectedChoreographerId("");
    setSelectedParticipantId(participantId);
  };

  const handleOpenParticipantOrder = (orderId: string) => {
    setSelectedParticipantId("");
    setSelectedChoreographerId("");
    setSelectedAcademyId("");
    openPaymentOrderById(orderId);
  };

  const handleOpenChoreographerProfile = (choreographerId: string) => {
    setSelectedOrderId("");
    setSelectedAcademyId("");
    setSelectedParticipantId("");
    setSelectedChoreographerId(choreographerId);
  };

  const handleOpenParticipantFullProfile = (row: RegistrationParticipantOperationalRow) => {
    if (typeof window === "undefined") {
      return;
    }

    const url = new URL("/inscripciones/consulta-curp", window.location.origin);
    url.searchParams.set("curp", row.participant.curp);
    window.open(url.toString(), "_blank", "noopener");
  };

  const handleDashboardRefresh = () => {
    if (activeSection === "releveVoting") return;
    if (activeSection === "scores") {
      setScoresRefreshKey(current => current + 1);
      return;
    }
    if (activeSection === "workshops") {
      setWorkshopsRefreshKey(current => current + 1);
      return;
    }
    if (activeSection === "dashboard" || activeSection === "tickets") ticketSalesSummary.refresh();
    if (isOrderSection) paymentPage.refresh();
    else if (activeSection === "program") void loadAdminProgram(true);
    else if (activeSection === "tickets") void loadAdminOrders(true);
    else if (activeSection === "media") {
      void loadAdminOrders(true);
      void loadAdminProgram(true);
    } else {
      void loadAdminOrders(true);
      void loadAdminParticipants(true);
      void loadAdminProgram(true);
    }
  };

  const exportPayments = async () => {
    setIsExportingPayments(true);
    setAdminError("");
    try {
      const params = new URLSearchParams({ export: "1", q: query, status: statusFilter, eventId: activeEvent.eventId, purchaseType });
      const payload = await requestRegistrationApi<{ orders: RegistrationInscriptionOrder[] }>(`/api/registration/admin/payment-orders?${params}`);
      downloadRegistrationOrdersCsv(payload.orders, activeEvent.eventId, isShopSection);
    } catch (error) {
      setAdminError(getErrorMessage(error, "No se pudo exportar la lista de pagos."));
    } finally {
      setIsExportingPayments(false);
    }
  };

  const handleAdminLogout = async () => {
    setIsLoggingOut(true);
    setAdminError("");

    try {
      await requestRegistrationApi<{ ok: boolean }>("/api/registration/auth/logout", { method: "POST" });
      if (adminSession) clearAdminNoteDrafts(adminSession.user.id);
      setAdminSession(null);
      setAdminAcademies([]);
      setAdminChoreographers([]);
      setOrders([]);
      setAdminParticipants([]);
      setProgramDances([]);
      setTotals(null);
      setSelectedOrderId("");
      setSelectedParticipantId("");
      setSelectedChoreographerId("");
      window.location.replace("/login");
    } catch (error) {
      setAdminError(getErrorMessage(error, "No se pudo cerrar la sesión."));
      setIsLoggingOut(false);
    }
  };

  let headerTitle = "Pagos";
  let headerDescription = "Revisión y confirmación de comprobantes";

  if (isShopSection) {
    headerTitle = "Tienda";
    headerDescription = "Pedidos de boletos, foto y video de esta sede";
  } else if (isDashboardSection) {
    headerTitle = "Inicio";
    headerDescription = "Control operativo del periodo seleccionado";
  } else if (isWorkshopsSection) {
    headerTitle = "Workshops";
    headerDescription = "Inscritos por taller y pagos adicionales";
  } else if (isFollowupSection) {
    headerTitle = "Seguimiento";
  } else if (isCommunicationsSection) {
    headerTitle = "Comunicación";
    headerDescription = "Contactos y mensajes para las academias.";
  } else if (isAcademiesSection) {
    headerTitle = "Academias";
    headerDescription = withoutEvent ? "Academias sin coreografías ni pedidos en ninguna sede" : "Academias con inscripciones o pedidos en esta sede";
  } else if (isChoreographersSection) {
    headerTitle = "Coreógrafos";
    headerDescription = "Coreógrafos registrados por academia";
  } else if (isChoreographiesSection) {
    headerTitle = "Coreografías";
    headerDescription = "Coreografías registradas por academia";
  } else if (isTicketSection) {
    headerTitle = "Boletos";
    headerDescription = "Ventas por bloque y boletos confirmados por participante";
  } else if (isProgramSection) {
    headerTitle = "Programa";
    headerDescription = "Bloques de competencia por disciplina y división";
  } else if (isScoresSection) {
    headerTitle = "Puntuaciones";
    headerDescription = "";
  } else if (isReleveVotingSection) {
    headerTitle = "Votación Relevé";
    headerDescription = "Vista previa privada para probar la votación del público";
  } else if (isMediaSection) {
    headerTitle = "Foto/Video";
    headerDescription = "Compras de paquetes de fotografía y video realizadas en tienda";
  } else if (isRegistrationsSection) {
    headerTitle = "Participantes";
    headerDescription = withoutEvent ? "Participantes sin coreografías ni pedidos en ninguna sede" : "Revisa pago mínimo, boletos confirmados y requisitos faltantes";
  }

  if (!adminSession) {
    return (
      <LevitateAuthScreen
        allowRegistration={false}
        onAuthenticated={handleAdminAuthenticated}
        systemMessage={adminAuthMessage}
      />
    );
  }

  return (
    <main className={`registration-admin-dashboard admin-studio${isAdminMenuOpen ? " is-menu-open" : ""}`}>
      {isAdminMenuOpen ? <button className="admin-menu-backdrop" aria-label="Cerrar menú" onClick={() => setIsAdminMenuOpen(false)} type="button" tabIndex={-1} /> : null}
      <aside className="registration-admin-sidebar" id="admin-navigation" ref={adminSidebarRef} role={isAdminMenuOpen ? "dialog" : undefined} aria-modal={isAdminMenuOpen || undefined} aria-label="Navegación admin">
        <div className="admin-brand-lockup"><div className="registration-admin-brand">Levitate<span>.</span></div><span>ADMINISTRACIÓN</span><button className="admin-menu-close" onClick={() => setIsAdminMenuOpen(false)} aria-label="Cerrar navegación" type="button"><X size={20} /></button></div>
        <nav>
          {Array.from(new Set(registrationAdminDashboardNavItems.map((item) => item.group))).map((group) => (
            <div className="registration-admin-nav-group" key={group}>
              <span>{group}</span>
              {registrationAdminDashboardNavItems
                .filter((item) => item.group === group)
                .map((item) => {
                  const Icon = item.icon;
                  const isActive = item.section === activeSection;
                  const badgeCount = item.badgeKey ? adminNavBadges[item.badgeKey] : 0;

                  return (
                    <button
                      aria-current={isActive ? "page" : undefined}
                      className={isActive ? "is-active" : ""}
                      disabled={!item.section && !item.href}
                      key={item.label}
                      onClick={() => {
                        if (item.href) {
                          window.location.assign(item.href + "?sede=" + activeEvent.eventId);
                          return;
                        }
                        if (item.section) {
                          handleSectionChange(item.section);
                        }
                      }}
                      type="button"
                    >
                      <Icon aria-hidden="true" size={17} />
                      <span>{item.label}</span>
                      {badgeCount > 0 ? <em>{badgeCount}</em> : null}
                    </button>
                  );
                })}
            </div>
          ))}
        </nav>
        <div className="registration-admin-sidebar__footer">
          <div className="admin-session"><span className="admin-avatar">{getRegistrationAcademyInitials(adminSession.user.name)}</span><div><strong>{adminSession.user.name}</strong><small>Equipo Levitate</small></div></div>
          <button
            aria-label={isLoggingOut ? "Cerrando sesión" : "Cerrar sesión"}
            className="registration-admin-logout"
            disabled={isLoggingOut}
            onClick={handleAdminLogout}
            type="button"
          >
            <LogOut aria-hidden="true" size={17} />
            <span>{isLoggingOut ? "Cerrando..." : "Cerrar sesión"}</span>
          </button>
        </div>
      </aside>

      <section className={`registration-admin-workspace${isDashboardSection || isAcademiesSection ? " registration-admin-workspace--dashboard" : ""}`} inert={isAdminMenuOpen}>
        <div className="admin-topbar">
          <div><button className="admin-menu-toggle" ref={adminMenuToggleRef} type="button" aria-label="Abrir navegación" aria-expanded={isAdminMenuOpen} aria-controls="admin-navigation" onClick={() => setIsAdminMenuOpen(true)}><Menu size={22} /></button><span>Administración</span><ChevronDown className="admin-breadcrumb-chevron" size={13} /><strong>{headerTitle}</strong></div>
          {isReleveVotingSection ? <span className="admin-sync-status">Prueba privada · Sin votos reales</span> : isScoresSection ? <span className="admin-sync-status">Solo consulta</span> : <div><span className={`admin-sync-status${isLoading || isParticipantsLoading || isProgramLoading ? " is-updating" : ""}`} role="status">{isLoading || isParticipantsLoading || isProgramLoading ? "Actualizando…" : (adminDataError || paymentPage.error) ? "Error de actualización" : visibleUpdatedAt ? `Actualizado ${formatMexicoCityTime(visibleUpdatedAt)}` : "Sin actualizar"}</span><button className="admin-refresh" type="button" title="Actualizar datos" aria-label="Actualizar datos" disabled={isLoading || isParticipantsLoading || isProgramLoading} onClick={handleDashboardRefresh}><RefreshCw size={17} /></button></div>}
        </div>
        {!isScoresSection && !isReleveVotingSection ? (
          <AdminEventPicker selected={withoutEvent ? null : activeEvent} directory={isDirectory} onChange={selectAdminEvent} />
        ) : null}
        {!isDashboardSection && !isFollowupSection ? (
          <header className="registration-admin-header">
            <div>
              <span className="admin-eyebrow">{registrationAdminDashboardNavItems.find((item) => item.section === activeSection)?.group}</span>
              <h1>{headerTitle}<span className="admin-title-dot">.</span></h1>
              {headerDescription ? <p>{headerDescription}</p> : null}
            </div>
            {!isProgramSection && !isCommunicationsSection && !isWorkshopsSection && !isScoresSection && !isReleveVotingSection ? (
              <div className="registration-admin-header__actions">
                {isAcademiesSection ? (
                  <button className="registration-admin-new-action" onClick={handleNewAcademy} type="button">
                    <Plus aria-hidden="true" size={16} />
                    Nueva academia
                  </button>
                ) : null}
                {isRegistrationsSection ? (
                  <button className="registration-admin-new-action" onClick={handleNewParticipant} type="button">
                    <Plus aria-hidden="true" size={16} />
                    Nuevo participante
                  </button>
                ) : null}
                <button
                  className="registration-admin-export"
                  disabled={
                    isAcademiesSection
                      ? filteredAcademySummaries.length === 0
                      : isChoreographersSection
                        ? filteredAdminChoreographers.length === 0
                        : isChoreographiesSection
                          ? programDances.length === 0
                          : isTicketSection
                            ? filteredTicketRows.length === 0
                            : isMediaSection
                              ? filteredMediaOrders.length === 0 || isProgramLoading
                              : isRegistrationsSection
                                ? filteredAdminParticipantRows.length === 0
                                : paymentsPagination.totalItems === 0 || isExportingPayments || paymentPage.isLoading
                  }
                  onClick={() => {
                    if (isAcademiesSection) {
                      downloadRegistrationAcademiesDirectoryCsv(filteredAcademySummaries, directoryKey);
                      return;
                    }

                    if (isChoreographersSection) {
                      downloadAdminChoreographersCsv(filteredAdminChoreographers, `levitate-coreografos-${directoryKey}.csv`);
                      return;
                    }

                    if (isChoreographiesSection) {
                      downloadAdminChoreographiesCsv(programDances, `levitate-coreografias-${directoryKey}.csv`);
                      return;
                    }

                    if (isTicketSection) {
                      downloadTicketDashboardCsv(filteredTicketRows, directoryKey);
                      return;
                    }

                    if (isMediaSection) {
                      downloadMediaOrdersCsv(filteredMediaOrders, programDances, directoryKey);
                      return;
                    }

                    if (isRegistrationsSection) {
                      downloadAdminParticipantsCsv(filteredAdminParticipantRows, `levitate-participantes-${directoryKey}.csv`);
                      return;
                    }

                    void exportPayments();
                  }}
                  type="button"
                >
                  <Download aria-hidden="true" size={16} />
                  Exportar
                </button>
              </div>
            ) : null}
          </header>
        ) : null}

        {!isWorkshopsSection && !isScoresSection && !isReleveVotingSection && (adminError || adminDataError || paymentPage.error) ? <p className="registration-admin-alert" role="alert">{adminError || adminDataError || paymentPage.error}</p> : null}

        {isReleveVotingSection ? (
          <ReleveVotingPreview />
        ) : isWorkshopsSection ? (
          activeEvent.eventId === "edomex-2026-otono" ? (
            <AdminWorkshopsPanel refreshKey={workshopsRefreshKey} onUpdated={setAdminLastUpdatedAt} />
          ) : (
            <section className="admin-workshops-empty">
              <p>No hay workshops configurados para {activeEvent.city} en esta edición.</p>
              <button type="button" onClick={() => selectAdminEvent(adminEvents.find((event) => event.value === "edomex")!)}>
                Ver workshops de Estado de México 2026
              </button>
            </section>
          )
        ) : isScoresSection ? (
          <JudgingScoresPanel refreshKey={scoresRefreshKey} onUpdated={setAdminLastUpdatedAt} />
        ) : isDashboardSection ? (
          <AdminWorkspaceHome
            key={activeEvent.eventId}
            edition={activeEvent.city + " · " + activeEvent.startDate.slice(0, 4)}
            name={adminSession.user.name}
            isLoading={isLoading || isParticipantsLoading || isProgramLoading}
            hasError={Boolean(adminDataError)}
            academyCount={adminAcademies.length}
            participantCount={getDashboardUniqueParticipantCount(adminParticipants)}
            danceCount={programDances.length}
            reviewCount={adminNavBadges.payments}
            items={workQueueItems}
            onNavigate={(section) => section === "payments" ? handleDashboardNavigate({ section, statusFilter: "payment_reported" }) : handleSectionChange(section)}
            onOpen={handleOpenWorkQueueItem}
            ticketSalesPanel={<AdminTicketSalesPanel {...ticketSalesSummary} onRefresh={ticketSalesSummary.refresh} />}
          />
        ) : isCommunicationsSection ? (
          <AdminCommunications key={directoryKey} unavailableReason={reportUnavailableReason} contacts={communicationContacts} isLoading={isParticipantsLoading || isLoading || isProgramLoading} onOpenAcademy={handleOpenAcademyProfile} />
        ) : isFollowupSection ? (
          <RegistrationAdminFollowup
            key={activeEvent.eventId}
            customEndDate={dashboardCustomEndDate}
            customStartDate={dashboardCustomStartDate}
            dateRange={dashboardDateRange}
            dateWindow={dashboardDateWindow}
            isLoading={isLoading}
            isParticipantsLoading={isParticipantsLoading}
            isProgramLoading={isProgramLoading}
            lastUpdatedAt={adminLastUpdatedAt}
            onCustomEndDateChange={setDashboardCustomEndDate}
            onCustomStartDateChange={setDashboardCustomStartDate}
            onDateRangeChange={setDashboardDateRange}
            onNavigate={handleDashboardNavigate}
            onOpenWorkItem={handleOpenWorkQueueItem}
            onRefresh={handleDashboardRefresh}
            orders={orders}
            participants={adminParticipants}
            programDances={programDances}
            venueFilter={activeEvent.value}
            venueMetric={dashboardVenueMetric}
          />
        ) : isAcademiesSection ? (
          <RegistrationAcademiesDirectoryPanel
            key={directoryKey}
            deletingEntityKey={deletingAdminEntityKey}
            filteredSummaries={filteredAcademySummaries}
            isLoading={isParticipantsLoading || isProgramLoading || isLoading}
            onDeleteAcademy={handleAdminAcademyDelete}
            onMetricNavigate={handleDashboardNavigate}
            onNewAcademy={handleNewAcademy}
            onOpenAcademy={handleOpenAcademyProfile}
            onQueryChange={setAcademyQuery}
            onSortChange={setAcademySort}
            onStatusFilterChange={setAcademyStatusFilter}
            query={academyQuery}
            sort={academySort}
            statusFilter={academyStatusFilter}
            summaries={academySummaries}
          />
        ) : isChoreographersSection ? (
          <RegistrationAdminChoreographersPanel
            key={directoryKey}
            academyFilter={choreographerAcademyFilter}
            academyOptions={choreographerAcademyOptions}
            activityFilter={choreographerActivityFilter}
            choreographers={adminChoreographers}
            deletingEntityKey={deletingAdminEntityKey}
            filteredChoreographers={filteredAdminChoreographers}
            isLoading={isParticipantsLoading}
            onAcademyFilterChange={setChoreographerAcademyFilter}
            onActivityFilterChange={setChoreographerActivityFilter}
            onDeleteChoreographer={handleAdminChoreographerDelete}
            onExportChoreographer={(choreographer) =>
              downloadAdminChoreographersCsv([choreographer], `levitate-coreografo-${normalizeDirectoryText(choreographer.fullName) || choreographer.id}.csv`)
            }
            onOpenAcademy={(academyId) => handleOpenAcademyProfile(academyId, "choreographers")}
            onOpenChoreographer={handleOpenChoreographerProfile}
            onQueryChange={setChoreographerQuery}
            onShirtFilterChange={setChoreographerShirtFilter}
            onSortChange={setChoreographerSort}
            query={choreographerQuery}
            selectedChoreographerId={selectedChoreographerId}
            shirtFilter={choreographerShirtFilter}
            sort={choreographerSort}
          />
        ) : isChoreographiesSection ? (
          <RegistrationAdminChoreographiesPanel
            key={activeEvent.eventId}
            dances={programDances}
            deletingEntityKey={deletingAdminEntityKey}
            focusedDanceId={focusedDanceId}
            isLoading={isProgramLoading}
            onClearFocusedDance={() => setFocusedDanceId("")}
            onDanceDeleted={handleAdminDanceDelete}
          />
        ) : isProgramSection ? (
          <ProgramPanel
            key={activeEvent.eventId}
            eventId={activeEvent.eventId}
            dances={programDances}
            emptyMessage={isProgramLoading ? "Cargando programa..." : "Todavía no hay coreografías para armar el programa."}
            isLoading={isProgramLoading}
            onDanceDeleted={handleAdminProgramDanceDelete}
          />
        ) : isRegistrationsSection ? (
          <RegistrationParticipantsOperationalPanel
            key={directoryKey}
            academyFilter={registrationAcademyFilter}
            academyOptions={registrationAcademyOptions}
            deletingEntityKey={deletingAdminEntityKey}
            disciplineFilter={registrationDisciplineFilter}
            disciplineOptions={registrationDisciplineOptions}
            divisionFilter={registrationDivisionFilter}
            filteredRows={filteredAdminParticipantRows}
            isLoading={isParticipantsLoading || isProgramLoading || isLoading}
            onAcademyFilterChange={setRegistrationAcademyFilter}
            onDeleteParticipant={handleAdminParticipantDelete}
            onDisciplineFilterChange={setRegistrationDisciplineFilter}
            onDivisionFilterChange={setRegistrationDivisionFilter}
            onExportRow={(row) => downloadAdminParticipantsCsv([row], `levitate-participante-${normalizeCurpInput(row.participant.curp) || row.participant.id}.csv`)}
            onOpenOrder={handleOpenParticipantOrder}
            onOpenParticipant={handleOpenParticipantProfile}
            onPaymentFilterChange={setRegistrationPaymentProgressFilter}
            onQueryChange={setRegistrationQuery}
            onStatusFilterChange={setRegistrationPaymentStatusFilter}
            onTicketFilterChange={setRegistrationTicketRequirementFilter}
            paymentFilter={registrationPaymentProgressFilter}
            query={registrationQuery}
            rows={participantOperationalRows}
            selectedParticipantId={selectedParticipantId}
            statusFilter={registrationPaymentStatusFilter}
            ticketFilter={registrationTicketRequirementFilter}
          />
        ) : isTicketSection ? (
          <>
            <AdminTicketSalesPanel {...ticketSalesSummary} onRefresh={ticketSalesSummary.refresh} />
            <section className="registration-admin-summary registration-admin-summary--tickets" aria-label="Resumen de boletos por niño">
              <article>
                <span>Alumnos con boleto</span>
                <strong>{ticketTotals.childCount}</strong>
                <Users aria-hidden="true" size={24} />
              </article>
              <article>
                <span>Boletos pedidos</span>
                <strong>{ticketTotals.requestedTickets}</strong>
                <Ticket aria-hidden="true" size={24} />
              </article>
              <article>
                <span>Confirmados</span>
                <strong>{ticketTotals.paidTickets}</strong>
                <CheckCircle2 aria-hidden="true" size={24} />
              </article>
              <article>
                <span>Pendientes</span>
                <strong>{ticketTotals.pendingTickets}</strong>
                <Clock aria-hidden="true" size={24} />
              </article>
              <article>
                <span>Listos para bloque</span>
                <strong>{ticketTotals.blockReadyChildren}</strong>
                <BadgeCheck aria-hidden="true" size={24} />
              </article>
            </section>

            <section className="registration-admin-filters admin-event-filters registration-admin-filters--tickets" aria-label="Filtros de boletos">
              <label className="registration-admin-search">
                <Search aria-hidden="true" size={17} />
                <input
                  onChange={(event) => setTicketQuery(event.target.value)}
                  placeholder="Buscar niño, CURP, academia u orden..."
                  type="search"
                  value={ticketQuery}
                />
              </label>
              <label>
                <span>Estado de los boletos</span>
                <select onChange={(event) => setTicketStatusFilter(event.target.value)} value={ticketStatusFilter}>
                  <option value="all">Todos</option>
                  <option value="block-ready">Listos para bloque</option>
                  <option value="paid">Con confirmados</option>
                  <option value="pending">Con pendientes</option>
                  <option value="rejected">Con rechazados</option>
                  <option value="used">Con QR usados</option>
                </select>
                <ChevronDown aria-hidden="true" size={16} />
              </label>
            </section>

            <section className="registration-admin-grid">
              <div className="registration-admin-table-card">
                <div className="registration-admin-table registration-admin-ticket-table" role="table" aria-label="Boletos comprados por alumno">
                  <div className="registration-admin-table__head" role="row">
                    <span role="columnheader">Alumno</span>
                    <span role="columnheader">Academia</span>
                    <span role="columnheader">Confirmados</span>
                    <span role="columnheader">Activos / usados</span>
                    <span role="columnheader">Pendientes</span>
                    <span role="columnheader">Última orden</span>
                  </div>

                  {visibleTicketRows.map((row) => {
                    const matchingOrder = getTicketDashboardOrderMatch(row, normalizedTicketQuery);
                    const displayedOrder =
                      matchingOrder ??
                      ({
                        id: row.latestOrderId,
                        orderType: row.latestOrderType,
                        reference: row.latestReference,
                        status: row.latestStatus,
                        updatedAt: row.updatedAt,
                      } satisfies TicketDashboardOrder);
                    const orderToOpen = orders.find((order) => adminOrderKey(order) === adminOrderKey(displayedOrder));
                    const date = getAdminOrderDate({
                      createdAt: displayedOrder.updatedAt,
                      updatedAt: displayedOrder.updatedAt,
                    } as RegistrationInscriptionOrder);
                    const isBlockReady = isTicketBlockReady(row);

                    return (
                      <button
                        className={`registration-admin-table__row${selectedOrder && adminOrderKey(selectedOrder) === adminOrderKey(displayedOrder) ? " is-selected" : ""}`}
                        key={row.latestOrderId}
                        onClick={() => { if (orderToOpen) void openPaymentOrder(orderToOpen); }}
                        role="row"
                        type="button"
                      >
                        <span role="cell">
                          {row.participantName}
                          <small>{row.curp || "Sin CURP"}</small>
                        </span>
                        <span role="cell">
                          {row.academyName}
                          <small>{getVenueLabel(row.venue)}</small>
                        </span>
                        <span role="cell">
                          <strong className="registration-admin-ticket-number registration-admin-ticket-number--primary">{row.paidTickets}</strong>
                          <small
                            className={`registration-admin-ticket-readiness${
                              isBlockReady ? " registration-admin-ticket-readiness--ready" : ""
                            }`}
                          >
                            {isBlockReady ? "Listo para bloque" : `Faltan ${getTicketBlockMissingCount(row)}`}
                          </small>
                        </span>
                        <span role="cell">
                          <strong className="registration-admin-ticket-number">{row.activeTickets}</strong>
                          <small>{row.usedTickets} usados</small>
                        </span>
                        <span role="cell">{row.pendingTickets}</span>
                        <span role="cell">
                          {displayedOrder.reference}
                          <small>
                            {getAdminPaymentStatusLabel(displayedOrder.status)} · {date.date}
                          </small>
                        </span>
                      </button>
                    );
                  })}

                  {visibleTicketRows.length === 0 ? (
                    <p className="registration-admin-empty">{isLoading ? "Cargando boletos..." : "No hay compras de boletos con esos filtros."}</p>
                  ) : null}
                </div>
                <AdminPagination {...ticketsPagination} itemLabel="alumnos" label="boletos" />
              </div>
            </section>
          </>
        ) : isMediaSection ? (
          <>
            <MediaDriveConnectionPanel />
            <section className="media-drive-connection" aria-label="Resumen de participantes en Mi Levitate">
              <header className="media-drive-connection__header">
                <div className="media-drive-connection__heading">
                  <FileText aria-hidden="true" size={23} />
                  <div>
                    <h2>El material, en su resumen de Mi Levitate</h2>
                    <p>Organiza diploma, jueceo y vistas previas por participante y presentación.</p>
                  </div>
                </div>
                <a className="registration-admin-export" href="/admin/mi-levitate">Administrar Mi Levitate <ArrowUpRight aria-hidden="true" size={16} /></a>
              </header>
              <p className="media-drive-connection__account">Revisa el resumen individual desde administración antes de publicar el material. <a href="/mi-levitate/demo" target="_blank" rel="noreferrer">Ver el ejemplo con datos ilustrativos ↗</a></p>
            </section>
            <section className="registration-admin-summary registration-admin-summary--media" aria-label="Resumen de foto y video">
              <article>
                <span>Compras</span>
                <strong>{mediaTotals.orderCount}</strong>
                <Camera aria-hidden="true" size={24} />
              </article>
              <article>
                <span>Paquetes</span>
                <strong>{mediaTotals.requestedItems}</strong>
                <ShoppingBag aria-hidden="true" size={24} />
              </article>
              <article>
                <span>Con comprobante</span>
                <strong>{mediaTotals.proofCount}</strong>
                <FileText aria-hidden="true" size={24} />
              </article>
              <article>
                <span>Aprobadas</span>
                <strong>{mediaTotals.paid}</strong>
                <CheckCircle2 aria-hidden="true" size={24} />
              </article>
              <article>
                <span>Monto total</span>
                <strong>{formatAdminCurrency(mediaTotals.amount)}</strong>
                <CreditCard aria-hidden="true" size={24} />
              </article>
            </section>

            <section className="registration-admin-filters admin-event-filters registration-admin-filters--media" aria-label="Filtros de foto y video">
              <label className="registration-admin-search">
                <Search aria-hidden="true" size={17} />
                <input
                  onChange={(event) => setMediaQuery(event.target.value)}
                  placeholder="Buscar contacto, CURP, academia u orden..."
                  type="search"
                  value={mediaQuery}
                />
              </label>
              <label>
                <span>Estado</span>
                <select onChange={(event) => setMediaStatusFilter(event.target.value)} value={mediaStatusFilter}>
                  <option value="all">Todos</option>
                  {inscriptionOrderStatusOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <ChevronDown aria-hidden="true" size={16} />
              </label>
            </section>

            <section className="registration-admin-grid">
              <div className="registration-admin-table-card">
                <div className="registration-admin-table registration-admin-media-table" role="table" aria-label="Compras de foto y video">
                  <div className="registration-admin-table__head" role="row">
                    <span role="columnheader">Orden</span>
                    <span role="columnheader">Contacto</span>
                    <span role="columnheader">Paquete</span>
                    <span role="columnheader">Coreografía</span>
                    <span role="columnheader">Bloque</span>
                    <span role="columnheader">Monto</span>
                    <span role="columnheader">Estado</span>
                    <span role="columnheader">Acción</span>
                  </div>

                  {visibleMediaOrders.map((order) => (
                      <button
                        className={`registration-admin-table__row${selectedOrder && adminOrderKey(selectedOrder) === adminOrderKey(order) ? " is-selected" : ""}`}
                        key={adminOrderKey(order)}
                        onClick={() => { void openPaymentOrder(order); }}
                        role="row"
                        type="button"
                      >
                        <span role="cell">
                          {getRegistrationInscriptionPaymentReference(order)}
                          <small>Tienda</small>
                        </span>
                        <span role="cell">
                          {getRegistrationOrderBuyerLabel(order)}
                          <small>{getRegistrationOrderBuyerMeta(order)}</small>
                        </span>
                        <span role="cell">
                          {getOrderMediaConcept(order)}
                          <small>
                            {order.participantName} · {order.academyName}
                          </small>
                        </span>
                        <span className="registration-admin-media-choreography" role="cell">
                          {getOrderMediaChoreographyLabel(order)}
                        </span>
                        <span className="registration-admin-media-block" role="cell">
                          {getOrderMediaBlockLabel(order, programDances)}
                        </span>
                        <span role="cell">{formatAdminCurrency(order.amount, getRegistrationOrderCurrency(order))}</span>
                        <span role="cell">
                          <em className={getAdminStatusClass(order.status)}>{getAdminPaymentStatusLabel(order.status)}</em>
                        </span>
                        <span role="cell">
                          <Eye aria-hidden="true" size={18} />
                        </span>
                      </button>
                  ))}

                  {visibleMediaOrders.length === 0 ? (
                    <p className="registration-admin-empty">{isLoading ? "Cargando compras..." : "No hay compras de foto/video con esos filtros."}</p>
                  ) : null}
                </div>
                <AdminPagination {...mediaPagination} itemLabel="compras" label="foto y video" />
              </div>
            </section>
          </>
        ) : (
          <>
            <section className="registration-admin-summary" aria-label="Resumen de pagos">
              <article>
                <span>Pendientes</span>
                <strong>{totals?.pending ?? "—"}</strong>
                <Clock aria-hidden="true" size={24} />
              </article>
              <article>
                <span>Por revisar</span>
                <strong>{totals?.reported ?? "—"}</strong>
                <CircleAlert aria-hidden="true" size={24} />
              </article>
              <article>
                <span>Pagos aprobados</span>
                <strong>{totals?.paid ?? "—"}</strong>
                <CheckCircle2 aria-hidden="true" size={24} />
              </article>
              <article>
                <span>Rechazados</span>
                <strong>{totals?.rejected ?? "—"}</strong>
                <XCircle aria-hidden="true" size={24} />
              </article>
              <article>
                <span>Total pendiente</span>
                <strong>{totals ? formatAdminCurrency(getPendingRegistrationAmount(totals)) : "—"}</strong>
                <CreditCard aria-hidden="true" size={24} />
              </article>
            </section>

            <section className="registration-admin-filters admin-event-filters" aria-label="Filtros de pagos">
              <label className="registration-admin-search">
                <Search aria-hidden="true" size={17} />
                <input
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Buscar nombre, CURP u orden..."
                  type="search"
                  value={query}
                />
              </label>
              <label>
                <span>Estado</span>
                <select onChange={(event) => setStatusFilter(event.target.value)} value={statusFilter}>
                  <option value="all">Todos</option>
                  {inscriptionOrderStatusOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <ChevronDown aria-hidden="true" size={16} />
              </label>
              {!isShopSection ? (
                <label>
                  <span>Tipo de compra</span>
                  <select onChange={(event) => setPurchaseTypeFilter(event.target.value)} value={purchaseTypeFilter}>
                    <option value="all">Todas</option>
                    <option value="registration">Inscripción</option>
                    <option value="releve">Relevé</option>
                    <option value="shop">Tienda</option>
                  </select>
                  <ChevronDown aria-hidden="true" size={16} />
                </label>
              ) : null}
            </section>

            <section className="registration-admin-grid">
              <div className="registration-admin-table-card">
                <div className="registration-admin-table registration-admin-payments-table" role="table" aria-label={isShopSection ? "Pedidos de tienda" : "Pagos de inscripción"}>
                  <div className="registration-admin-table__head" role="row">
                    <span role="columnheader">Orden</span>
                    <span role="columnheader">Comprador</span>
                    <span role="columnheader">Concepto</span>
                    <span role="columnheader">Monto</span>
                    <span role="columnheader">Estado</span>
                    <span role="columnheader">Acción</span>
                  </div>

                  {visibleOrders.map((order) => (
                      <button
                        className={`registration-admin-table__row${selectedOrder && adminOrderKey(selectedOrder) === adminOrderKey(order) ? " is-selected" : ""}`}
                        key={adminOrderKey(order)}
                        onClick={() => { void openPaymentOrder(order); }}
                        role="row"
                        type="button"
                      >
                        <span role="cell">
                          {getRegistrationInscriptionPaymentReference(order)}
                          <small>{getAdminOrderTypeLabel(order)}</small>
                        </span>
                        <span role="cell">
                          {getRegistrationOrderBuyerLabel(order)}
                          <small>{getRegistrationOrderBuyerMeta(order)}</small>
                        </span>
                        <span role="cell">
                          {getInscriptionOrderConcept(order)}
                          <small>
                            {order.participantName} · {order.academyName}
                          </small>
                        </span>
                        <span role="cell">{formatAdminCurrency(order.amount, getRegistrationOrderCurrency(order))}</span>
                        <span role="cell">
                          <em className={getAdminStatusClass(order.status)}>{getAdminPaymentStatusLabel(order.status)}</em>
                        </span>
                        <span role="cell">
                          <Eye aria-hidden="true" size={18} />
                        </span>
                      </button>
                  ))}

                  {visibleOrders.length === 0 ? <p className="registration-admin-empty">{isLoading ? "Cargando órdenes..." : "No hay pagos con esos filtros."}</p> : null}
                </div>
                <AdminPagination {...paymentsPagination} itemLabel="resultados" label="pagos" />
              </div>
            </section>
          </>
        )}
      </section>

      {selectedAcademySummary ? (
        <div
          className="registration-admin-drawer"
          role="dialog"
          aria-modal="true"
          aria-label={`Perfil de academia ${selectedAcademySummary.academy.name}`}
        >
          <button className="registration-admin-drawer__backdrop" onClick={() => setSelectedAcademyId("")} type="button" aria-label="Cerrar perfil" />
          <aside className="registration-admin-sidepanel registration-admin-sidepanel--academy">
            <RegistrationAcademyQuickPanel
              reportUnavailableReason={reportUnavailableReason}
              onClose={() => setSelectedAcademyId("")}
              onNavigate={handleDashboardNavigate}
              onTabChange={setAcademyProfileTab}
              summary={selectedAcademySummary}
              tab={academyProfileTab}
            />
          </aside>
        </div>
      ) : null}

      {selectedParticipantRow ? (
        <div
          className="registration-admin-drawer"
          role="dialog"
          aria-modal="true"
          aria-label={`Perfil de participante ${selectedParticipantRow.participant.fullName}`}
        >
          <button className="registration-admin-drawer__backdrop" onClick={() => setSelectedParticipantId("")} type="button" aria-label="Cerrar perfil" />
          <aside className="registration-admin-sidepanel registration-admin-sidepanel--participant">
            <RegistrationParticipantQuickPanel
              onClose={() => setSelectedParticipantId("")}
              onOpenFullProfile={handleOpenParticipantFullProfile}
              onOpenOrder={handleOpenParticipantOrder}
              row={selectedParticipantRow}
            />
          </aside>
        </div>
      ) : null}

      {selectedChoreographer ? (
        <div
          className="registration-admin-drawer"
          role="dialog"
          aria-modal="true"
          aria-label={`Perfil de coreógrafo ${selectedChoreographer.fullName}`}
        >
          <button className="registration-admin-drawer__backdrop" onClick={() => setSelectedChoreographerId("")} type="button" aria-label="Cerrar perfil" />
          <aside className="registration-admin-sidepanel registration-admin-sidepanel--participant">
            <RegistrationChoreographerQuickPanel
              choreographer={selectedChoreographer}
              onClose={() => setSelectedChoreographerId("")}
              onExport={(choreographer) =>
                downloadAdminChoreographersCsv([choreographer], `levitate-coreografo-${normalizeDirectoryText(choreographer.fullName) || choreographer.id}.csv`)
              }
              onOpenAcademy={(academyId) => handleOpenAcademyProfile(academyId, "choreographers")}
            />
          </aside>
        </div>
      ) : null}

      {isPaymentDetailLoading ? <p className="registration-admin-alert" role="status">Cargando detalle del pago…</p> : null}

      {selectedOrder ? (
        <div
          className="registration-admin-drawer"
          role="dialog"
          aria-modal="true"
          aria-label={`Detalle de pago ${getRegistrationInscriptionPaymentReference(selectedOrder)}`}
        >
          <button className="registration-admin-drawer__backdrop" onClick={() => setSelectedOrderId("")} type="button" aria-label="Cerrar detalle" />
          <aside className="registration-admin-sidepanel">
            <RegistrationAdminOrderDetail
              key={`${adminSession.user.id}:${getAdminOrderType(selectedOrder)}:${selectedOrder.id}`}
              adminUserId={adminSession.user.id}
              dances={programDances}
              onClose={() => setSelectedOrderId("")}
              onOrderDeleted={handleAdminOrderDeleted}
              onOrderNotesUpdated={handleOrderNotesUpdated}
              onOrderUpdated={handleOrderUpdated}
              order={selectedOrder}
            />
          </aside>
        </div>
      ) : null}
    </main>
  );
}

function RegistrationAdminOrderDetail({
  adminUserId,
  dances,
  onClose,
  onOrderDeleted,
  onOrderNotesUpdated,
  onOrderUpdated,
  order,
}: {
  adminUserId: string;
  dances: RegistrationDance[];
  onClose: () => void;
  onOrderDeleted: (id: string) => void;
  onOrderNotesUpdated: (order: RegistrationInscriptionOrder) => void;
  onOrderUpdated: (order: RegistrationInscriptionOrder) => void;
  order: RegistrationInscriptionOrder | null;
}) {
  const [detailView, setDetailView] = useState("review");
  const { notes, setNotes, hasChanges: hasNoteChanges, markSaved: markNoteSaved } = useAdminNoteDraft(
    adminUserId, order ? getAdminOrderType(order) : "registration", order?.id ?? "", order?.notes ?? "",
  );
  const [isSavingNote, setIsSavingNote] = useState(false);
  const [noteMessage, setNoteMessage] = useState("");
  const [noteError, setNoteError] = useState("");
  const [rejectionReason, setRejectionReason] = useState<RegistrationPaymentRejectionReason>(
    order?.rejectionReason ?? (order ? getDefaultPaymentRejectionReason(order) : "missing_proof"),
  );
  const [isRejectionOpen, setIsRejectionOpen] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isTicketPdfLoading, setIsTicketPdfLoading] = useState(false);
  const rejectionPanelRef = useRef<HTMLElement>(null);
  const rejectionReasonRef = useRef<HTMLSelectElement>(null);
  const shouldFocusRejection = useRef(false);

  useEffect(() => {
    const nextRejectionReason = order?.rejectionReason ?? (order ? getDefaultPaymentRejectionReason(order) : "missing_proof");

    setRejectionReason(nextRejectionReason);
    setIsRejectionOpen(false);
  }, [order?.id, order?.status, order?.rejectionReason]);

  useEffect(() => {
    if (!isRejectionOpen || !shouldFocusRejection.current) return;
    shouldFocusRejection.current = false;
    rejectionPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    rejectionReasonRef.current?.focus({ preventScroll: true });
  }, [isRejectionOpen]);

  const handleSaveNote = async () => {
    if (!order || isSavingNote || isSaving || !hasNoteChanges) return;
    setIsSavingNote(true);
    setNoteMessage("");
    setNoteError("");
    try {
      const response = await requestRegistrationApi<{ order: RegistrationInscriptionOrder }>(
        "/api/registration/admin/inscription-order/notes",
        {
          method: "POST",
          body: JSON.stringify({ id: order.id, orderType: getAdminOrderType(order), notes: notes.trim() }),
        },
      );
      onOrderNotesUpdated(response.order);
      markNoteSaved();
      setNoteMessage("Nota guardada. El estado del pago no cambió.");
    } catch (error) {
      setNoteError(getErrorMessage(error, "No se pudo guardar la nota. Tu borrador se conserva; vuelve a intentarlo."));
    } finally {
      setIsSavingNote(false);
    }
  };

  const handleOpenProof = () => {
    if (!order?.proof) {
      return;
    }

    setErrorMessage("");
    void openPaymentProofPdfInNewWindow(order.proof, `Comprobante ${getRegistrationInscriptionPaymentReference(order)}`).catch((error) => {
      setErrorMessage(getErrorMessage(error, "No se pudo abrir el comprobante como PDF."));
    });
  };

  const updateOrder = async (
    status: RegistrationInscriptionOrderStatus,
    paidAmount = order?.paidAmount ?? 0,
    review?: {
      rejectionMessage?: string;
      rejectionReason?: RegistrationPaymentRejectionReason;
    },
  ) => {
    if (!order) {
      return null;
    }

    if (status === "rejected" && !review?.rejectionMessage?.trim()) {
      setErrorMessage("Escribe qué debe corregirse para aprobar el pago.");
      return null;
    }

    setIsSaving(true);
    setStatusMessage("");
    setErrorMessage("");

    try {
      const response = await requestRegistrationApi<{ order: RegistrationInscriptionOrder }>(
        "/api/registration/admin/inscription-order/status",
        {
          body: JSON.stringify({
            id: order.id,
            notes: notes.trim(),
            orderType: getAdminOrderType(order),
            paidAmount,
            rejectionMessage: status === "rejected" ? review?.rejectionMessage?.trim() : undefined,
            rejectionReason: status === "rejected" ? review?.rejectionReason : undefined,
            reviewedBy: "Admin",
            status,
          }),
          method: "POST",
        },
      );

      onOrderUpdated(response.order);
      markNoteSaved();
      setNoteMessage("");
      setNoteError("");
      setStatusMessage(status === "paid" ? "Pago aprobado. La orden quedó lista para confirmar por WhatsApp." : "Pago rechazado. El mensaje de corrección quedó guardado.");
      return response.order;
    } catch (error) {
      setErrorMessage(getErrorMessage(error, "No se pudo actualizar la orden."));
      return null;
    } finally {
      setIsSaving(false);
    }
  };

  const handleRejectionReasonChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const nextReason = event.target.value as RegistrationPaymentRejectionReason;
    setRejectionReason(nextReason);
  };

  const openPendingWhatsAppWindow = () => {
    if (!whatsappPhone || typeof window === "undefined") {
      return null;
    }

    const pendingWindow = window.open("about:blank", "_blank");

    if (pendingWindow) {
      pendingWindow.document.title = "Abriendo WhatsApp";
      pendingWindow.document.body.style.fontFamily = "Arial, sans-serif";
      pendingWindow.document.body.style.padding = "24px";
      pendingWindow.document.body.textContent = "Preparando WhatsApp...";
    }

    return pendingWindow;
  };

  const openWhatsAppForOrder = (updatedOrder: RegistrationInscriptionOrder, message: string, pendingWindow: Window | null) => {
    const phone = getRegistrationOrderWhatsAppPhone(updatedOrder);

    if (!phone) {
      pendingWindow?.close();
      setErrorMessage("La orden se actualizó, pero no tiene WhatsApp cargado.");
      return false;
    }

    const href = buildWhatsAppUrl(phone, message);

    if (pendingWindow && !pendingWindow.closed) {
      pendingWindow.opener = null;
      pendingWindow.location.href = href;
    } else if (typeof window !== "undefined") {
      window.open(href, "_blank", "noopener,noreferrer");
    }

    return true;
  };

  const handleApprovePayment = async () => {
    if (!order) {
      return;
    }

    const pendingWindow = openPendingWhatsAppWindow();
    const updatedOrder = await updateOrder("paid", order.amount);

    if (!updatedOrder) {
      pendingWindow?.close();
      return;
    }

    const didOpenWhatsApp = openWhatsAppForOrder(updatedOrder, buildPaymentApprovalWhatsAppMessage(updatedOrder), pendingWindow);

    if (didOpenWhatsApp) {
      setIsRejectionOpen(false);
      setStatusMessage("Pago aprobado. Se abrió WhatsApp con la confirmación.");
    }
  };

  const handleRejectToggle = () => {
    shouldFocusRejection.current = !isRejectionOpen;
    setIsRejectionOpen((currentValue) => !currentValue);
    setStatusMessage("");
    setErrorMessage("");
  };

  const handleRejectPayment = async () => {
    if (!order) {
      return;
    }

    const nextRejectionMessage = buildPaymentRejectionMessage(order, rejectionReason);
    const pendingWindow = openPendingWhatsAppWindow();
    const updatedOrder = await updateOrder("rejected", order.paidAmount, {
      rejectionMessage: nextRejectionMessage,
      rejectionReason,
    });

    if (!updatedOrder) {
      pendingWindow?.close();
      return;
    }

    const didOpenWhatsApp = openWhatsAppForOrder(
      updatedOrder,
      buildPaymentCorrectionWhatsAppMessage(updatedOrder, nextRejectionMessage),
      pendingWindow,
    );

    if (didOpenWhatsApp) {
      setStatusMessage("Pago rechazado. Se abrió WhatsApp con el motivo.");
    }
  };

  const handleDownloadTicketsPdf = async () => {
    if (!order || !order.tickets?.length) {
      return;
    }

    setIsTicketPdfLoading(true);
    setErrorMessage("");
    setStatusMessage("");

    try {
      const pdf = await createTicketsPdfBlob(order);

      if (!pdf) {
        throw new Error("No pudimos generar el PDF de boletos.");
      }

      downloadBlob(pdf, `boletos-${getRegistrationInscriptionPaymentReference(order).toLowerCase()}.pdf`);
      setStatusMessage("PDF de boletos generado.");
    } catch (error) {
      setErrorMessage(getErrorMessage(error, "No pudimos generar el PDF de boletos."));
    } finally {
      setIsTicketPdfLoading(false);
    }
  };

  const handleDeleteOrder = async () => {
    if (!order) {
      return;
    }

    const reference = getRegistrationInscriptionPaymentReference(order);

    if (
      !confirmRegistrationDelete(
        `Eliminar pago ${reference}`,
        "Se eliminarán el pago, los comprobantes y los boletos QR asociados a esta orden.",
      )
    ) {
      return;
    }

    setIsSaving(true);
    setStatusMessage("");
    setErrorMessage("");

    try {
      await requestRegistrationDelete("/api/registration/admin/delete", {
        entityType: "order",
        id: order.id,
        orderType: getAdminOrderType(order),
      });
      markNoteSaved(true);
      onOrderDeleted(order.id);
    } catch (error) {
      setErrorMessage(getErrorMessage(error, "No se pudo eliminar el pago."));
    } finally {
      setIsSaving(false);
    }
  };

  if (!order) {
    return (
      <section className="registration-admin-detail">
        <p className="registration-admin-empty">Selecciona un pago para ver el detalle.</p>
      </section>
    );
  }

  const whatsappPhone = getRegistrationOrderWhatsAppPhone(order);
  const messageTemplates = getAdminOrderMessageTemplates(order);
  const participantTickets: RegistrationParticipantTicket[] = order.participantTickets?.length
    ? order.participantTickets
    : (order.tickets ?? []).map((ticket) => ({
        ...ticket,
        sourceOrderCreatedAt: order.createdAt,
        sourceOrderReference: getRegistrationInscriptionPaymentReference(order),
        sourceOrderStatus: order.status,
      }));
  const participantTicketOrderCount = new Set(participantTickets.map((ticket) => `${ticket.sourceOrderType}:${ticket.sourceOrderId}`)).size;
  const hasMediaLineItems = getOrderMediaLineItems(order).length > 0;

  return (
    <section className="registration-admin-detail" aria-label="Detalle de pago">
      <header>
        <div>
          <span>Pedido</span>
          <h2>{getRegistrationInscriptionPaymentReference(order)}</h2>
          <p>{getAdminOrderTypeLabel(order)} · {getVenueLabel(order.venue)}</p>
        </div>
        <button className="registration-admin-detail__close" onClick={onClose} type="button" aria-label="Cerrar detalle">
          <X aria-hidden="true" size={18} />
        </button>
      </header>

      <div className="admin-order-summary">
        <div><strong>{order.participantName}</strong><span>{order.academyName}</span></div>
        <div><strong>{formatAdminCurrency(order.amount, getRegistrationOrderCurrency(order))}</strong><em className={getAdminStatusClass(order.status)}>{getAdminPaymentStatusLabel(order.status)}</em></div>
      </div>
      <div className="admin-order-views" role="group" aria-label="Vista del pago">
        {[{ id: "review", label: "Revisión" }, { id: "data", label: "Datos" }, { id: "notes", label: `Notas${hasNoteChanges ? " •" : ""}` }, { id: "message", label: "Mensaje" }].map((view) => (
          <button key={view.id} type="button" aria-pressed={detailView === view.id} aria-controls={`admin-order-${view.id}`} onClick={() => setDetailView(view.id)}>{view.label}</button>
        ))}
      </div>
      <AdminStatusMessage message={statusMessage} />
      <AdminStatusMessage message={errorMessage} tone="error" />
      <div className="admin-order-view" id="admin-order-review" hidden={detailView !== "review"}>
      <section className="registration-admin-proof-preview">
        <span>Comprobante</span>
        {order.proof ? (
          <>
            {order.proof.contentType.startsWith("image/") ? (
              <img alt={`Comprobante ${getRegistrationInscriptionPaymentReference(order)}`} src={order.proof.dataUrl} />
            ) : (
              <div className="registration-admin-proof-file">
                <FileText aria-hidden="true" size={38} />
                <strong>{order.proof.fileName}</strong>
              </div>
            )}
            <div className="registration-admin-proof-preview__actions">
              <button onClick={handleOpenProof} type="button">
                Ver comprobante
              </button>
              <a download={order.proof.fileName} href={order.proof.dataUrl}>
                Descargar
              </a>
            </div>
          </>
        ) : (
          <p>Sin comprobante cargado.</p>
        )}
      </section>

      {participantTickets.length ? (
        <section className="registration-admin-ticket-pack" aria-label="Accesos del participante">
          <header>
            <div>
              <span>Accesos del participante</span>
              <strong>
                {participantTickets.length} {participantTickets.length === 1 ? "acceso" : "accesos"}
                {participantTicketOrderCount > 1 ? ` en ${participantTicketOrderCount} órdenes` : ""}
              </strong>
            </div>
            {order.tickets?.length ? (
              <button disabled={isTicketPdfLoading} onClick={handleDownloadTicketsPdf} type="button">
                {isTicketPdfLoading ? "Generando..." : participantTicketOrderCount > 1 ? "PDF de esta orden" : "Descargar PDF"}
              </button>
            ) : null}
          </header>
          <div>
            {participantTickets.map((ticket) => {
              const isCurrentOrder = ticket.sourceOrderId === order.id && ticket.sourceOrderType === getAdminOrderType(order);

              return (
                <article key={ticket.id}>
                  <Ticket aria-hidden="true" size={18} />
                  <span>
                    <strong>{ticket.ticketCode}</strong>
                    <small>
                      {ticket.ticketLabel} · {getTicketStatusLabel(ticket.status)} · {ticket.sourceOrderReference} · {getAdminPaymentStatusLabel(ticket.sourceOrderStatus)}
                      {isCurrentOrder ? " · Orden abierta" : ""}
                    </small>
                  </span>
                </article>
              );
            })}
          </div>
        </section>
      ) : null}

      <div className="registration-admin-detail-actions">
        <button disabled={isSaving || isSavingNote || order.status === "paid"} onClick={handleApprovePayment} type="button">
          {order.status === "paid" ? "Pago aprobado" : "Aprobar pago"}
        </button>
        <button aria-expanded={isRejectionOpen} disabled={isSaving || isSavingNote} onClick={handleRejectToggle} type="button">
          {isRejectionOpen ? "Cancelar rechazo" : "Rechazar"}
        </button>

      </div>

      {isRejectionOpen ? (
        <section className="registration-admin-review-panel" aria-label="Datos de rechazo" ref={rejectionPanelRef}>
          {order.status === "paid" ? (
            <p className="registration-admin-review-panel__warning">
              Esta orden ya estaba aprobada. Al rechazarla, sus códigos QR dejarán de ser válidos hasta que vuelvas a aprobar el pago.
            </p>
          ) : null}
          <label>
            <span>Motivo de rechazo</span>
            <select onChange={handleRejectionReasonChange} ref={rejectionReasonRef} value={rejectionReason}>
              {paymentRejectionReasonOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <button className="registration-admin-review-panel__submit" disabled={isSaving || isSavingNote} onClick={handleRejectPayment} type="button">
            <MessageCircle aria-hidden="true" size={17} />
            {isSaving ? "Rechazando pago..." : "Confirmar rechazo y abrir WhatsApp"}
          </button>
        </section>
      ) : null}

      </div>
      <div className="admin-order-view" id="admin-order-data" hidden={detailView !== "data"}>
      <dl>
        <div>
          <dt>Sede</dt>
          <dd>{getVenueLabel(order.venue)}</dd>
        </div>
        <div>
          <dt>Comprador</dt>
          <dd>{getRegistrationOrderBuyerLabel(order)}</dd>
        </div>
        {!isRelevePaymentOrder(order) ? (
          <div>
            <dt>CURP del participante</dt>
            <dd>{order.curp}</dd>
          </div>
        ) : null}
        <div>
          <dt>WhatsApp del comprador</dt>
          <dd>{order.buyerPhone || `${order.buyerPhoneCountryCode ?? ""}${order.buyerPhoneNumber ?? ""}` || "Sin teléfono registrado"}</dd>
        </div>
        <div>
          <dt>Correo del comprador</dt>
          <dd>{order.buyerEmail || "Sin correo registrado"}</dd>
        </div>
        <div>
          <dt>{isRelevePaymentOrder(order) ? "Coreografía" : "Participante"}</dt>
          <dd>{order.participantName}</dd>
        </div>
        <div>
          <dt>Academia</dt>
          <dd>{order.academyName}</dd>
        </div>
        <div>
          <dt>Concepto</dt>
          <dd>{getInscriptionOrderConcept(order)}</dd>
        </div>
        {hasMediaLineItems ? (
          <>
            <div>
              <dt>Coreografía</dt>
              <dd>{getOrderMediaChoreographyLabel(order)}</dd>
            </div>
            <div>
              <dt>Bloque</dt>
              <dd>{getOrderMediaBlockLabel(order, dances)}</dd>
            </div>
          </>
        ) : null}
        <div>
          <dt>Monto esperado</dt>
          <dd>{formatAdminCurrency(order.amount, getRegistrationOrderCurrency(order))}</dd>
        </div>
        <div>
          <dt>Monto reportado</dt>
          <dd>{order.paidAmount > 0 ? formatAdminCurrency(order.paidAmount, getRegistrationOrderCurrency(order)) : "Sin reportar"}</dd>
        </div>
        <div>
          <dt>Orden creada</dt>
          <dd>{getAdminOrderTimestampLabel(order.createdAt)}</dd>
        </div>
        <div>
          <dt>Comprobante cargado</dt>
          <dd>{getAdminOrderTimestampLabel(order.proof?.uploadedAt, "Sin comprobante cargado")}</dd>
        </div>
        <div>
          <dt>Última actualización de la orden</dt>
          <dd>{getAdminOrderTimestampLabel(order.updatedAt)}</dd>
        </div>
        <div>
          <dt>Revisión</dt>
          <dd>
            {order.reviewedAt
              ? `${order.reviewedBy || "Admin"} · ${getAdminOrderTimestampLabel(order.reviewedAt)}`
              : "Sin revisar"}
          </dd>
        </div>
        {order.rejectionReason ? (
          <div>
            <dt>Motivo rechazo</dt>
            <dd>{getPaymentRejectionReasonLabel(order.rejectionReason)}</dd>
          </div>
        ) : null}
      </dl>
        <div className="admin-order-delete"><p>Eliminar una orden es permanente.</p>
        <button className="registration-admin-detail-actions__danger" disabled={isSaving || isSavingNote} onClick={handleDeleteOrder} type="button">
          Eliminar pago
        </button>
        </div>
      </div>
      <div className="admin-order-view" id="admin-order-notes" hidden={detailView !== "notes"}>
      <section className="registration-admin-note-editor" aria-label="Nota interna del pago">
        <label className="registration-admin-note">
          <span>Nota interna</span>
          <textarea
            aria-describedby="admin-note-draft-status"
            disabled={isSaving || isSavingNote}
            maxLength={4000}
            onChange={(event) => {
              setNotes(event.target.value);
              setNoteMessage("");
              setNoteError("");
            }}
            placeholder="Escribe una nota interna (opcional)..."
            value={notes}
          />
        </label>
        <p className="registration-admin-note-editor__hint" id="admin-note-draft-status">
          {hasNoteChanges
            ? "Borrador sin guardar. Puedes cerrar el detalle y continuar después."
            : "La nota es interna. Puedes guardarla sin aprobar ni rechazar el pago."}
        </p>
        <div className="registration-admin-note-editor__actions">
          <button disabled={isSaving || isSavingNote || !hasNoteChanges} onClick={handleSaveNote} type="button">
            <Save aria-hidden="true" size={16} />
            {isSavingNote ? "Guardando nota..." : "Guardar nota"}
          </button>
          <small>{notes.length.toLocaleString("es-MX")} / 4,000</small>
        </div>
        {noteMessage ? <p className="registration-admin-note-editor__feedback" role="status">{noteMessage}</p> : null}
        {noteError ? <p className="registration-admin-note-editor__feedback registration-admin-note-editor__feedback--error" role="alert">{noteError}</p> : null}
      </section>

      </div>
      <div className="admin-order-view" id="admin-order-message" hidden={detailView !== "message"}>
      {messageTemplates.length > 0 ? (
          <AdminMessageComposer
            contextKey={`order:${getAdminOrderType(order)}:${order.id}:${order.status}:${order.reviewedAt ?? ""}`}
            recipientName={getRegistrationOrderBuyerLabel(order)}
            phone={order.buyerPhone || `${order.buyerPhoneCountryCode ?? ""}${order.buyerPhoneNumber ?? ""}`}
            templates={messageTemplates}
          />
      ) : null}
      </div>
    </section>
  );
}

function AdminLookupPanel({
  readOnly = false,
  venue,
  action,
  participants,
  choreographers,
  dances,
  inscriptionOrders,
  onDeleteRecord,
}: {
  readOnly?: boolean;
  venue?: AcademyVenue;
  action?: ReactNode;
  participants: RegistrationParticipant[];
  choreographers: RegistrationChoreographer[];
  dances: RegistrationDance[];
  inscriptionOrders: RegistrationInscriptionOrder[];
  onDeleteRecord: (recordType: AdminLookupTab, recordId: string) => Promise<void>;
}) {
  const [activeLookupTab, setActiveLookupTab] = useState<AdminLookupTab>(venue ? "dances" : "participants");
  const tabs = venue ? adminLookupTabs : adminLookupTabs.filter((tab) => tab.id !== "dances");
  const [deletingRecordKey, setDeletingRecordKey] = useState("");
  const [deleteMessage, setDeleteMessage] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [pendingDelete, setPendingDelete] = useState<{
    description: string;
    id: string;
    label: string;
    recordType: AdminLookupTab;
    recordTypeLabel: string;
    title: string;
  } | null>(null);

  useEffect(() => {
    setPendingDelete(null);
    setDeleteMessage("");
    setDeleteError("");
  }, [venue?.eventId]);

  const openDeleteConfirmation = (recordType: AdminLookupTab, recordId: string, recordLabel: string) => {
    const recordTypeCopy = {
      participants: {
        description: "Se eliminará permanentemente el registro de este participante. Si pertenece a una coreografía, primero deberás eliminar esa coreografía:",
        label: "participante",
        title: "Eliminar participante",
      },
      choreographers: {
        description: "Se eliminará permanentemente el registro de este coreógrafo:",
        label: "coreógrafo",
        title: "Eliminar coreógrafo",
      },
      dances: {
        description: `Se eliminará permanentemente la coreografía de ${venue?.city} (${venue?.dates}).`,
        label: "coreografía",
        title: "Eliminar coreografía",
      },
    } satisfies Record<AdminLookupTab, { description: string; label: string; title: string }>;
    const copy = recordTypeCopy[recordType];

    setDeleteMessage("");
    setDeleteError("");
    setPendingDelete({
      description: copy.description,
      id: recordId,
      label: recordLabel,
      recordType,
      recordTypeLabel: copy.label,
      title: copy.title,
    });
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) {
      return;
    }

    const recordKey = `${pendingDelete.recordType}:${pendingDelete.id}`;
    setDeletingRecordKey(recordKey);
    setDeleteMessage("");
    setDeleteError("");

    try {
      await onDeleteRecord(pendingDelete.recordType, pendingDelete.id);
      setDeleteMessage(`${pendingDelete.label} se eliminó correctamente.`);
      setPendingDelete(null);
    } catch (error) {
      setDeleteError(getErrorMessage(error, `No se pudo eliminar ${pendingDelete.recordTypeLabel}.`));
    } finally {
      setDeletingRecordKey("");
    }
  };

  return (
    <section className="levitate-admin-panel levitate-admin-home__lookup levitate-admin-lookup-panel" aria-label={venue ? `Registros de ${venue.city}` : "Directorio de la academia"}>
      <div className="levitate-admin-panel__heading">
        <div>
          <p>{venue ? venue.dates : "Todas las sedes"}</p>
          <h2>{venue ? venue.city : "Directorio de la academia"}</h2>
        </div>
        {action}
      </div>

      <div className="levitate-admin-lookup-tabs" role="tablist" aria-label="Tipo de registro">
        {tabs.map((tab) => (
          <button
            aria-selected={activeLookupTab === tab.id}
            className={activeLookupTab === tab.id ? "is-active" : ""}
            key={tab.id}
            onClick={() => setActiveLookupTab(tab.id)}
            role="tab"
            type="button"
          >
            {tab.label}
          </button>
        ))}
      </div>

      <AdminStatusMessage message={deleteMessage} />
      <AdminStatusMessage message={deleteError} tone="error" />

      {pendingDelete ? (
        <div className="levitate-admin-confirm-overlay" role="presentation">
          <div
            aria-labelledby="levitate-delete-confirm-title"
            aria-modal="true"
            className="levitate-admin-confirm-dialog"
            role="dialog"
          >
            <button
              aria-label="Cerrar confirmación"
              className="levitate-admin-confirm-dialog__close"
              disabled={deletingRecordKey === `${pendingDelete.recordType}:${pendingDelete.id}`}
              onClick={() => setPendingDelete(null)}
              type="button"
            >
              <X aria-hidden="true" size={18} />
            </button>
            <span className="levitate-admin-confirm-dialog__icon" aria-hidden="true">
              <Trash2 size={20} />
            </span>
            <h3 id="levitate-delete-confirm-title">{pendingDelete.title}</h3>
            <p>
              {pendingDelete.description} <strong>{pendingDelete.label}</strong>. Esta acción no se puede deshacer.
            </p>
            <div className="levitate-admin-confirm-dialog__actions">
              <button
                className="levitate-admin-confirm-dialog__cancel"
                disabled={deletingRecordKey === `${pendingDelete.recordType}:${pendingDelete.id}`}
                onClick={() => setPendingDelete(null)}
                type="button"
              >
                Cancelar
              </button>
              <button
                className="levitate-admin-confirm-dialog__delete"
                disabled={deletingRecordKey === `${pendingDelete.recordType}:${pendingDelete.id}`}
                onClick={() => void handleConfirmDelete()}
                type="button"
              >
                <Trash2 aria-hidden="true" size={17} />
                {deletingRecordKey === `${pendingDelete.recordType}:${pendingDelete.id}` ? "Eliminando..." : "Eliminar"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {activeLookupTab === "participants" ? (
        <div className="levitate-admin-lookup-table-scroll">
          <div
            className={`levitate-admin-lookup-table levitate-admin-lookup-table--participants${
              venue ? " is-event" : " is-directory"
            }`}
            role="table"
            aria-label="Participantes registrados"
          >
            <span role="columnheader">Participante</span>
            <span role="columnheader">CURP / Documento</span>
            <span role="columnheader">{venue ? "División" : "Nacimiento"}</span>
            <span role="columnheader">{venue ? "Edad" : "Talla"}</span>
            <span role="columnheader">{venue ? "Pago" : "Acciones"}</span>
            {participants.map((participant) => {
              const paymentLabel = venue ? getAcademyPaymentLabel(participant, dances, inscriptionOrders) : "";
              const divisionLabel = getProgramDivisionLabel(participant.division);
              const compactDivisionLabel = divisionLabel.split(":")[0];
              const recordKey = `participants:${participant.id}`;

              return (
                <div className="levitate-admin-lookup-table__row" role="row" key={participant.id}>
                  <span role="cell">{participant.fullName}</span>
                  <span className="levitate-admin-lookup-table__document" role="cell">
                    <strong>{participant.curp}</strong>
                    {participant.isInternational ? <small>Internacional</small> : null}
                  </span>
                  <span role="cell" data-label={venue ? "División" : "Nacimiento"} title={venue ? divisionLabel : undefined}>
                    {venue ? compactDivisionLabel : participant.birthDate?.split("-").reverse().join("/") || "Sin fecha"}
                  </span>
                  <span role="cell" data-label={venue ? "Edad" : "Talla"}>{venue ? participant.age ?? "Sin edad" : getOptionLabel(shirtSizes, participant.shirtSize)}</span>
                  {venue ? (
                    <span className={`levitate-admin-payment-badge${paymentLabel === "Pagado" ? " is-paid" : ""}`} role="cell">
                      {paymentLabel}
                    </span>
                  ) : (
                    <span className="levitate-admin-lookup-table__actions" role="cell">
                      <button
                        aria-label={`Eliminar participante ${participant.fullName}`}
                        className="levitate-admin-lookup-delete-button"
                        disabled={deletingRecordKey === recordKey}
                        onClick={() => openDeleteConfirmation("participants", participant.id, participant.fullName)}
                        title="Eliminar participante"
                        type="button"
                      >
                        <Trash2 aria-hidden="true" size={17} />
                      </button>
                    </span>
                  )}
                </div>
              );
            })}
            {participants.length === 0 ? <p className="levitate-admin-empty-state">{venue ? "Aún no hay participantes en las coreografías de esta sede." : "Todavía no hay participantes registrados."}</p> : null}
          </div>
        </div>
      ) : null}

      {activeLookupTab === "choreographers" ? (
        <div className="levitate-admin-lookup-table-scroll">
          <div
            className={`levitate-admin-lookup-table levitate-admin-lookup-table--choreographers${venue ? " is-event" : ""}`}
            role="table"
            aria-label="Coreógrafos registrados"
          >
            <span role="columnheader">Coreógrafo</span>
            <span role="columnheader">Teléfono</span>
            <span role="columnheader">Talla</span>
            <span role="columnheader">Maestro Relevé</span>
            {!venue ? <span role="columnheader">Acciones</span> : null}
            {choreographers.map((choreographer) => {
              const recordKey = `choreographers:${choreographer.id}`;

              return (
                <div className="levitate-admin-lookup-table__row" role="row" key={choreographer.id}>
                  <span role="cell">{choreographer.fullName}</span>
                  <span role="cell" data-label="Teléfono">{choreographer.phone || "Sin teléfono"}</span>
                  <span role="cell" data-label="Talla">{getOptionLabel(shirtSizes, choreographer.shirtSize)}</span>
                  <span role="cell" data-label="Maestro Relevé">{choreographer.isReleveTeacher ? "Sí" : "No"}</span>
                  {!venue ? (
                    <span className="levitate-admin-lookup-table__actions" role="cell">
                      <button
                        aria-label={`Eliminar coreógrafo ${choreographer.fullName}`}
                        className="levitate-admin-lookup-delete-button"
                        disabled={deletingRecordKey === recordKey}
                        onClick={() => openDeleteConfirmation("choreographers", choreographer.id, choreographer.fullName)}
                        title="Eliminar coreógrafo"
                        type="button"
                      >
                        <Trash2 aria-hidden="true" size={17} />
                      </button>
                    </span>
                  ) : null}
                </div>
              );
            })}
            {choreographers.length === 0 ? <p className="levitate-admin-empty-state">{venue ? "Aún no hay coreógrafos en las coreografías de esta sede." : "Todavía no hay coreógrafos registrados."}</p> : null}
          </div>
        </div>
      ) : null}

      {activeLookupTab === "dances" ? (
        <div className="levitate-admin-lookup-table-scroll">
          <div className="levitate-admin-lookup-table levitate-admin-lookup-table--dances" role="table" aria-label="Coreografías registradas">
            <span role="columnheader">Coreografía</span>
            <span role="columnheader">Género</span>
            <span role="columnheader">Categoría</span>
            <span role="columnheader">División</span>
            <span role="columnheader">Nivel</span>
            <span role="columnheader">Participantes</span>
            <span role="columnheader">Acciones</span>
            {dances.map((dance) => {
              const categoryOptions = danceCategoriesByGenre[dance.genre] ?? danceCategories;
              const isReleve = isReleveDance(dance);
              const divisionLabel = getProgramDivisionLabel(getDanceProgramDivision(dance));
              const compactDivisionLabel = divisionLabel.split(":")[0] || "Sin división";
              const participantNames = dance.participants.map((participant) => participant.fullName).join(", ");
              const recordKey = `dances:${dance.id}`;

              return (
                <div className="levitate-admin-lookup-table__row" role="row" key={dance.id}>
                  <span role="cell">{dance.title}</span>
                  <span role="cell" data-label="Género">{getDanceSubgenreLabel(dance)}</span>
                  <span role="cell" data-label="Categoría">{isReleve ? "Relevé" : getOptionLabel(categoryOptions, dance.category)}</span>
                  <span role="cell" data-label="División" title={divisionLabel}>{compactDivisionLabel}</span>
                  <span role="cell" data-label="Nivel">{isReleve ? "No aplica" : getDanceLevelLabel(dance.level)}</span>
                  <span role="cell" data-label="Participantes">{isReleve ? "Registro Relevé" : participantNames || "Sin participantes"}</span>
                  <span className="levitate-admin-lookup-table__actions" role="cell">
                    <button
                      aria-label={`Eliminar coreografía ${dance.title}`}
                      className="levitate-admin-lookup-delete-button"
                      disabled={readOnly || deletingRecordKey === recordKey}
                      onClick={() => openDeleteConfirmation("dances", dance.id, dance.title)}
                      title={readOnly ? "La edición de esta sede concluyó" : "Eliminar coreografía"}
                      type="button"
                    >
                      <Trash2 aria-hidden="true" size={17} />
                    </button>
                  </span>
                </div>
              );
            })}
            {dances.length === 0 ? <p className="levitate-admin-empty-state">Aún no hay coreografías registradas en {venue?.city}.</p> : null}
          </div>
        </div>
      ) : null}
    </section>
  );
}

type AcademyRecords = {
  participants: RegistrationParticipant[];
  choreographers: RegistrationChoreographer[];
  dances: RegistrationDance[];
  inscriptionOrders: RegistrationInscriptionOrder[];
};

function AcademyVenuePicker({
  registration,
  records,
  compact = false,
}: {
  registration: AcademyRegistration;
  records: AcademyRecords;
  compact?: boolean;
}) {
  const { selected, options, setSelectedVenue } = registration;

  return (
    <section className={`academy-venues${compact ? " is-compact" : ""}`} aria-label="Sede de competencia">
      <h2 className="academy-venues__heading">{compact ? "Sede" : "Inscripciones · Primavera 2027"}</h2>
      <div className="academy-venues__choices">
        {options.map((venue) => {
          const counts = compact ? null : getAcademyEventRecords(venue.eventId, records);
          const active = selected.eventId === venue.eventId;
          return (
            <button
              aria-pressed={active}
              key={venue.value}
              onClick={() => setSelectedVenue(venue.value)}
              type="button"
            >
              <strong>{venue.city}</strong>
              {active ? <CheckCircle2 aria-hidden="true" size={21} /> : null}
              {counts ? (
                <>
                  <span className="academy-venues__date">{venue.dates}</span>
                  <span className={`academy-venues__status${venue.disabled ? " is-closed" : ""}`}>
                    {venue.closure || "Inscripciones abiertas"}
                  </span>
                  <span className="academy-venues__totals">
                    {counts.dances.length} {counts.dances.length === 1 ? "coreografía" : "coreografías"} ·{" "}
                    {counts.participants.length} {counts.participants.length === 1 ? "participante" : "participantes"}
                  </span>
                </>
              ) : null}
            </button>
          );
        })}
      </div>
    </section>
  );
}

function AdminWelcomePanel({
  registration,
  onScreenChange,
  academyName,
  records,
  eventRecords,
  onDeleteRecord,
}: {
  registration: AcademyRegistration;
  onScreenChange: (screen: AdminScreenId) => void;
  academyName: string;
  records: AcademyRecords;
  eventRecords: AcademyRecords;
  onDeleteRecord: (recordType: AdminLookupTab, recordId: string) => Promise<void>;
}) {
  const nextScreen = !records.choreographers.length ? "choreographers" : !records.participants.length ? "participants" : "dance";
  const action = adminMenuItems.find((item) => item.screen === nextScreen)?.label;
  const { selected } = registration;

  return (
    <section className="levitate-admin-home">
      <div className="levitate-admin-home__intro">
        <h1>¡Hola, {academyName}!</h1>
      </div>
      <AcademyVenuePicker registration={registration} records={records} />
      <AdminLookupPanel
        venue={selected}
        readOnly={registration.readOnly}
        {...eventRecords}
        participants={eventRecords.participants.map((person) => getParticipantClassificationForVenue(person, selected.value))}
        action={!selected.disabled ? (
          <button className="levitate-admin-save" onClick={() => onScreenChange(nextScreen)} type="button">
            <Plus aria-hidden="true" size={17} /> {action}
          </button>
        ) : null}
        onDeleteRecord={onDeleteRecord}
      />
    </section>
  );
}

function getAdminScreen({
  registration,
  onScreenChange,
  screen,
  session,
  participants,
  choreographers,
  dances,
  inscriptionOrders,
  onParticipantCreated,
  onChoreographerCreated,
  onDanceCreated,
  onOrderUpdated,
  onDeleteRecord,
}: {
  registration: AcademyRegistration;
  onScreenChange: (screen: AdminScreenId) => void;
  screen: AdminScreenId;
  session: RegistrationSession;
  participants: RegistrationParticipant[];
  choreographers: RegistrationChoreographer[];
  dances: RegistrationDance[];
  inscriptionOrders: RegistrationInscriptionOrder[];
  onParticipantCreated: (participant: RegistrationParticipant) => void;
  onChoreographerCreated: (choreographer: RegistrationChoreographer) => void;
  onDanceCreated: (dance: RegistrationDance) => void;
  onOrderUpdated: (order: RegistrationInscriptionOrder) => void;
  onDeleteRecord: (recordType: AdminLookupTab, recordId: string) => Promise<void>;
}) {
  const records = { participants, choreographers, dances, inscriptionOrders };
  const { selected: current } = registration;
  const eventRecords = getAcademyEventRecords(current.eventId, records);

  if (screen === "directory") {
    return (
      <AdminLookupPanel
        {...records}
        action={
          <div className="academy-directory-actions">
            <button type="button" onClick={() => onScreenChange("participants")}><Plus aria-hidden="true" size={16} /> Participante</button>
            <button type="button" onClick={() => onScreenChange("choreographers")}><Plus aria-hidden="true" size={16} /> Coreógrafo</button>
          </div>
        }
        onDeleteRecord={onDeleteRecord}
      />
    );
  }

  if (screen === "choreographers") {
    return (
      <ChoreographerRegistrationPanel
        academyName={session.academy.name}
        onChoreographerCreated={onChoreographerCreated}
      />
    );
  }

  if (screen === "participants") {
    return (
      <ParticipantRegistrationPanel
        registration={registration}
        isAcademyInternational={session.academy.originType === "international"}
        onParticipantCreated={onParticipantCreated}
      />
    );
  }

  if (screen === "dance") {
    return (
      <DanceRegistrationPanel
        registration={registration}
        choreographers={choreographers}
        onDanceCreated={onDanceCreated}
        participants={participants}
      />
    );
  }

  if (screen === "releve") {
    return (
      <ReleveRegistrationPanel
        registration={registration}
        choreographers={choreographers}
        dances={eventRecords.dances}
        onDanceCreated={onDanceCreated}
      />
    );
  }

  if (screen === "music" || screen === "feedback" || screen === "payments") {
    const key = current.eventId;
    return (
      <>
        <AcademyVenuePicker registration={registration} records={records} compact />
        {screen === "music" ? (
          <MusicUploadPanel key={key} academyName={session.academy.name} dances={eventRecords.dances} onDanceUpdated={onDanceCreated} />
        ) : screen === "feedback" ? (
          <FeedbackPanel key={key} dances={eventRecords.dances} />
        ) : session.academy.originType === "international" ? (
          <AcademyInternationalPaymentsPanel
            key={key}
            venue={current}
            readOnly={registration.readOnly}
            onOrderUpdated={onOrderUpdated}
            orders={eventRecords.inscriptionOrders}
            participants={eventRecords.participants}
          />
        ) : (
          <AcademyMexicoPaymentsPanel
            key={key}
            venue={current}
            academyName={session.academy.name}
            participants={eventRecords.participants}
          />
        )}
      </>
    );
  }

  return (
    <AdminWelcomePanel
      registration={registration}
      onScreenChange={onScreenChange}
      academyName={session.academy.name}
      records={records}
      eventRecords={eventRecords}
      onDeleteRecord={onDeleteRecord}
    />
  );
}

export function LevitateRegistrationRoute({ initialScreen = "home" }: { initialScreen?: AdminScreenId }) {
  const registration = useAcademyRegistration();
  const [activeScreen, setActiveScreen] = useState<AdminScreenId>(initialScreen);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [session, setSession] = useState<RegistrationSession | null>(null);
  const [participants, setParticipants] = useState<RegistrationParticipant[]>([]);
  const [choreographers, setChoreographers] = useState<RegistrationChoreographer[]>([]);
  const [dances, setDances] = useState<RegistrationDance[]>([]);
  const [inscriptionOrders, setInscriptionOrders] = useState<RegistrationInscriptionOrder[]>([]);

  const loadRegistrationData = useCallback(async () => {
    setIsLoadingData(true);

    try {
      const currentSession = await requestRegistrationApi<RegistrationSession>("/api/registration/me");

      if (redirectRegistrationAdmin(currentSession)) {
        return;
      }

      const bootstrap = await requestRegistrationApi<RegistrationBootstrap>("/api/registration/bootstrap");
      setSession({
        user: bootstrap.user,
        academy: bootstrap.academy,
      });
      setParticipants(bootstrap.participants);
      setChoreographers(bootstrap.choreographers);
      setDances(bootstrap.dances);
      setInscriptionOrders(bootstrap.inscriptionOrders ?? []);
      setLoadError("");
    } catch (error) {
      setSession(null);
      setParticipants([]);
      setChoreographers([]);
      setDances([]);
      setInscriptionOrders([]);

      if (!isUnauthorizedRegistrationError(error)) {
        setLoadError(getErrorMessage(error, "No se pudo cargar el registro."));
      }
    } finally {
      setIsCheckingSession(false);
      setIsLoadingData(false);
    }
  }, []);

  useEffect(() => {
    void loadRegistrationData();
  }, [loadRegistrationData]);

  const handleScreenChange = (screen: AdminScreenId) => {
    setActiveScreen(screen);
    setIsMobileMenuOpen(false);
  };

  const handleAuthenticated = (nextSession: RegistrationSession | RegistrationBootstrap) => {
    if (redirectRegistrationAdmin(nextSession)) {
      return;
    }

    setSession({
      user: nextSession.user,
      academy: nextSession.academy,
    });
    setLoadError("");

    if ("participants" in nextSession) {
      setParticipants(nextSession.participants);
      setChoreographers(nextSession.choreographers);
      setDances(nextSession.dances);
      setInscriptionOrders(nextSession.inscriptionOrders ?? []);
      setIsCheckingSession(false);
      setIsLoadingData(false);
      return;
    }

    void loadRegistrationData();
  };

  const handleLogout = async () => {
    await requestRegistrationApi<{ ok: boolean }>("/api/registration/auth/logout", { method: "POST" }).catch(() => null);
    setSession(null);
    setParticipants([]);
    setChoreographers([]);
    setDances([]);
    setInscriptionOrders([]);
    setIsMobileMenuOpen(false);
    setActiveScreen("home");
    registration.setSelectedVenue(academyRegistrationVenues[0].value);
  };

  const handleParticipantCreated = (participant: RegistrationParticipant) => {
    setParticipants((current) => [...current.filter((item) => item.id !== participant.id), participant].sort((left, right) => left.fullName.localeCompare(right.fullName)));
  };

  const handleChoreographerCreated = (choreographer: RegistrationChoreographer) => {
    setChoreographers((current) => [...current.filter((item) => item.id !== choreographer.id), choreographer].sort((left, right) => left.fullName.localeCompare(right.fullName)));
  };

  const handleDanceCreated = (dance: RegistrationDance) => {
    setDances((current) => [dance, ...current.filter((item) => item.id !== dance.id)]);
  };

  const handleOrderUpdated = (order: RegistrationInscriptionOrder) => {
    setInscriptionOrders((current) => [order, ...current.filter((item) => item.id !== order.id)]);
  };

  const handleLookupRecordDeleted = async (recordType: AdminLookupTab, recordId: string) => {
    if (recordType === "participants") {
      const response = await requestRegistrationApi<{ dances: RegistrationDance[]; participants: RegistrationParticipant[] }>(
        "/api/registration/participants",
        {
          body: JSON.stringify({ id: recordId }),
          method: "DELETE",
        },
      );
      setParticipants(response.participants);
      setDances(response.dances);
      return;
    }

    if (recordType === "choreographers") {
      const response = await requestRegistrationApi<{ choreographers: RegistrationChoreographer[]; dances: RegistrationDance[] }>(
        "/api/registration/choreographers",
        {
          body: JSON.stringify({ id: recordId }),
          method: "DELETE",
        },
      );
      setChoreographers(response.choreographers);
      setDances(response.dances);
      return;
    }

    const response = await requestRegistrationApi<{ dances: RegistrationDance[] }>("/api/registration/dances", {
      body: JSON.stringify({ id: recordId }),
      method: "DELETE",
    });
    setDances(response.dances);
  };

  if (isCheckingSession) {
    return <LoadingRegistrationScreen />;
  }

  if (!session) {
    return <LevitateAuthScreen onAuthenticated={handleAuthenticated} systemMessage={loadError} />;
  }

  return (
    <main className={`levitate-admin-shell${isMobileMenuOpen ? " is-mobile-menu-open" : ""}`}>
      <AdminSidebar
        activeScreen={activeScreen}
        onLogout={handleLogout}
        onScreenChange={handleScreenChange}
      />
      <button
        aria-label="Cerrar menú"
        className="levitate-admin-mobile-scrim"
        onClick={() => setIsMobileMenuOpen(false)}
        type="button"
      />

      <section className="levitate-admin-workspace">
        <button
          className="levitate-admin-menu-toggle"
          onClick={() => setIsMobileMenuOpen((current) => !current)}
          type="button"
          aria-label="Abrir menú"
        >
          <Menu aria-hidden="true" size={24} />
        </button>
        <AdminTopBrand />
        <div className="levitate-admin-rule" aria-hidden="true" />
        <div className="levitate-admin-workspace__content">
          {isLoadingData ? <AdminStatusMessage message="Actualizando registros..." /> : null}
          {getAdminScreen({
            registration,
            onScreenChange: handleScreenChange,
            screen: activeScreen,
            session,
            participants,
            choreographers,
            dances,
            inscriptionOrders,
            onParticipantCreated: handleParticipantCreated,
            onChoreographerCreated: handleChoreographerCreated,
            onDanceCreated: handleDanceCreated,
            onDeleteRecord: handleLookupRecordDeleted,
            onOrderUpdated: handleOrderUpdated,
          })}
        </div>
      </section>
    </main>
  );
}

export function LevitateStudentRegistrationRoute() {
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [session, setSession] = useState<StudentRegistrationSession | null>(null);

  const loadStudentData = useCallback(async () => {
    try {
      const studentSession = await requestRegistrationApi<StudentRegistrationSession>("/api/registration/student/me");
      setSession(studentSession);
      setLoadError("");
    } catch (error) {
      setSession(null);

      if (!isUnauthorizedRegistrationError(error)) {
        setLoadError(getErrorMessage(error, "No se pudo cargar tu portal de participante."));
      }
    } finally {
      setIsCheckingSession(false);
    }
  }, []);

  useEffect(() => {
    void loadStudentData();
  }, [loadStudentData]);

  const handleAuthenticated = (nextSession: StudentRegistrationSession) => {
    setSession(nextSession);
    setLoadError("");
  };

  const handleLogout = async () => {
    await requestRegistrationApi<{ ok: boolean }>("/api/registration/student/logout", { method: "POST" }).catch(() => null);
    setSession(null);
  };

  if (isCheckingSession) {
    return <LoadingRegistrationScreen />;
  }

  if (!session) {
    return <LevitateStudentAuthScreen onAuthenticated={handleAuthenticated} systemMessage={loadError} />;
  }

  return <LevitateStudentPortal onLogout={handleLogout} session={session} />;
}

export function LevitateAuthRoute() {
  const handleAuthenticated = (session: RegistrationSession | RegistrationBootstrap) => {
    if (typeof window !== "undefined") {
      window.location.replace(getRegistrationHomePath(session.user.role));
    }
  };

  return <LevitateAuthScreen onAuthenticated={handleAuthenticated} />;
}

export function LevitateParticipantRegistrationScreen() {
  const registration = useAcademyRegistration();
  return (
    <RegistrationPageScaffold>
      <ParticipantRegistrationPanel registration={registration} isAcademyInternational={false} onParticipantCreated={() => undefined} />
    </RegistrationPageScaffold>
  );
}

export function LevitateChoreographerRegistrationScreen() {
  return (
    <RegistrationPageScaffold>
      <ChoreographerRegistrationPanel academyName="Levitate MX" onChoreographerCreated={() => undefined} />
    </RegistrationPageScaffold>
  );
}

export function LevitateDanceRegistrationScreen() {
  const registration = useAcademyRegistration();
  return (
    <RegistrationPageScaffold>
      <DanceRegistrationPanel
        registration={registration}
        choreographers={[]}
        onDanceCreated={() => undefined}
        participants={[]}
      />
    </RegistrationPageScaffold>
  );
}

export function LevitateAdminHomeScreen() {
  return <LevitateRegistrationRoute />;
}
