import type { ChangeEvent, FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CalendarDays,
  CreditCard,
  Download,
  FileCheck2,
  Info,
  Mail,
  Minus,
  PackageCheck,
  Phone,
  Plus,
  QrCode,
  ReceiptText,
  ShieldCheck,
  ShoppingCart,
  Ticket,
  Trash2,
  UploadCloud,
  UserRound,
  Video,
  X,
} from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useMemo, useRef, useState } from "react";
import { createTicketsPdfBlob, downloadBlob } from "../admin/RegistrationScreens";
import { LevitateFooter } from "../home/LevitateFooter";
import { LevitateHeader } from "../home/LevitateHeader";
import ticketEvent from "../../../shared/ticket-event.json";
import ticketPricing from "../../../shared/ticket-pricing.json";
import { emiTransferAccount } from "../../data/paymentAccounts";

type TicketOption = {
  id: string;
  label: string;
  detail: string;
};

type TicketProduct = {
  id: "block" | "day" | "full";
  name: string;
  description: string;
  price: number;
  priceNote?: string;
  regularPrice?: number;
  selectionLabel?: string;
  options?: TicketOption[];
};

type MediaProduct = {
  description: string;
  id: "solo" | "duo" | "trio" | "group";
  name: string;
  price: number;
  unit: string;
};

type TicketCartItem = {
  id: string;
  optionId?: string;
  productId: TicketProduct["id"];
  quantity: number;
};

type MediaCartItem = {
  id: MediaProduct["id"];
  quantity: number;
};

type MediaSelectionSlot = {
  key: string;
  position: number;
  product: MediaProduct;
  productId: MediaProduct["id"];
  total: number;
};

type BuyerData = {
  curp: string;
  email: string;
  name: string;
  whatsapp: string;
};

type PersistedShopCheckout = {
  buyerData: BuyerData;
  order: ShopOrder;
};

type ShopPaymentProof = {
  id: string;
  fileName: string;
  contentType: string;
  fileSize: number;
  dataUrl?: string;
  status: string;
  uploadedAt: string;
};

type ShopOrder = {
  id: string;
  accessToken?: string | null;
  curp: string;
  participantName: string;
  academyName: string;
  venue: string;
  reference: string;
  paymentReference?: string;
  amount: number;
  paidAmount: number;
  status: "pending_payment" | "payment_reported" | "paid" | "rejected";
  lineItems?: ShopOrderLineItem[];
  proof?: ShopPaymentProof | null;
  buyerName?: string | null;
  buyerEmail?: string | null;
  buyerPhone?: string | null;
  buyerPhoneNumber?: string | null;
  tickets?: ShopEventTicket[];
};

type ShopEventTicket = {
  id: string;
  sourceOrderType: string;
  sourceOrderId: string;
  ticketCode: string;
  ticketNumber: number;
  ticketLabel: string;
  holderName?: string | null;
  qrPayload: string;
  status: "active" | "used" | "cancelled";
  usedAt?: string | null;
  usedBy?: string | null;
  createdAt: string;
  updatedAt: string;
};

type ShopOrderLineItem = {
  danceCategory?: string;
  danceDivision?: string | null;
  danceId?: string;
  danceTitle?: string;
  division?: string | null;
  eventId?: string;
  itemType?: string;
  participantCount?: number;
  productCategory?: string;
  productId?: string;
  productName?: string;
  quantity?: number;
  title?: string;
  unitPrice?: number;
  venue?: string;
};

type MediaParticipantLookupLine = {
  academyName: string;
  category: string;
  division?: string | null;
  genre: string;
  id: string;
  level?: string | null;
  participantCount?: number;
  subgenre: string;
  subgenreDetail?: string | null;
  title: string;
  venue: string;
};

type MediaParticipantLookup = {
  academyName: string;
  curp: string;
  lines: MediaParticipantLookupLine[];
  mediaLines?: MediaParticipantLookupLine[];
  participantName: string;
  venue: string;
};

type ApiErrorResponse = {
  error?: {
    message?: string;
  };
};

type ShopMode = "tickets" | "media";

const blockOptions: TicketOption[] = ticketEvent.blocks;
const dayOptions: TicketOption[] = ticketEvent.days;
const ticketSalesEndsAt = Date.parse(ticketEvent.salesEndsAt);

const singlePassPricing = ticketPricing.singlePass[ticketEvent.eventId as keyof typeof ticketPricing.singlePass];
const singlePassPresaleEndsAt = Date.parse(singlePassPricing.presaleEndsAt);

const ticketProductDefinitions: TicketProduct[] = [
  {
    id: "block",
    name: "Single pass",
    description: "Acceso individual al bloque de competencia que elijas.",
    price: singlePassPricing.regularPrice,
    selectionLabel: "Elegir bloque",
    options: blockOptions,
  },
  {
    id: "day",
    name: "Day pass",
    description: "Acceso individual a todos los bloques del día seleccionado.",
    price: 450,
    selectionLabel: "Elegir día",
    options: dayOptions,
  },
  {
    id: "full",
    name: "Full pass",
    description: "Acceso individual a todos los bloques del evento.",
    price: 600,
  },
];

const admissionRules = [
  "El acceso y lugares disponibles son por orden de llegada.",
  "No se pueden apartar lugares dentro del recinto.",
  "Cada QR es individual y se valida una sola vez. Los boletos por bloque solo son válidos en el bloque comprado.",
  "Day pass y Full pass se canjean por un brazalete en la entrada; el QR no puede volver a utilizarse.",
];

const mediaDeliverables = [
  { amount: "10", icon: Camera, label: "Fotos de acción" },
  { amount: "1", icon: Video, label: "Video de presentación" },
];

const mediaFeatureSlides = [
  "/assets/visuals/community-lyra-smoke.jpg",
  "/assets/visuals/community-kids-stage.jpg",
  "/assets/visuals/community-duo-silks.jpg",
  "/assets/mvp-instruction-primavera-2026-puebla.jpg",
  "/assets/media-shop-aerial-yellow-silks.jpg",
  "/assets/media-shop-medal-portrait.jpg",
  "/assets/media-shop-blue-group-stage.jpg",
];
const mediaFeatureSlideDurationSeconds = 4.5;
const maxPaymentProofBytes = 1800000;
const paymentProofAccept = "image/jpeg,image/png,image/webp,application/pdf";
const allowedPaymentProofTypes = paymentProofAccept.split(",");
const noMediaDancesLinkedMessage = "No hay coreografías vinculadas a este CURP";
const mediaGroupBaseParticipantCount = 4;
const mediaGroupExtraParticipantPrice = 300;

const mediaProducts: MediaProduct[] = [
  {
    id: "solo",
    name: "Solos",
    description: "Paquete all inclusive para participación individual.",
    price: 800,
    unit: "precio final",
  },
  {
    id: "duo",
    name: "Dúos",
    description: "Paquete all inclusive para el dúo.",
    price: 1200,
    unit: "precio final",
  },
  {
    id: "trio",
    name: "Tríos",
    description: "Paquete all inclusive para el trío.",
    price: 1500,
    unit: "precio final",
  },
  {
    id: "group",
    name: "Grupos",
    description: "Base para grupos de 4 personas; suma $300 MXN por cada participante extra.",
    price: 2000,
    unit: "base 4 personas",
  },
];

const boxOfficeSteps = [
  {
    icon: Ticket,
    title: "Elige tus boletos",
    bullets: admissionRules,
  },
  {
    icon: CreditCard,
    title: "Paga por transferencia",
    text: "El checkout muestra el total final, datos bancarios, referencia única y carga de comprobante.",
  },
  {
    icon: FileCheck2,
    title: "Recibe tus accesos",
    text: "Cuando administración confirme el pago, llegarán por correo y WhatsApp tus accesos con QR.",
  },
];

const ticketPaymentMethods = [
  {
    id: "bbva-taquilla",
    title: "BBVA",
    rows: [
      { label: "Titular", value: "Alexia Sofía Jaimes Ponce" },
      { label: "CLABE", value: "012 180 0150 8687132 1" },
      { label: "Cuenta", value: "150 868 7132" },
    ],
  },
];

const photoVideoPaymentMethods = [emiTransferAccount];

const currencyFormatter = new Intl.NumberFormat("es-MX", {
  currency: "MXN",
  maximumFractionDigits: 0,
  style: "currency",
});

const mediaGenreLabels: Record<string, string> = {
  aereo: "Aerial",
  motion: "Motion",
};

const mediaSubgenreLabels: Record<string, string> = {
  acrojazz: "ACROJAZZ",
  aro: "ARO",
  ballet: "BALLET",
  belly_dance: "BELLYDANCE",
  contemporaneo: "CONTEMPORÁNEO",
  folklore: "FOLCLORE",
  jazz: "JAZZ",
  lirico: "LÍRICO",
  open_aerial: "OPEN AÉREO",
  open_cadenas: "CADENAS",
  open_cintas: "CINTAS",
  open_cuna: "CUNA",
  open_espiral: "ESPIRAL",
  open_luna: "LUNA",
  open_motion: "OPEN: MOTION",
  open_trapecio: "TRAPECIO",
  showdance: "SHOWDANCE",
  tela: "TELA",
  trapecio: "TRAPECIO",
  urbanos: "URBANOS",
};

const mediaCategoryLabels: Record<string, string> = {
  duo: "Dúo",
  duo_2_aparatos: "Dúo",
  dueto: "Dúo",
  dupla_1_aparato: "Dupla",
  grupo: "Grupo",
  solo: "Solo",
  terna_1_aparato: "Terna",
  trio: "Trío",
  trio_3_aparatos: "Trío",
};

const mediaProductCategoryLabels: Record<MediaProduct["id"], string> = {
  duo: "dúo",
  group: "grupo",
  solo: "solo",
  trio: "trío",
};

const mediaLevelLabels: Record<string, string> = {
  avanzado: "Avanzado",
  elite: "Élite",
  intermedio: "Intermedio",
  nudo: "Nudo",
  principiante: "Principiante",
};

const mediaDivisionLabels: Record<string, string> = {
  baby: "Baby",
  legacy: "Legacy",
  mini: "Petite",
  adulto: "Senior",
  petite: "Petite",
  junior: "Junior",
  releve: "Relevé",
  senior: "Senior",
  teen: "Teen",
};

const mediaVenueLabels: Record<string, string> = {
  cdmx: "CDMX - 29 /31 mayo 2026",
  "cdmx-2027": "CDMX · Nuevo Teatro Silvia Pinal - 16, 17 y 18 de abril 2027",
  edomex: "Otoño 2026 - Estado de México",
  puebla: "Puebla",
  veracruz: "Orizaba - 6 y 7 de marzo de 2027",
};

const ticketCartCookieName = "levitate_ticket_cart";
const mediaCartCookieName = "levitate_media_cart";
const ticketCheckoutCookieName = "levitate_ticket_checkout";
const mediaCheckoutCookieName = "levitate_media_checkout";
const cartCookieMaxAgeSeconds = 60 * 60 * 24 * 30;

function formatCurrency(value: number) {
  return currencyFormatter.format(value);
}

function getTicketProducts(isPresale: boolean): TicketProduct[] {
  return ticketProductDefinitions.map((product) => product.id === "block" ? {
    ...product,
    price: isPresale ? singlePassPricing.presalePrice : singlePassPricing.regularPrice,
    priceNote: isPresale ? "Preventa hasta las 00:00h de hoy" : undefined,
    regularPrice: isPresale ? singlePassPricing.regularPrice : undefined,
  } : product);
}

function useSinglePassPresale() {
  const [isPresale, setIsPresale] = useState(() => Date.now() < singlePassPresaleEndsAt);

  useEffect(() => {
    let timeout: number | undefined;
    const updatePrice = () => {
      window.clearTimeout(timeout);
      const remaining = singlePassPresaleEndsAt - Date.now();
      setIsPresale(remaining > 0);
      if (remaining > 0) {
        timeout = window.setTimeout(updatePrice, Math.min(remaining, 2147483647));
      }
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        updatePrice();
      }
    };

    updatePrice();
    window.addEventListener("focus", updatePrice);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener("focus", updatePrice);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  return isPresale;
}

function useTicketSalesClosed() {
  const [isClosed, setIsClosed] = useState(() => Date.now() >= ticketSalesEndsAt);

  useEffect(() => {
    let timeout: number | undefined;
    const updateStatus = () => {
      window.clearTimeout(timeout);
      const remaining = ticketSalesEndsAt - Date.now();
      setIsClosed(remaining <= 0);
      if (remaining > 0) {
        timeout = window.setTimeout(updateStatus, Math.min(remaining, 2147483647));
      }
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        updateStatus();
      }
    };

    updateStatus();
    window.addEventListener("focus", updateStatus);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener("focus", updateStatus);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  return isClosed;
}

function useTicketSalesRemaining() {
  const [remainingMs, setRemainingMs] = useState(() => Math.max(0, ticketSalesEndsAt - Date.now()));

  useEffect(() => {
    const updateRemaining = () => setRemainingMs(Math.max(0, ticketSalesEndsAt - Date.now()));
    const interval = window.setInterval(updateRemaining, 1000);
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        updateRemaining();
      }
    };

    updateRemaining();
    window.addEventListener("focus", updateRemaining);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", updateRemaining);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  return remainingMs;
}

function TicketSalesCountdown() {
  const remainingSeconds = Math.ceil(useTicketSalesRemaining() / 1000);
  const hours = Math.floor(remainingSeconds / 3600);
  const minutes = Math.floor((remainingSeconds % 3600) / 60);
  const seconds = remainingSeconds % 60;
  const countdown = [hours, minutes, seconds].map((value) => String(value).padStart(2, "0")).join(":");

  return (
    <time
      aria-label={`Quedan ${hours} horas, ${minutes} minutos y ${seconds} segundos para comprar accesos`}
      className="ticket-shop-countdown"
      dateTime={ticketEvent.salesEndsAt}
      role="timer"
    >
      <span>Cierre en</span>
      <strong>{countdown}</strong>
    </time>
  );
}

function getMediaProduct(productId: MediaProduct["id"]) {
  return mediaProducts.find((product) => product.id === productId) ?? mediaProducts[0];
}

function getOption(product: TicketProduct, optionId?: string) {
  return optionId ? product.options?.find((option) => option.id === optionId) : undefined;
}

function getTicketOptionSelectLabel(product: TicketProduct, option: TicketOption) {
  if (product.id !== "block") {
    return `${option.label} · ${option.detail}`;
  }

  const blockNumber = Number(option.id.match(/^bloque-(\d+)$/)?.[1]);
  const discipline = blockNumber >= 1 && blockNumber <= 3
    ? "Motion"
    : blockNumber >= 4 && blockNumber <= 7
      ? "Aerial"
      : null;

  return [discipline, option.label, option.detail].filter(Boolean).join(" · ");
}

function getCartItemId(productId: TicketProduct["id"], optionId?: string) {
  return `${productId}:${optionId ?? "general"}`;
}

function readCookieValue(name: string) {
  if (typeof document === "undefined") {
    return "";
  }

  const prefix = `${name}=`;
  const cookie = document.cookie.split(";").map((item) => item.trim()).find((item) => item.startsWith(prefix));
  return cookie ? cookie.slice(prefix.length) : "";
}

function writeCookieValue(name: string, value: string) {
  if (typeof document === "undefined") {
    return;
  }

  document.cookie = `${name}=${encodeURIComponent(value)}; Max-Age=${cartCookieMaxAgeSeconds}; Path=/; SameSite=Lax`;
}

function clearCookieValue(name: string) {
  if (typeof document === "undefined") {
    return;
  }

  document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax`;
}

function readCartCookie<T>(name: string, normalizeItem: (item: unknown) => T | null) {
  const storedValue = readCookieValue(name);

  if (!storedValue) {
    return [];
  }

  try {
    const parsedValue = JSON.parse(decodeURIComponent(storedValue));
    return Array.isArray(parsedValue)
      ? parsedValue.map(normalizeItem).filter((item): item is T => Boolean(item))
      : [];
  } catch {
    return [];
  }
}

function writeCartCookie<T>(name: string, items: T[]) {
  if (!items.length) {
    clearCookieValue(name);
    return;
  }

  writeCookieValue(name, JSON.stringify(items));
}

function normalizeStoredTicketCartItem(item: unknown): TicketCartItem | null {
  const candidate = item as Partial<TicketCartItem> | null;
  const productId = candidate?.productId;
  const product = ticketProductDefinitions.find((ticketProduct) => ticketProduct.id === productId);
  const optionId = typeof candidate?.optionId === "string" ? candidate.optionId : undefined;
  const hasValidOption = !optionId || product?.options?.some((option) => option.id === optionId);
  const quantity = Number(candidate?.quantity);

  if (!product || !hasValidOption || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
    return null;
  }

  return {
    id: getCartItemId(product.id, optionId),
    optionId,
    productId: product.id,
    quantity,
  };
}

function normalizeStoredMediaCartItem(item: unknown): MediaCartItem | null {
  const candidate = item as Partial<MediaCartItem> | null;
  const product = mediaProducts.find((mediaProduct) => mediaProduct.id === candidate?.id);
  const quantity = Number(candidate?.quantity);

  if (!product || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
    return null;
  }

  return {
    id: product.id,
    quantity,
  };
}

function normalizeStoredBuyerData(value: unknown): BuyerData | null {
  const candidate = value as Partial<BuyerData> | null;
  const curp = normalizeCurp(String(candidate?.curp ?? ""));
  const email = String(candidate?.email ?? "").trim();
  const name = String(candidate?.name ?? "").trim();
  const whatsapp = normalizePhone(String(candidate?.whatsapp ?? ""));

  if (!name || curp.length !== 18 || whatsapp.length < 8 || !/^\S+@\S+\.\S+$/.test(email)) {
    return null;
  }

  return {
    curp,
    email,
    name,
    whatsapp,
  };
}

function normalizeStoredShopOrder(value: unknown): ShopOrder | null {
  const candidate = value as Partial<ShopOrder> | null;
  const status = candidate?.status;
  const amount = Number(candidate?.amount);
  const paidAmount = Number(candidate?.paidAmount ?? 0);
  const validStatuses: ShopOrder["status"][] = ["pending_payment", "payment_reported", "paid", "rejected"];
  const proof = candidate?.proof
    ? {
        id: candidate.proof.id,
        fileName: candidate.proof.fileName,
        contentType: candidate.proof.contentType,
        fileSize: candidate.proof.fileSize,
        status: candidate.proof.status,
        uploadedAt: candidate.proof.uploadedAt,
      }
    : null;

  if (
    typeof candidate?.id !== "string" ||
    typeof candidate?.reference !== "string" ||
    typeof candidate?.curp !== "string" ||
    typeof candidate?.participantName !== "string" ||
    typeof candidate?.academyName !== "string" ||
    typeof candidate?.venue !== "string" ||
    !validStatuses.includes(status as ShopOrder["status"]) ||
    !Number.isFinite(amount) ||
    !Number.isFinite(paidAmount)
  ) {
    return null;
  }

  return {
    id: candidate.id,
    accessToken: typeof candidate.accessToken === "string" ? candidate.accessToken : null,
    curp: normalizeCurp(candidate.curp),
    participantName: candidate.participantName,
    academyName: candidate.academyName,
    venue: candidate.venue,
    reference: candidate.reference,
    paymentReference: typeof candidate.paymentReference === "string" ? candidate.paymentReference : undefined,
    amount,
    paidAmount,
    status: status as ShopOrder["status"],
    lineItems: Array.isArray(candidate.lineItems) ? candidate.lineItems as ShopOrderLineItem[] : [],
    proof,
    buyerName: typeof candidate.buyerName === "string" ? candidate.buyerName : null,
    buyerEmail: typeof candidate.buyerEmail === "string" ? candidate.buyerEmail : null,
    buyerPhone: typeof candidate.buyerPhone === "string" ? candidate.buyerPhone : null,
    buyerPhoneNumber: typeof candidate.buyerPhoneNumber === "string" ? candidate.buyerPhoneNumber : null,
  };
}

function readCheckoutCookie(name: string): PersistedShopCheckout | null {
  const storedValue = readCookieValue(name);

  if (!storedValue) {
    return null;
  }

  try {
    const parsedValue = JSON.parse(decodeURIComponent(storedValue)) as Partial<PersistedShopCheckout>;
    const buyerData = normalizeStoredBuyerData(parsedValue.buyerData);
    const order = normalizeStoredShopOrder(parsedValue.order);

    return buyerData && order ? { buyerData, order } : null;
  } catch {
    return null;
  }
}

function writeCheckoutCookie(name: string, buyerData: BuyerData, order: ShopOrder) {
  const storedBuyerData = normalizeStoredBuyerData(buyerData);
  const storedOrder = normalizeStoredShopOrder(order);

  if (!storedBuyerData || !storedOrder) {
    clearCookieValue(name);
    return;
  }

  writeCookieValue(name, JSON.stringify({ buyerData: storedBuyerData, order: storedOrder }));
}

function isCurrentTicketCheckout(orderId: string) {
  const saved = readCheckoutCookie(ticketCheckoutCookieName);
  return !saved || saved.order.id === orderId;
}

function normalizePhone(value: string) {
  return value.replace(/\D/g, "").slice(0, 15);
}

function normalizeCurp(value: string) {
  return value.replace(/[^a-zA-Z0-9]/g, "").slice(0, 18).toUpperCase();
}

function getLinkedShopOrderLookup() {
  if (typeof window === "undefined") {
    return null;
  }

  const params = new URLSearchParams(window.location.search);
  const orderId = params.get("orderId")?.trim() ?? "";
  const accessToken = params.get("accessKey")?.trim() ?? "";

  return accessToken && orderId ? { accessToken, orderId } : null;
}

function getBuyerDataFromShopOrder(order: ShopOrder, fallback?: BuyerData): BuyerData {
  return {
    curp: normalizeCurp(order.curp),
    email: order.buyerEmail?.trim() || fallback?.email || "",
    name: order.buyerName?.trim() || fallback?.name || order.participantName,
    whatsapp: normalizePhone(order.buyerPhoneNumber || order.buyerPhone || fallback?.whatsapp || ""),
  };
}

async function requestShopApi<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    ...init,
  });
  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const message = payload?.error?.message || payload?.message || "No pudimos completar la operación.";
    throw new Error(message);
  }

  return payload as T;
}

function getPaymentProofFileError(file: File) {
  if (file.size > maxPaymentProofBytes) {
    return "El comprobante debe pesar menos de 1.8 MB.";
  }

  if (!allowedPaymentProofTypes.includes(file.type)) {
    return "Sube una imagen JPG, PNG, WEBP o un PDF.";
  }

  return "";
}

function readPaymentProofFile(file: File) {
  return new Promise<{ contentType: string; dataUrl: string; fileName: string; fileSize: number }>((resolve, reject) => {
    const validationError = getPaymentProofFileError(file);

    if (validationError) {
      reject(new Error(validationError));
      return;
    }

    const reader = new FileReader();

    reader.onerror = () => reject(new Error("No pudimos leer el comprobante."));
    reader.onload = () => {
      resolve({
        contentType: file.type,
        dataUrl: String(reader.result || ""),
        fileName: file.name,
        fileSize: file.size,
      });
    };
    reader.readAsDataURL(file);
  });
}

function getShopPaymentReference(order?: Pick<ShopOrder, "curp" | "lineItems" | "paymentReference" | "reference"> | null) {
  if (!order) {
    return "";
  }

  if (order.paymentReference) {
    return order.paymentReference;
  }

  const prefix = getShopPaymentReferencePrefix(order.lineItems ?? []);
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
  const curpPrefix = normalizeCurp(order.curp).slice(0, 4) || "PAGO";

  return `${prefix}-${curpPrefix}${trailingCode || "0000"}`;
}

function getShopPaymentReferencePrefix(lineItems: ShopOrderLineItem[]) {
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

function getMediaLineTitle(line: MediaParticipantLookupLine) {
  return line.title || getMediaLineSubgenreLabel(line) || mediaGenreLabels[line.genre] || "Coreografía";
}

function getMediaLineSubgenreLabel(line: Pick<MediaParticipantLookupLine, "subgenre" | "subgenreDetail">) {
  const detail = line.subgenreDetail?.trim();

  if (line.subgenre === "open_otro" && detail) {
    return `OPEN: ${detail}`;
  }

  return mediaSubgenreLabels[line.subgenre] ?? line.subgenre;
}

function getMediaLineMeta(line: MediaParticipantLookupLine) {
  const parts = [
    mediaGenreLabels[line.genre] ?? line.genre,
    getMediaLineSubgenreLabel(line),
    mediaCategoryLabels[line.category] ?? line.category,
  ];

  if (line.level) {
    parts.push(mediaLevelLabels[line.level] ?? line.level);
  }

  const participantLabel = getMediaLineParticipantLabel(line);

  if (participantLabel) {
    parts.push(participantLabel);
  }

  return parts.join(" · ");
}

function getMediaCategoryLabel(category?: string | null) {
  const value = String(category || "").trim();
  return value ? mediaCategoryLabels[value] ?? value : "Sin categoría";
}

function getMediaDivisionLabel(division?: string | null) {
  const value = String(division || "").trim();
  return value ? mediaDivisionLabels[value] ?? value : "Sin división";
}

function getMediaPaymentTargetLabel(line: MediaParticipantLookupLine) {
  return [
    getMediaLineTitle(line),
    getMediaDivisionLabel(line.division),
    getMediaCategoryLabel(line.category),
  ].join(" · ");
}

function normalizeMediaDanceProductId(category: string): MediaProduct["id"] | "" {
  const normalizedCategory = category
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

function isMediaLineCompatibleWithProduct(productId: MediaProduct["id"], line: MediaParticipantLookupLine) {
  return normalizeMediaDanceProductId(line.category) === productId;
}

function getCompatibleMediaLines(productId: MediaProduct["id"], lines: MediaParticipantLookupLine[]) {
  return lines.filter((line) => isMediaLineCompatibleWithProduct(productId, line));
}

function getMediaLineParticipantCount(line?: MediaParticipantLookupLine | null) {
  const participantCount = Number(line?.participantCount ?? 0);
  return Number.isFinite(participantCount) && participantCount > 0 ? participantCount : 0;
}

function getMediaPackagePrice(product: MediaProduct, line?: MediaParticipantLookupLine | null) {
  if (product.id !== "group") {
    return product.price;
  }

  const participantCount = getMediaLineParticipantCount(line);
  const extraParticipantCount = Math.max(0, participantCount - mediaGroupBaseParticipantCount);
  return product.price + extraParticipantCount * mediaGroupExtraParticipantPrice;
}

function getMediaProductPriceLabel(product: MediaProduct) {
  return product.id === "group" ? `Desde ${formatCurrency(product.price)}` : formatCurrency(product.price);
}

function getMediaCartLinePriceLabel(
  line: MediaCartItem & { product: MediaProduct },
  selections: Array<MediaSelectionSlot & { dance: MediaParticipantLookupLine }>,
) {
  if (line.product.id !== "group") {
    return `${formatCurrency(line.product.price)} por paquete`;
  }

  const selectedGroups = selections.filter((selection) => selection.productId === line.product.id);

  if (!selectedGroups.length) {
    return `${formatCurrency(line.product.price)} base para 4 personas`;
  }

  if (selectedGroups.length < line.quantity) {
    return `Desde ${formatCurrency(line.product.price)}; final al elegir coreografías`;
  }

  const groupPrices = selectedGroups.map((selection) => getMediaPackagePrice(line.product, selection.dance));
  const uniquePrices = Array.from(new Set(groupPrices));

  return uniquePrices.length === 1
    ? `${formatCurrency(uniquePrices[0])} por paquete seleccionado`
    : `${formatCurrency(groupPrices.reduce((sum, price) => sum + price, 0))} en paquetes seleccionados`;
}

function getMediaLineParticipantLabel(line: MediaParticipantLookupLine) {
  const participantCount = getMediaLineParticipantCount(line);
  return participantCount > 0
    ? `${participantCount} ${participantCount === 1 ? "participante" : "participantes"}`
    : "";
}

function getMediaSelectionKey(productId: MediaProduct["id"], position: number) {
  return `${productId}:${position}`;
}

function buildInitialMediaDanceSelections(slots: MediaSelectionSlot[], lines: MediaParticipantLookupLine[]) {
  return slots.reduce<Record<string, string>>((selections, slot) => {
    const compatibleLines = getCompatibleMediaLines(slot.productId, lines);

    if (compatibleLines.length === 1) {
      selections[slot.key] = compatibleLines[0].id;
    }

    return selections;
  }, {});
}

function getShopOrderMediaTargets(order?: ShopOrder | null) {
  return (order?.lineItems ?? [])
    .filter((lineItem) => lineItem.itemType === "media" || lineItem.productCategory === "Fotografía y video")
    .map((lineItem) => {
      const titleParts = String(lineItem.title || "").split(" · ");
      const danceTitle = lineItem.danceTitle || titleParts[titleParts.length - 1] || "Coreografía";
      const danceCategory = lineItem.danceCategory || getMediaCategoryFromProductId(lineItem.productId);

      return [
        danceTitle,
        getMediaDivisionLabel(lineItem.danceDivision ?? lineItem.division),
        getMediaCategoryLabel(danceCategory),
      ].join(" · ");
    });
}

function getMediaCategoryFromProductId(productId?: string | null) {
  const normalizedProductId = String(productId || "").toLowerCase();

  if (normalizedProductId.includes("solo")) {
    return "solo";
  }

  if (normalizedProductId.includes("duo")) {
    return "duo";
  }

  if (normalizedProductId.includes("trio")) {
    return "trio";
  }

  if (normalizedProductId.includes("group")) {
    return "grupo";
  }

  return "";
}

function getMediaVenueLabel(venue?: string | null) {
  return venue ? mediaVenueLabels[venue] ?? venue : "Sede pendiente";
}

function getShopModeFromHash() {
  if (typeof window === "undefined") {
    return "media";
  }

  const normalizedHash = window.location.hash.toLowerCase();
  return normalizedHash === "#boletos" || normalizedHash === "#taquilla" ? "tickets" : "media";
}

function useShopMode(initialMode?: ShopMode) {
  const [shopMode, setShopMode] = useState<ShopMode>(() => initialMode ?? getShopModeFromHash());

  useEffect(() => {
    if (initialMode) {
      setShopMode(initialMode);
      return undefined;
    }

    const updateShopMode = () => setShopMode(getShopModeFromHash());

    window.addEventListener("hashchange", updateShopMode);
    return () => window.removeEventListener("hashchange", updateShopMode);
  }, [initialMode]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [shopMode]);

  return shopMode;
}

export function ShopPage({ initialMode }: { initialMode?: ShopMode }) {
  const shopMode = useShopMode(initialMode);
  const ticketSalesClosed = useTicketSalesClosed();

  if (shopMode === "media") {
    return <PhotoVideoShopPage />;
  }

  return <TicketShopPage salesClosed={ticketSalesClosed} />;
}

function ShopTicketQrCard({ ticket }: { ticket: ShopEventTicket }) {
  const [qrDataUrl, setQrDataUrl] = useState("");

  useEffect(() => {
    let isCancelled = false;

    void QRCode.toDataURL(ticket.qrPayload, {
      color: { dark: "#181818", light: "#ffffff" },
      errorCorrectionLevel: "H",
      margin: 1,
      width: 360,
    }).then((dataUrl) => {
      if (!isCancelled) {
        setQrDataUrl(dataUrl);
      }
    });

    return () => {
      isCancelled = true;
    };
  }, [ticket.qrPayload]);

  return (
    <article className="ticket-shop-access-card">
      <div className="ticket-shop-access-card__qr">
        {qrDataUrl ? <img alt={`Código QR del boleto ${ticket.ticketCode}`} src={qrDataUrl} /> : <QrCode aria-hidden="true" size={48} />}
      </div>
      <div className="ticket-shop-access-card__copy">
        <span>Boleto {ticket.ticketNumber}</span>
        <strong>{ticket.ticketLabel}</strong>
        <code>{ticket.ticketCode}</code>
        <small className={`is-${ticket.status}`}>
          {ticket.status === "used" ? "Utilizado" : ticket.status === "cancelled" ? "Cancelado" : "Listo para ingresar"}
        </small>
      </div>
    </article>
  );
}

function TicketShopPage({ salesClosed }: { salesClosed: boolean }) {
  const isSinglePassPresale = useSinglePassPresale();
  const ticketProducts = useMemo(() => getTicketProducts(isSinglePassPresale), [isSinglePassPresale]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSalesClosedNoticeOpen, setIsSalesClosedNoticeOpen] = useState(false);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({
    block: blockOptions[0]?.id ?? "",
    day: dayOptions[0]?.id ?? "",
  });
  const [draftQuantities, setDraftQuantities] = useState<Record<string, number>>({
    block: 1,
    day: 1,
    full: 1,
  });
  const [cartItems, setCartItems] = useState<TicketCartItem[]>(() => (
    readCartCookie(ticketCartCookieName, normalizeStoredTicketCartItem)
  ));
  const [linkedOrderLookup] = useState(() => getLinkedShopOrderLookup());
  const [isNewPurchase] = useState(() => (
    typeof window !== "undefined" && !linkedOrderLookup && new URLSearchParams(window.location.search).get("compra") === "nueva"
  ));
  const [storedCheckout] = useState(() => (
    linkedOrderLookup || isNewPurchase ? null : readCheckoutCookie(ticketCheckoutCookieName)
  ));
  const [buyerData, setBuyerData] = useState<BuyerData>(() => storedCheckout?.buyerData ?? {
    curp: "",
    email: "",
    name: "",
    whatsapp: "",
  });
  const [buyerError, setBuyerError] = useState("");
  const [proofError, setProofError] = useState("");
  const [isBuyerConfirmed, setIsBuyerConfirmed] = useState(Boolean(storedCheckout?.order.accessToken));
  const [isCreatingOrder, setIsCreatingOrder] = useState(false);
  const [isUploadingProof, setIsUploadingProof] = useState(false);
  const [isTicketPdfLoading, setIsTicketPdfLoading] = useState(false);
  const [orderReference, setOrderReference] = useState(getShopPaymentReference(storedCheckout?.order));
  const [proofFileName, setProofFileName] = useState(storedCheckout?.order.proof?.fileName ?? "");
  const [proofMessage, setProofMessage] = useState(
    storedCheckout?.order ? "Orden recuperada. Usa esta referencia como concepto de transferencia." : "",
  );
  const [isProofSubmitted, setIsProofSubmitted] = useState(Boolean(storedCheckout?.order.proof));
  const [selectedProofFile, setSelectedProofFile] = useState<File | null>(null);
  const [shopOrder, setShopOrder] = useState<ShopOrder | null>(storedCheckout?.order ?? null);
  const existingOrderOnly = Boolean(linkedOrderLookup || (salesClosed && shopOrder?.accessToken));
  const proofInputRef = useRef<HTMLInputElement | null>(null);
  const selectedPaymentMethod = ticketPaymentMethods[0];
  const cartLines = useMemo(
    () =>
      cartItems.map((item) => {
        const product = ticketProducts.find((product) => product.id === item.productId) ?? ticketProducts[0];
        return {
          ...item,
          option: getOption(product, item.optionId),
          product,
        };
      }),
    [cartItems, ticketProducts],
  );
  const ticketCount = cartLines.reduce((total, line) => total + line.quantity, 0);
  const total = cartLines.reduce((sum, line) => sum + line.product.price * line.quantity, 0);
  const hasUploadedProof = (Boolean(shopOrder?.proof) || isProofSubmitted) && shopOrder?.status !== "rejected";

  useEffect(() => {
    const target = linkedOrderLookup ?? (storedCheckout?.order.accessToken ? {
      accessToken: storedCheckout.order.accessToken,
      orderId: storedCheckout.order.id,
    } : null);

    if (!target) {
      return;
    }

    let isCancelled = false;

    void requestShopApi<{ order: ShopOrder }>("/api/registration/shop/order/lookup", {
      body: JSON.stringify(target),
      method: "POST",
    })
      .then(({ order }) => {
        if (isCancelled) {
          return;
        }

        const recoveredBuyerData = getBuyerDataFromShopOrder(order, storedCheckout?.buyerData);

        setShopOrder(order);
        setBuyerData(recoveredBuyerData);
        setOrderReference(getShopPaymentReference(order));
        setProofFileName(order.proof?.fileName ?? "");
        setIsProofSubmitted(Boolean(order.proof));
        setIsBuyerConfirmed(true);
        setProofMessage(
          order.status === "paid" && order.tickets?.length
            ? "Pago aprobado. Tus accesos con QR ya están disponibles."
            : "Orden recuperada. Consulta aquí el estado de tu pago.",
        );
        if (isCurrentTicketCheckout(order.id)) {
          writeCheckoutCookie(ticketCheckoutCookieName, recoveredBuyerData, order);
        }
      })
      .catch((error) => {
        if (!isCancelled && linkedOrderLookup) {
          setBuyerError(error instanceof Error ? error.message : "No pudimos recuperar los boletos.");
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [linkedOrderLookup, storedCheckout]);

  useEffect(() => {
    const orderId = shopOrder?.id;
    const accessToken = shopOrder?.accessToken;
    const status = shopOrder?.status;

    if (!orderId || !accessToken || !status || status === "paid") {
      return undefined;
    }

    let isCancelled = false;
    const refreshOrder = () => {
      void requestShopApi<{ order: ShopOrder }>("/api/registration/shop/order/lookup", {
        body: JSON.stringify({ accessToken, orderId }),
        method: "POST",
      }).then(({ order }) => {
        if (isCancelled) {
          return;
        }

        const recoveredBuyerData = getBuyerDataFromShopOrder(order);
        setShopOrder(order);
        setBuyerData(recoveredBuyerData);
        setOrderReference(getShopPaymentReference(order));
        setProofFileName(order.proof?.fileName ?? "");
        setIsProofSubmitted(Boolean(order.proof));
        if (isCurrentTicketCheckout(order.id)) {
          writeCheckoutCookie(ticketCheckoutCookieName, recoveredBuyerData, order);
        }

        if (order.status === "paid" && order.tickets?.length) {
          setProofMessage("Pago aprobado. Tus accesos con QR ya están disponibles.");
        }
      }).catch(() => undefined);
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        refreshOrder();
      }
    };

    refreshOrder();
    const interval = window.setInterval(refreshOrder, 15000);
    window.addEventListener("focus", refreshOrder);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      isCancelled = true;
      window.clearInterval(interval);
      window.removeEventListener("focus", refreshOrder);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [isSinglePassPresale, shopOrder?.accessToken, shopOrder?.id, shopOrder?.status]);

  useEffect(() => {
    if (!linkedOrderLookup) writeCartCookie(ticketCartCookieName, cartItems);
  }, [cartItems, linkedOrderLookup]);

  useEffect(() => {
    if (existingOrderOnly || (!isCartOpen && !isSalesClosedNoticeOpen)) {
      return undefined;
    }

    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (isSalesClosedNoticeOpen) {
          setIsSalesClosedNoticeOpen(false);
        } else {
          setIsCartOpen(false);
        }
      }
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [existingOrderOnly, isCartOpen, isSalesClosedNoticeOpen]);

  const clearPaymentProof = () => {
    setProofError("");
    setProofFileName("");
    setProofMessage("");
    setIsProofSubmitted(false);
    setSelectedProofFile(null);
    if (proofInputRef.current) {
      proofInputRef.current.value = "";
    }
  };

  const markCheckoutDirty = () => {
    setIsBuyerConfirmed(false);
    setOrderReference("");
    setShopOrder(null);
    clearCookieValue(ticketCheckoutCookieName);
    clearPaymentProof();
  };

  const markCartUpdated = () => {
    setBuyerError("");
    if (isBuyerConfirmed) {
      markCheckoutDirty();
      return;
    }

    clearPaymentProof();
  };

  const updateDraftQuantity = (productId: TicketProduct["id"], step: number) => {
    setDraftQuantities((current) => {
      const nextQuantity = Math.min(Math.max((current[productId] ?? 1) + step, 1), 20);
      return { ...current, [productId]: nextQuantity };
    });
  };

  const addTicket = (product: TicketProduct) => {
    if (salesClosed) {
      setIsSalesClosedNoticeOpen(true);
      return;
    }

    const optionId = product.options?.length ? selectedOptions[product.id] : undefined;
    const quantity = draftQuantities[product.id] ?? 1;
    const itemId = getCartItemId(product.id, optionId);

    const existingItem = cartItems.find((item) => item.id === itemId);

    setCartItems(
      existingItem
        ? cartItems.map((item) => (
          item.id === itemId ? { ...item, quantity: Math.min(item.quantity + quantity, 99) } : item
        ))
        : [...cartItems, { id: itemId, optionId, productId: product.id, quantity }],
    );
    setIsCartOpen(true);
    markCartUpdated();
  };

  const changeCartQuantity = (itemId: string, step: number) => {
    if (salesClosed && step > 0) {
      setIsSalesClosedNoticeOpen(true);
      return;
    }

    setCartItems(
      cartItems
        .map((item) => (item.id === itemId ? { ...item, quantity: item.quantity + step } : item))
        .filter((item) => item.quantity > 0),
    );
    markCartUpdated();
  };

  const removeCartItem = (itemId: string) => {
    setCartItems(cartItems.filter((item) => item.id !== itemId));
    markCartUpdated();
  };

  const updateBuyerData = (field: keyof BuyerData) => (event: ChangeEvent<HTMLInputElement>) => {
    const value = field === "whatsapp"
      ? normalizePhone(event.target.value)
      : field === "curp"
        ? normalizeCurp(event.target.value)
        : event.target.value;
    setBuyerData((current) => ({ ...current, [field]: value }));
    setBuyerError("");
    if (isBuyerConfirmed) {
      markCheckoutDirty();
    }
  };

  const handleBuyerSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (salesClosed) {
      setIsSalesClosedNoticeOpen(true);
      return;
    }

    if (ticketCount === 0) {
      setBuyerError("Agrega al menos un boleto al carrito.");
      return;
    }

    if (!buyerData.name.trim()) {
      setBuyerError("Ingresa el nombre del titular o responsable.");
      return;
    }

    if (normalizeCurp(buyerData.curp).length !== 18) {
      setBuyerError("Ingresa la CURP completa del participante.");
      return;
    }

    if (normalizePhone(buyerData.whatsapp).length < 8) {
      setBuyerError("Ingresa un WhatsApp válido.");
      return;
    }

    if (!/^\S+@\S+\.\S+$/.test(buyerData.email.trim())) {
      setBuyerError("Ingresa un correo válido.");
      return;
    }

    const confirmedBuyerData = {
      curp: normalizeCurp(buyerData.curp),
      email: buyerData.email.trim(),
      name: buyerData.name.trim(),
      whatsapp: normalizePhone(buyerData.whatsapp),
    };

    setIsCreatingOrder(true);
    setBuyerError("");
    setProofError("");
    setProofMessage("");

    try {
      const payload = await requestShopApi<{ order: ShopOrder }>("/api/registration/shop/order", {
        body: JSON.stringify({
          buyerEmail: confirmedBuyerData.email,
          buyerName: confirmedBuyerData.name,
          buyerPhoneCountryCode: "+52",
          buyerPhoneNumber: confirmedBuyerData.whatsapp,
          curp: confirmedBuyerData.curp,
          items: cartLines.map((line) => ({
            optionId: line.optionId,
            optionLabel: line.option?.label,
            productId: line.product.id,
            quantity: line.quantity,
          })),
        }),
        method: "POST",
      });

      setShopOrder(payload.order);
      setBuyerData(confirmedBuyerData);
      setOrderReference(getShopPaymentReference(payload.order));
      setIsBuyerConfirmed(true);
      setProofFileName(payload.order.proof?.fileName ?? "");
      setIsProofSubmitted(Boolean(payload.order.proof));
      writeCheckoutCookie(ticketCheckoutCookieName, confirmedBuyerData, payload.order);
      if (isNewPurchase) {
        window.history.replaceState(window.history.state, "", "/taquilla");
      }
      setProofMessage("Orden generada. Usa esta referencia como concepto de transferencia.");
    } catch (error) {
      setBuyerError(error instanceof Error ? error.message : "No pudimos generar la orden.");
    } finally {
      setIsCreatingOrder(false);
    }
  };

  const handleProofFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0] ?? null;

    if (hasUploadedProof) {
      setSelectedProofFile(null);
      input.value = "";
      return;
    }

    if (!file) {
      setSelectedProofFile(null);
      setProofError("");
      setProofMessage("");
      return;
    }

    if (!shopOrder) {
      setSelectedProofFile(null);
      setProofError("Primero genera la orden de pago.");
      setProofMessage("");
      input.value = "";
      return;
    }

    const validationError = getPaymentProofFileError(file);

    if (validationError) {
      setSelectedProofFile(null);
      setProofError(validationError);
      setProofMessage("");
      input.value = "";
      return;
    }

    setSelectedProofFile(file);
    setBuyerError("");
    setProofError("");
    setProofMessage("");
    input.value = "";
  };

  const handleProofSubmit = async () => {
    if (hasUploadedProof) {
      setSelectedProofFile(null);
      return;
    }

    if (!selectedProofFile) {
      proofInputRef.current?.click();
      return;
    }

    if (!shopOrder) {
      setProofError("Primero genera la orden de pago.");
      return;
    }

    if (!shopOrder.accessToken) {
      setProofError("No pudimos validar el acceso a esta orden. Vuelve a generarla desde el carrito.");
      return;
    }

    const file = selectedProofFile;

    setIsUploadingProof(true);
    setBuyerError("");
    setProofError("");
    setProofMessage("");

    try {
      const proof = await readPaymentProofFile(file);
      const payload = await requestShopApi<{ order: ShopOrder }>("/api/registration/shop/order/proof", {
        body: JSON.stringify({
          ...proof,
          accessToken: shopOrder.accessToken,
          orderId: shopOrder.id,
        }),
        method: "POST",
      });

      setShopOrder(payload.order);
      setOrderReference(getShopPaymentReference(payload.order));
      setProofFileName(payload.order.proof?.fileName ?? file.name);
      setIsProofSubmitted(true);
      setSelectedProofFile(null);
      if (isCurrentTicketCheckout(payload.order.id)) {
        setCartItems([]);
        clearCookieValue(ticketCartCookieName);
        writeCheckoutCookie(ticketCheckoutCookieName, buyerData, payload.order);
      }
      setProofMessage("Comprobante cargado. Administración revisará tu pago y te contactará por WhatsApp.");
    } catch (error) {
      setProofError(error instanceof Error ? error.message : "No pudimos subir el comprobante.");
    } finally {
      setIsUploadingProof(false);
    }
  };

  const handleDownloadTicketsPdf = async () => {
    if (!shopOrder?.tickets?.length) {
      return;
    }

    setIsTicketPdfLoading(true);
    setProofError("");

    try {
      const pdf = await createTicketsPdfBlob(shopOrder);

      if (!pdf) {
        throw new Error("No pudimos generar el PDF de boletos.");
      }

      downloadBlob(pdf, `boletos-${getShopPaymentReference(shopOrder).toLowerCase()}.pdf`);
    } catch (error) {
      setProofError(error instanceof Error ? error.message : "No pudimos generar el PDF de boletos.");
    } finally {
      setIsTicketPdfLoading(false);
    }
  };

  const renderBoxOfficeIntro = () => (
    <section className="ticket-shop-how ticket-shop-how--intro" aria-labelledby="ticket-shop-title">
      <div>
        {salesClosed ? <p>Venta de boletos cerrada</p> : null}
        <h1 id="ticket-shop-title">Taquilla Oficial.</h1>
      </div>
      {salesClosed ? null : (
        <div className="ticket-shop-how__grid">
          {boxOfficeSteps.map((step) => {
            const StepIcon = step.icon;

            return (
              <article key={step.title}>
                <StepIcon aria-hidden="true" size={24} />
                <strong>{step.title}</strong>
                {step.bullets ? (
                  <ul>
                    {step.bullets.map((bullet) => (
                      <li key={bullet}>{bullet}</li>
                    ))}
                  </ul>
                ) : (
                  <span>{step.text}</span>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );

  const renderTransferCheckout = () => (
    <section className="ticket-shop-payment" aria-label="Checkout por transferencia" aria-live="polite">
      <header>
        {shopOrder?.status === "paid" || existingOrderOnly ? (
          <a
            className="ticket-shop-payment__return"
            href="/taquilla?compra=nueva"
            onClick={() => {
              if (shopOrder && isCurrentTicketCheckout(shopOrder.id)) clearCookieValue(ticketCartCookieName);
            }}
          >
            <ArrowLeft aria-hidden="true" size={17} />
            {shopOrder?.status === "paid" && !salesClosed ? "Comprar más boletos" : "Volver a la taquilla"}
          </a>
        ) : <CreditCard aria-hidden="true" size={22} />}
        <span>Checkout</span>
      </header>

      <div className="ticket-shop-payment__summary">
        <span>Total final</span>
        <strong>{formatCurrency(shopOrder?.amount ?? total)}</strong>
        <small>Referencia: {orderReference}</small>
      </div>

      {shopOrder?.status === "paid" && shopOrder.tickets?.length ? (
        <section className="ticket-shop-accesses" aria-label="Boletos con código QR">
          <header>
            <div>
              <QrCode aria-hidden="true" size={24} />
              <span>
                <strong>Tus accesos están listos</strong>
                <small>Presenta un QR por persona en la entrada.</small>
              </span>
            </div>
            <button disabled={isTicketPdfLoading} onClick={handleDownloadTicketsPdf} type="button">
              <Download aria-hidden="true" size={18} />
              {isTicketPdfLoading ? "Generando..." : "Descargar PDF"}
            </button>
          </header>
          <div className="ticket-shop-accesses__grid">
            {shopOrder.tickets.map((ticket) => <ShopTicketQrCard key={ticket.id} ticket={ticket} />)}
          </div>
          {proofError ? <p className="ticket-shop-proof__error" role="alert">{proofError}</p> : null}
        </section>
      ) : salesClosed ? (
        <div className="ticket-shop-proof ticket-shop-proof--closed" role="status">
          <strong>La taquilla de esta edición está cerrada.</strong>
          <p>Esta orden se conserva para consulta, pero ya no acepta pagos ni comprobantes.</p>
          <a className="ticket-shop-add ticket-shop-proof__media-link" href="/tienda/foto-video">
            Adquirir Foto y Video <ArrowRight aria-hidden="true" size={18} />
          </a>
        </div>
      ) : (
        <>
          <dl className="ticket-shop-payment__details">
            {selectedPaymentMethod.rows.map((row) => (
              <div key={`${selectedPaymentMethod.id}-${row.label}`}>
                <dt>{row.label}</dt>
                <dd>{row.value}</dd>
              </div>
            ))}
            <div>
              <dt>Concepto / referencia</dt>
              <dd>{orderReference}</dd>
            </div>
          </dl>

          {hasUploadedProof ? (
            <div className="ticket-shop-proof">
              <strong>Comprobante cargado</strong>
              {proofFileName ? <p>{proofFileName}</p> : null}
              {proofMessage ? <p>{proofMessage}</p> : null}
            </div>
          ) : (
            <div className="ticket-shop-proof">
              <header className="ticket-shop-proof__header">
                <UploadCloud aria-hidden="true" size={30} />
                <strong>Subir comprobante de pago</strong>
                <span>JPG, PNG, WEBP o PDF menor a 1.8 MB</span>
              </header>
              <input
                accept={paymentProofAccept}
                onChange={handleProofFileChange}
                ref={proofInputRef}
                type="file"
              />
              {selectedProofFile ? (
                <p className="ticket-shop-proof__selection">
                  <span>Archivo seleccionado</span>
                  <strong>{selectedProofFile.name}</strong>
                </p>
              ) : null}
              <button disabled={isUploadingProof} onClick={handleProofSubmit} type="button">
                {selectedProofFile ? <ArrowRight aria-hidden="true" size={20} /> : <UploadCloud aria-hidden="true" size={20} />}
                {isUploadingProof
                  ? "Enviando..."
                  : selectedProofFile
                    ? "Confirmar pago y enviar comprobante"
                    : "Seleccionar comprobante"}
              </button>
              {proofError ? <p className="ticket-shop-proof__error" role="alert">{proofError}</p> : null}
              {selectedProofFile ? (
                <button
                  className="ticket-shop-proof__change"
                  disabled={isUploadingProof}
                  onClick={() => proofInputRef.current?.click()}
                  type="button"
                >
                  Cambiar archivo
                </button>
              ) : null}
              {proofMessage ? <p>{proofMessage}</p> : null}
            </div>
          )}
        </>
      )}

      <div className="ticket-shop-confirmation-note">
        <ShieldCheck aria-hidden="true" size={21} />
        <span>
          {shopOrder?.status === "paid"
            ? "Cada QR es individual y sólo puede utilizarse una vez."
            : salesClosed
              ? "Foto y Video continúa disponible en la Tienda Oficial."
              : "Al confirmarse el pago, se enviará el QR con sus accesos por WhatsApp o correo. Puede tardar hasta 2 días hábiles."}
        </span>
      </div>
    </section>
  );

  if (existingOrderOnly) {
    return (
      <main className="ticket-shop-page levitate-home-redesign">
        <LevitateHeader activeLabel="Tienda" tone="light" useRootLinks variant="pill" />
        <section className="ticket-shop ticket-shop--existing-order" aria-label="Pago de orden existente">
          <div className="ticket-shop-existing-order">
            {shopOrder && isBuyerConfirmed ? renderTransferCheckout() : (
              <p className={buyerError ? "ticket-shop-existing-order__error" : undefined} role={buyerError ? "alert" : "status"}>
                {buyerError || "Cargando tu orden…"}
              </p>
            )}
          </div>
        </section>
        <LevitateFooter useRootLinks />
      </main>
    );
  }

  const renderSalesClosedNotice = () => (
    isSalesClosedNoticeOpen ? (
      <div
        className="ticket-shop-closed-notice"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) {
            setIsSalesClosedNoticeOpen(false);
          }
        }}
        role="presentation"
      >
        <section
          aria-describedby="ticket-shop-closed-description"
          aria-labelledby="ticket-shop-closed-title"
          aria-modal="true"
          className="ticket-shop-closed-notice__dialog"
          role="dialog"
        >
          <button
            aria-label="Cerrar aviso"
            autoFocus
            className="ticket-shop-closed-notice__close"
            onClick={() => setIsSalesClosedNoticeOpen(false)}
            type="button"
          >
            <X aria-hidden="true" size={22} />
          </button>
          <span className="ticket-shop-closed-notice__icon">
            <Ticket aria-hidden="true" size={28} />
          </span>
          <p>Taquilla digital</p>
          <h2 id="ticket-shop-closed-title">
            <span>¡Gracias por ser parte</span>
            <strong>de esta edición!</strong>
          </h2>
          <p id="ticket-shop-closed-description">La venta de boletos digitales ha concluido.</p>
          <button
            className="ticket-shop-closed-notice__action"
            onClick={() => setIsSalesClosedNoticeOpen(false)}
            type="button"
          >
            Entendido
          </button>
        </section>
      </div>
    ) : null
  );

  return (
    <main className="ticket-shop-page levitate-home-redesign">
      <LevitateHeader activeLabel="Tienda" tone="light" useRootLinks variant="pill" />

      <section className="ticket-shop" id="boletos" aria-labelledby="ticket-shop-title">
        {renderBoxOfficeIntro()}

        <div className="ticket-shop__layout">
          <div className="ticket-shop__main">
            <section className="ticket-shop-deadline ticket-shop-deadline--inline" aria-label="Información de compra">
              {salesClosed ? <Ticket aria-hidden="true" size={22} /> : <CalendarDays aria-hidden="true" size={22} />}
              <span className="ticket-shop-deadline__copy">
                {salesClosed ? (
                  <span><strong>Venta cerrada.</strong> El catálogo se muestra solo como referencia.</span>
                ) : (
                  <>
                    <span>Venta digital hasta hoy, <strong>4:00 p. m. (CDMX).</strong></span>
                    <TicketSalesCountdown />
                  </>
                )}
              </span>
              {salesClosed ? (
                <a className="ticket-shop-add ticket-shop-media-cta" href="/tienda/foto-video">
                  Foto y Video <ArrowRight aria-hidden="true" size={18} />
                </a>
              ) : (
                <button
                  aria-controls="ticket-shop-checkout"
                  aria-expanded={isCartOpen}
                  className={`ticket-shop-cart-trigger ticket-shop-cart-trigger--inline${isCartOpen ? " is-hidden" : ""}`}
                  onClick={() => setIsCartOpen(true)}
                  type="button"
                >
                  <ShoppingCart aria-hidden="true" size={19} />
                  <span>Carrito</span>
                  <strong>{ticketCount}</strong>
                </button>
              )}
            </section>

            <section className="ticket-shop-products" aria-label="Tipos de boleto">
              {ticketProducts.map((product) => (
                <article className="ticket-shop-product" key={product.id}>
                  <div className="ticket-shop-product__copy">
                    <h2>{product.name}</h2>
                    <p>{product.description}</p>
                    <div className="ticket-shop-product__price">
                      <strong>{formatCurrency(product.price)}</strong>
                      {product.regularPrice ? <span>Normal {formatCurrency(product.regularPrice)}</span> : null}
                      {product.priceNote ? <small>{product.priceNote}</small> : null}
                    </div>
                  </div>

                  <div className="ticket-shop-product__controls">
                    {product.options ? (
                      <label>
                        <span>{product.selectionLabel}</span>
                        <select
                          disabled={salesClosed}
                          onChange={(event) => setSelectedOptions((current) => ({ ...current, [product.id]: event.target.value }))}
                          value={selectedOptions[product.id]}
                        >
                          {product.options.map((option) => (
                            <option key={option.id} value={option.id}>
                              {getTicketOptionSelectLabel(product, option)}
                            </option>
                          ))}
                        </select>
                      </label>
                    ) : (
                      <div className="ticket-shop-product__included">
                        <PackageCheck aria-hidden="true" size={18} />
                        <span>Incluye todos los bloques del evento.</span>
                      </div>
                    )}

                    <div className="ticket-shop-stepper" aria-label={`Cantidad de ${product.name}`}>
                      <button disabled={salesClosed} onClick={() => updateDraftQuantity(product.id, -1)} type="button">
                        <Minus aria-hidden="true" size={16} />
                      </button>
                      <strong>{draftQuantities[product.id] ?? 1}</strong>
                      <button disabled={salesClosed} onClick={() => updateDraftQuantity(product.id, 1)} type="button">
                        <Plus aria-hidden="true" size={16} />
                      </button>
                    </div>

                    <button className="ticket-shop-add" disabled={salesClosed} onClick={() => addTicket(product)} type="button">
                      {salesClosed ? "Venta cerrada" : "Agregar"}
                      {salesClosed ? <Ticket aria-hidden="true" size={18} /> : <ShoppingCart aria-hidden="true" size={18} />}
                    </button>
                  </div>
                </article>
              ))}
            </section>

          </div>
          <button
            className={`ticket-shop-cart-backdrop${isCartOpen ? " is-open" : ""}`}
            aria-label="Cerrar carrito"
            onClick={() => setIsCartOpen(false)}
            type="button"
          />

          <aside
            aria-label="Carrito y checkout"
            aria-modal="true"
            className={`ticket-shop-checkout${isCartOpen ? " is-open" : ""}`}
            id="ticket-shop-checkout"
            role="dialog"
          >
            <header className="ticket-shop-drawer-header">
              <div>
                <ShoppingCart aria-hidden="true" size={24} />
                <span>Carrito</span>
                <strong>{ticketCount} {ticketCount === 1 ? "boleto" : "boletos"}</strong>
              </div>
              <button onClick={() => setIsCartOpen(false)} type="button">
                <X aria-hidden="true" size={20} />
                Cerrar
              </button>
            </header>

            <section className="ticket-shop-cart">
              {cartLines.length ? (
                <div className="ticket-shop-cart__lines">
                  {cartLines.map((line) => (
                    <article className="ticket-shop-cart-line" key={line.id}>
                      <div>
                        <strong>{line.product.name}</strong>
                        <span>{line.option ? `${line.option.label} · ${line.option.detail}` : "Acceso completo"}</span>
                        <small>{formatCurrency(line.product.price)} c/u</small>
                      </div>
                      <div className="ticket-shop-cart-line__actions">
                        <button aria-label={`Quitar un ${line.product.name}`} onClick={() => changeCartQuantity(line.id, -1)} type="button">
                          <Minus aria-hidden="true" size={15} />
                        </button>
                        <b>{line.quantity}</b>
                        <button aria-label={`Agregar un ${line.product.name}`} onClick={() => changeCartQuantity(line.id, 1)} type="button">
                          <Plus aria-hidden="true" size={15} />
                        </button>
                        <button aria-label={`Eliminar ${line.product.name}`} onClick={() => removeCartItem(line.id)} type="button">
                          <Trash2 aria-hidden="true" size={15} />
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="ticket-shop-cart__empty">
                  <Ticket aria-hidden="true" size={32} />
                  <strong>Sin boletos todavía.</strong>
                  <span>Elige tus accesos para continuar a checkout.</span>
                </div>
              )}

              <dl className="ticket-shop-total">
                <div>
                  <dt>Total</dt>
                  <dd>{formatCurrency(total)}</dd>
                </div>
              </dl>
            </section>

            <form className="ticket-shop-buyer" onSubmit={handleBuyerSubmit}>
              <header>
                <ReceiptText aria-hidden="true" size={22} />
                <span>Datos del titular</span>
              </header>
              <div className="ticket-shop-buyer__notice">
                <Info aria-hidden="true" size={18} />
                <span>Asegúrate de tener acceso al WhatsApp y correo que registres: te enviaremos el enlace privado de tus boletos.</span>
              </div>
              <label>
                <span>Nombre del titular o responsable</span>
                <div>
                  <UserRound aria-hidden="true" size={17} />
                  <input autoComplete="name" onChange={updateBuyerData("name")} type="text" value={buyerData.name} />
                </div>
              </label>
              <label>
                <span>CURP del participante</span>
                <div>
                  <FileCheck2 aria-hidden="true" size={17} />
                  <input
                    autoCapitalize="characters"
                    autoComplete="off"
                    inputMode="text"
                    maxLength={18}
                    onChange={updateBuyerData("curp")}
                    type="text"
                    value={buyerData.curp}
                  />
                </div>
              </label>
              <label>
                <span>WhatsApp</span>
                <div>
                  <Phone aria-hidden="true" size={17} />
                  <input autoComplete="tel" inputMode="tel" onChange={updateBuyerData("whatsapp")} type="tel" value={buyerData.whatsapp} />
                </div>
              </label>
              <label>
                <span>Correo</span>
                <div>
                  <Mail aria-hidden="true" size={17} />
                  <input autoComplete="email" onChange={updateBuyerData("email")} type="email" value={buyerData.email} />
                </div>
              </label>
              {buyerError ? <p role="alert">{buyerError}</p> : null}
              {!isBuyerConfirmed ? (
                <button disabled={ticketCount === 0 || isCreatingOrder} type="submit">
                  {isCreatingOrder ? "Generando orden..." : "Continuar a checkout"} <ArrowRight aria-hidden="true" size={18} />
                </button>
              ) : null}
            </form>
            {isBuyerConfirmed && shopOrder ? renderTransferCheckout() : null}
          </aside>
        </div>

      </section>

      <LevitateFooter useRootLinks />
      {renderSalesClosedNotice()}
    </main>
  );
}

function PhotoVideoShopPage() {
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [draftQuantities, setDraftQuantities] = useState<Record<string, number>>({
    solo: 1,
    duo: 1,
    trio: 1,
    group: 1,
  });
  const [cartItems, setCartItems] = useState<MediaCartItem[]>(() => (
    readCartCookie(mediaCartCookieName, normalizeStoredMediaCartItem)
  ));
  const [storedCheckout] = useState<PersistedShopCheckout | null>(() => readCheckoutCookie(mediaCheckoutCookieName));
  const [buyerData, setBuyerData] = useState<BuyerData>(() => storedCheckout?.buyerData ?? {
    curp: "",
    email: "",
    name: "",
    whatsapp: "",
  });
  const [buyerError, setBuyerError] = useState("");
  const [proofError, setProofError] = useState("");
  const [isBuyerConfirmed, setIsBuyerConfirmed] = useState(Boolean(storedCheckout?.order.accessToken));
  const [isCreatingOrder, setIsCreatingOrder] = useState(false);
  const [isUploadingProof, setIsUploadingProof] = useState(false);
  const [isParticipantLookupLoading, setIsParticipantLookupLoading] = useState(false);
  const [orderReference, setOrderReference] = useState(getShopPaymentReference(storedCheckout?.order));
  const [participantLookup, setParticipantLookup] = useState<MediaParticipantLookup | null>(null);
  const [proofFileName, setProofFileName] = useState(storedCheckout?.order.proof?.fileName ?? "");
  const [proofMessage, setProofMessage] = useState(
    storedCheckout?.order ? "Orden recuperada. Usa esta referencia como concepto de transferencia." : "",
  );
  const [isProofSubmitted, setIsProofSubmitted] = useState(Boolean(storedCheckout?.order.proof));
  const [selectedProofFile, setSelectedProofFile] = useState<File | null>(null);
  const [selectedDanceIdsBySlot, setSelectedDanceIdsBySlot] = useState<Record<string, string>>({});
  const [shopOrder, setShopOrder] = useState<ShopOrder | null>(storedCheckout?.order ?? null);
  const [mediaFeatureSlideIndex, setMediaFeatureSlideIndex] = useState(0);
  const proofInputRef = useRef<HTMLInputElement | null>(null);
  const selectedPaymentMethod = photoVideoPaymentMethods[0];
  const cartLines = useMemo(
    () =>
      cartItems.map((item) => ({
        ...item,
        product: getMediaProduct(item.id),
      })),
    [cartItems],
	  );
	  const mediaItemCount = cartLines.reduce((total, line) => total + line.quantity, 0);
	  const mediaSelectionSlots = useMemo(
	    () =>
	      cartLines.flatMap((line) => (
        Array.from({ length: line.quantity }, (_, index) => ({
          key: getMediaSelectionKey(line.id, index),
          position: index + 1,
          product: line.product,
          productId: line.id,
          total: line.quantity,
        }))
      )),
    [cartLines],
  );
  const selectedMediaSelections = useMemo(() => {
    if (!participantLookup) {
      return [];
    }

    return mediaSelectionSlots
      .map((slot) => {
        const selectedDanceId = selectedDanceIdsBySlot[slot.key];
        const dance = participantLookup.lines.find((line) => line.id === selectedDanceId) ?? null;

        return dance && isMediaLineCompatibleWithProduct(slot.productId, dance) ? { ...slot, dance } : null;
      })
	      .filter((selection): selection is MediaSelectionSlot & { dance: MediaParticipantLookupLine } => Boolean(selection));
	  }, [mediaSelectionSlots, participantLookup, selectedDanceIdsBySlot]);
	  const total = mediaSelectionSlots.reduce((sum, slot) => {
	    const selection = selectedMediaSelections.find((selectedSelection) => selectedSelection.key === slot.key);
	    return sum + getMediaPackagePrice(slot.product, selection?.dance);
	  }, 0);
	  const activeMediaFeatureSlide = mediaFeatureSlides[mediaFeatureSlideIndex] ?? mediaFeatureSlides[0];
  const hasUploadedProof = (Boolean(shopOrder?.proof) || isProofSubmitted) && shopOrder?.status !== "rejected";

  useEffect(() => {
    writeCartCookie(mediaCartCookieName, cartItems);
  }, [cartItems]);

  useEffect(() => {
    if (!isCartOpen) {
      return undefined;
    }

    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsCartOpen(false);
      }
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isCartOpen]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setMediaFeatureSlideIndex((currentIndex) => (currentIndex + 1) % mediaFeatureSlides.length);
    }, mediaFeatureSlideDurationSeconds * 1000);

    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    const nextSlide = mediaFeatureSlides[(mediaFeatureSlideIndex + 1) % mediaFeatureSlides.length];
    const image = new Image();
    image.src = nextSlide;
  }, [mediaFeatureSlideIndex]);

  useEffect(() => {
    if (!participantLookup) {
      if (Object.keys(selectedDanceIdsBySlot).length) {
        setSelectedDanceIdsBySlot({});
      }

      return;
    }

    setSelectedDanceIdsBySlot((currentSelections) => {
      const nextSelections: Record<string, string> = {};
      let didChange = false;

      for (const slot of mediaSelectionSlots) {
        const selectedDanceId = currentSelections[slot.key];
        const compatibleLines = getCompatibleMediaLines(slot.productId, participantLookup.lines);
        const isCurrentSelectionValid = selectedDanceId
          ? compatibleLines.some((line) => line.id === selectedDanceId)
          : false;

        if (isCurrentSelectionValid) {
          nextSelections[slot.key] = selectedDanceId;
          continue;
        }

        if (selectedDanceId) {
          didChange = true;
        }

        if (compatibleLines.length === 1) {
          nextSelections[slot.key] = compatibleLines[0].id;
          didChange = true;
        }
      }

      if (Object.keys(currentSelections).some((key) => !(key in nextSelections))) {
        didChange = true;
      }

      return didChange ? nextSelections : currentSelections;
    });
  }, [mediaSelectionSlots, participantLookup, selectedDanceIdsBySlot]);

  const clearPaymentProof = () => {
    setProofError("");
    setProofFileName("");
    setProofMessage("");
    setIsProofSubmitted(false);
    setSelectedProofFile(null);
    if (proofInputRef.current) {
      proofInputRef.current.value = "";
    }
  };

  const markCheckoutDirty = () => {
    setIsBuyerConfirmed(false);
    setOrderReference("");
    setShopOrder(null);
    clearCookieValue(mediaCheckoutCookieName);
    clearPaymentProof();
  };

  const markCartUpdated = () => {
    setBuyerError("");
    if (isBuyerConfirmed) {
      markCheckoutDirty();
      return;
    }

    clearPaymentProof();
  };

  const updateDraftQuantity = (productId: MediaProduct["id"], step: number) => {
    setDraftQuantities((current) => {
      const nextQuantity = Math.min(Math.max((current[productId] ?? 1) + step, 1), 99);
      return { ...current, [productId]: nextQuantity };
    });
  };

  const addPackage = (product: MediaProduct) => {
    const quantity = draftQuantities[product.id] ?? 1;
    const existingItem = cartItems.find((item) => item.id === product.id);

    setCartItems(
      existingItem
        ? cartItems.map((item) => (
          item.id === product.id ? { ...item, quantity: Math.min(item.quantity + quantity, 99) } : item
        ))
        : [...cartItems, { id: product.id, quantity }],
    );
    setIsCartOpen(true);
    markCartUpdated();
  };

  const changeCartQuantity = (itemId: MediaProduct["id"], step: number) => {
    setCartItems(
      cartItems
        .map((item) => (item.id === itemId ? { ...item, quantity: item.quantity + step } : item))
        .filter((item) => item.quantity > 0),
    );
    markCartUpdated();
  };

  const removeCartItem = (itemId: MediaProduct["id"]) => {
    setCartItems(cartItems.filter((item) => item.id !== itemId));
    markCartUpdated();
  };

  const updateBuyerData = (field: keyof BuyerData) => (event: ChangeEvent<HTMLInputElement>) => {
    const value = field === "whatsapp"
      ? normalizePhone(event.target.value)
      : field === "curp"
        ? normalizeCurp(event.target.value)
        : event.target.value;
    setBuyerData((current) => ({ ...current, [field]: value }));
    setBuyerError("");

    if (field === "curp") {
      setParticipantLookup(null);
      setSelectedDanceIdsBySlot({});
    }

    if (isBuyerConfirmed) {
      markCheckoutDirty();
    }
  };

  const lookupParticipantDances = async () => {
    const normalizedCurp = normalizeCurp(buyerData.curp);
    setBuyerData((current) => ({ ...current, curp: normalizedCurp }));
    setBuyerError("");
    setParticipantLookup(null);
    setSelectedDanceIdsBySlot({});

    if (isBuyerConfirmed) {
      markCheckoutDirty();
    }

    if (normalizedCurp.length !== 18) {
      setBuyerError("Ingresa la CURP completa para buscar sus coreografías.");
      return;
    }

    if (mediaItemCount === 0) {
      setBuyerError("Agrega un paquete de foto y video para ver coreografías compatibles.");
      return;
    }

    setIsParticipantLookupLoading(true);

    try {
      const loginResponse = await fetch("/api/registration/student/login", {
        body: JSON.stringify({ curp: normalizedCurp }),
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        method: "POST",
      });
      if (!loginResponse.ok) {
        const loginError = await loginResponse.json().catch(() => null) as ApiErrorResponse | null;
        throw new Error(loginError?.error?.message ?? "No pudimos iniciar la sesión del participante.");
      }

      const response = await fetch("/api/registration/inscription/payment-lookup", {
        credentials: "same-origin",
        body: JSON.stringify({ curp: normalizedCurp }),
        headers: { "content-type": "application/json" },
        method: "POST",
      });
      const payload = (await response.json().catch(() => null)) as MediaParticipantLookup | ApiErrorResponse | null;

      if (!response.ok) {
        const errorPayload = payload as ApiErrorResponse | null;
        throw new Error(errorPayload?.error?.message ?? "No pudimos consultar esa CURP. Vuelve a intentarlo.");
      }

      if (!payload || !("curp" in payload) || !Array.isArray(payload.lines)) {
        throw new Error("La respuesta de la consulta no fue válida.");
      }

      const mediaLines = payload.mediaLines ?? payload.lines;
      if (!Array.isArray(mediaLines)) {
        throw new Error("La respuesta de la consulta no fue válida.");
      }
      if (mediaLines.length === 0) {
        throw new Error(noMediaDancesLinkedMessage);
      }

      setParticipantLookup({ ...payload, lines: mediaLines });
      setSelectedDanceIdsBySlot(buildInitialMediaDanceSelections(mediaSelectionSlots, mediaLines));
    } catch (error) {
      setParticipantLookup(null);
      setBuyerError(error instanceof Error ? error.message : "No pudimos consultar esa CURP.");
    } finally {
      setIsParticipantLookupLoading(false);
    }
  };

  const selectDance = (slotKey: string, danceId: string) => {
    setSelectedDanceIdsBySlot((current) => ({ ...current, [slotKey]: danceId }));
    setBuyerError("");

    if (isBuyerConfirmed) {
      markCheckoutDirty();
    }
  };

  const handleBuyerSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (mediaItemCount === 0) {
      setBuyerError("Agrega al menos un paquete al carrito.");
      return;
    }

    if (!buyerData.name.trim()) {
      setBuyerError("Ingresa el nombre del titular o responsable.");
      return;
    }

    if (normalizeCurp(buyerData.curp).length !== 18) {
      setBuyerError("Ingresa la CURP completa del participante.");
      return;
    }

    if (!participantLookup || participantLookup.curp !== normalizeCurp(buyerData.curp)) {
      setBuyerError("Busca la CURP para seleccionar la coreografía registrada.");
      return;
    }

    const selectedPackageTargets = mediaSelectionSlots
      .map((slot) => {
        const compatibleLines = getCompatibleMediaLines(slot.productId, participantLookup.lines);
        const dance = compatibleLines.find((line) => line.id === selectedDanceIdsBySlot[slot.key]) ?? null;
        return dance ? { slot, dance } : null;
      })
      .filter((target): target is { dance: MediaParticipantLookupLine; slot: MediaSelectionSlot } => Boolean(target));

    if (selectedPackageTargets.length !== mediaSelectionSlots.length) {
      const missingSlot = mediaSelectionSlots.find((slot) => (
        !selectedPackageTargets.some((target) => target.slot.key === slot.key)
      ));
      const packageLabel = missingSlot ? mediaProductCategoryLabels[missingSlot.productId] : "compatible";

      setBuyerError(`Selecciona una coreografía de ${packageLabel} para cada paquete.`);
      return;
    }

    if (normalizePhone(buyerData.whatsapp).length < 8) {
      setBuyerError("Ingresa un WhatsApp válido.");
      return;
    }

    if (!/^\S+@\S+\.\S+$/.test(buyerData.email.trim())) {
      setBuyerError("Ingresa un correo válido.");
      return;
    }

    const confirmedBuyerData = {
      curp: normalizeCurp(buyerData.curp),
      email: buyerData.email.trim(),
      name: buyerData.name.trim(),
      whatsapp: normalizePhone(buyerData.whatsapp),
    };

    setIsCreatingOrder(true);
    setBuyerError("");
    setProofError("");
    setProofMessage("");

    try {
      const payload = await requestShopApi<{ order: ShopOrder }>("/api/registration/shop/order", {
        body: JSON.stringify({
          buyerEmail: confirmedBuyerData.email,
          buyerName: confirmedBuyerData.name,
          buyerPhoneCountryCode: "+52",
          buyerPhoneNumber: confirmedBuyerData.whatsapp,
          curp: confirmedBuyerData.curp,
          items: selectedPackageTargets.map(({ dance, slot }) => ({
            danceId: dance.id,
            danceTitle: getMediaLineTitle(dance),
            productId: slot.product.id,
            quantity: 1,
          })),
        }),
        method: "POST",
      });

      setShopOrder(payload.order);
      setBuyerData(confirmedBuyerData);
      setOrderReference(getShopPaymentReference(payload.order));
      setIsBuyerConfirmed(true);
      setProofFileName(payload.order.proof?.fileName ?? "");
      setIsProofSubmitted(Boolean(payload.order.proof));
      writeCheckoutCookie(mediaCheckoutCookieName, confirmedBuyerData, payload.order);
      setProofMessage("Orden generada. Usa esta referencia como concepto de transferencia.");
    } catch (error) {
      setBuyerError(error instanceof Error ? error.message : "No pudimos generar la orden.");
    } finally {
      setIsCreatingOrder(false);
    }
  };

  const handleProofFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0] ?? null;

    if (hasUploadedProof) {
      setSelectedProofFile(null);
      input.value = "";
      return;
    }

    if (!file) {
      setSelectedProofFile(null);
      setProofError("");
      setProofMessage("");
      return;
    }

    if (!shopOrder) {
      setSelectedProofFile(null);
      setProofError("Primero genera la orden de pago.");
      setProofMessage("");
      input.value = "";
      return;
    }

    const validationError = getPaymentProofFileError(file);

    if (validationError) {
      setSelectedProofFile(null);
      setProofError(validationError);
      setProofMessage("");
      input.value = "";
      return;
    }

    setSelectedProofFile(file);
    setBuyerError("");
    setProofError("");
    setProofMessage("");
    input.value = "";
  };

  const handleProofSubmit = async () => {
    if (hasUploadedProof) {
      setSelectedProofFile(null);
      return;
    }

    if (!selectedProofFile) {
      proofInputRef.current?.click();
      return;
    }

    if (!shopOrder) {
      setProofError("Primero genera la orden de pago.");
      return;
    }

    if (!shopOrder.accessToken) {
      setProofError("No pudimos validar el acceso a esta orden. Vuelve a generarla desde el carrito.");
      return;
    }

    const file = selectedProofFile;

    setIsUploadingProof(true);
    setBuyerError("");
    setProofError("");
    setProofMessage("");

    try {
      const proof = await readPaymentProofFile(file);
      const payload = await requestShopApi<{ order: ShopOrder }>("/api/registration/shop/order/proof", {
        body: JSON.stringify({
          ...proof,
          accessToken: shopOrder.accessToken,
          orderId: shopOrder.id,
        }),
        method: "POST",
      });

      setShopOrder(payload.order);
      setOrderReference(getShopPaymentReference(payload.order));
      setProofFileName(payload.order.proof?.fileName ?? file.name);
      setIsProofSubmitted(true);
      setSelectedProofFile(null);
      setCartItems([]);
      clearCookieValue(mediaCartCookieName);
      writeCheckoutCookie(mediaCheckoutCookieName, buyerData, payload.order);
      setProofMessage("Comprobante cargado. Administración revisará tu pago y te contactará por WhatsApp.");
    } catch (error) {
      setProofError(error instanceof Error ? error.message : "No pudimos subir el comprobante.");
    } finally {
      setIsUploadingProof(false);
    }
  };

  const renderIntro = () => (
    <section className="ticket-shop-how ticket-shop-how--intro media-shop-how--intro" aria-labelledby="media-shop-title">
      <div>
        <h1 id="media-shop-title">Fotografía y Video.</h1>
      </div>
      <div className="ticket-shop-how__grid">
        <article>
          <Camera aria-hidden="true" size={24} />
          <strong>Elige tu paquete</strong>
          <ul>
            <li>Paquete all inclusive.</li>
            <li>El costo cambia por tipo de participación.</li>
          </ul>
        </article>
        <article>
          <CreditCard aria-hidden="true" size={24} />
          <strong>Paga por transferencia</strong>
          <span>El checkout muestra el total final, datos bancarios, referencia única y carga de comprobante.</span>
        </article>
        <article>
          <FileCheck2 aria-hidden="true" size={24} />
          <strong>Recibe tu material</strong>
          <span>Cuando administración confirme el pago, recibirás la confirmación por correo y WhatsApp.</span>
        </article>
      </div>
    </section>
  );

	  const renderTransferCheckout = () => {
    const selectedTargets = selectedMediaSelections.map((selection) => getMediaPaymentTargetLabel(selection.dance));
    const paymentTargets = selectedTargets.length ? selectedTargets : getShopOrderMediaTargets(shopOrder);

    return (
      <section className="ticket-shop-payment" aria-label="Checkout por transferencia" aria-live="polite">
        <header>
          <CreditCard aria-hidden="true" size={22} />
          <span>Checkout</span>
        </header>

        <div className="ticket-shop-payment__summary">
          <span>Total final</span>
          <strong>{formatCurrency(shopOrder?.amount ?? total)}</strong>
          <small>Referencia: {orderReference}</small>
        </div>

        <dl className="ticket-shop-payment__details">
          {selectedPaymentMethod.rows.map((row) => (
            <div key={`media-${selectedPaymentMethod.id}-${row.label}`}>
              <dt>{row.label}</dt>
              <dd>{row.value}</dd>
            </div>
          ))}
          <div>
            <dt>Concepto / referencia</dt>
            <dd>{orderReference}</dd>
          </div>
          {paymentTargets.length ? (
            <div>
              <dt>Coreografías</dt>
              <dd className="media-shop-payment-targets">
                {paymentTargets.map((target, index) => <span key={`${target}-${index}`}>{target}</span>)}
              </dd>
            </div>
          ) : null}
        </dl>

        {hasUploadedProof ? (
          <div className="ticket-shop-proof">
            <strong>Comprobante cargado</strong>
            {proofFileName ? <p>{proofFileName}</p> : null}
            {proofMessage ? <p>{proofMessage}</p> : null}
          </div>
        ) : (
          <div className="ticket-shop-proof">
            <header className="ticket-shop-proof__header">
              <UploadCloud aria-hidden="true" size={30} />
              <strong>Subir comprobante de pago</strong>
              <span>JPG, PNG, WEBP o PDF menor a 1.8 MB</span>
            </header>
            <input
              accept={paymentProofAccept}
              onChange={handleProofFileChange}
              ref={proofInputRef}
              type="file"
            />
            {selectedProofFile ? (
              <p className="ticket-shop-proof__selection">
                <span>Archivo seleccionado</span>
                <strong>{selectedProofFile.name}</strong>
              </p>
            ) : null}
            <button disabled={isUploadingProof} onClick={handleProofSubmit} type="button">
              {selectedProofFile ? <ArrowRight aria-hidden="true" size={20} /> : <UploadCloud aria-hidden="true" size={20} />}
              {isUploadingProof
                ? "Enviando..."
                : selectedProofFile
                  ? "Confirmar pago y enviar comprobante"
                  : "Seleccionar comprobante"}
            </button>
            {proofError ? <p className="ticket-shop-proof__error" role="alert">{proofError}</p> : null}
            {selectedProofFile ? (
              <button
                className="ticket-shop-proof__change"
                disabled={isUploadingProof}
                onClick={() => proofInputRef.current?.click()}
                type="button"
              >
                Cambiar archivo
              </button>
            ) : null}
            {proofMessage ? <p>{proofMessage}</p> : null}
          </div>
        )}

        <div className="ticket-shop-confirmation-note">
          <ShieldCheck aria-hidden="true" size={21} />
          <span>
            Al confirmarse el pago, enviaremos la confirmación por correo y WhatsApp.
          </span>
        </div>
      </section>
    );
  };

  return (
    <main className="ticket-shop-page media-shop-page levitate-home-redesign">
      <LevitateHeader activeLabel="Tienda" tone="light" useRootLinks variant="pill" />

      <section className="ticket-shop media-shop" id="foto-video" aria-labelledby="media-shop-title">
        {renderIntro()}

        <div className="ticket-shop__layout">
          <div className="ticket-shop__main">
            <section className="ticket-shop-deadline ticket-shop-deadline--inline media-shop-package-strip" aria-label="Paquete all inclusive">
              <Camera aria-hidden="true" size={22} />
              <span>
                <strong>Recibe tu paquete</strong> 15 días hábiles posterior al evento.
              </span>
              <button
                aria-controls="media-shop-checkout"
                aria-expanded={isCartOpen}
                className={`ticket-shop-cart-trigger ticket-shop-cart-trigger--inline${isCartOpen ? " is-hidden" : ""}`}
                onClick={() => setIsCartOpen(true)}
                type="button"
              >
                <ShoppingCart aria-hidden="true" size={19} />
                <span>Carrito</span>
                <strong>{mediaItemCount}</strong>
              </button>
            </section>

            <section className="media-shop-feature" aria-label="Cobertura all inclusive">
              <figure className="media-shop-slideshow">
                <img alt="" aria-hidden="true" decoding="async" key={activeMediaFeatureSlide} src={activeMediaFeatureSlide} />
              </figure>
              <div>
                <span>Fotografía y video</span>
                <h2>Paquete all inclusive.</h2>
                <p>Tu cobertura oficial incluye estos entregables; solo cambia el costo por tipo de participación.</p>
                <div className="media-shop-deliverables">
                  {mediaDeliverables.map((deliverable) => {
                    const DeliverableIcon = deliverable.icon;

                    return (
                      <article key={deliverable.label}>
                        <strong>{deliverable.amount}</strong>
                        <span>{deliverable.label}</span>
                        <DeliverableIcon aria-hidden="true" size={20} />
                      </article>
                    );
                  })}
                </div>
              </div>
            </section>

            <section className="ticket-shop-products media-shop-products" aria-label="Tipos de paquete de fotografía y video">
              {mediaProducts.map((product) => (
                <article className="ticket-shop-product media-shop-product" key={product.id}>
                  <div className="ticket-shop-product__copy">
	                    <h2>{product.name}</h2>
	                    <p>{product.description}</p>
	                    <div className="ticket-shop-product__price">
	                      <strong>{getMediaProductPriceLabel(product)}</strong>
	                      <small>{product.unit}</small>
	                    </div>
                  </div>

                  <div className="ticket-shop-product__controls">
                    <div className="ticket-shop-stepper" aria-label={`Cantidad de ${product.name}`}>
                      <button onClick={() => updateDraftQuantity(product.id, -1)} type="button">
                        <Minus aria-hidden="true" size={16} />
                      </button>
                      <strong>{draftQuantities[product.id] ?? 1}</strong>
                      <button onClick={() => updateDraftQuantity(product.id, 1)} type="button">
                        <Plus aria-hidden="true" size={16} />
                      </button>
                    </div>

                    <button className="ticket-shop-add" onClick={() => addPackage(product)} type="button">
                      Agregar <ShoppingCart aria-hidden="true" size={18} />
                    </button>
                  </div>
                </article>
              ))}
            </section>
          </div>

          <button
            className={`ticket-shop-cart-backdrop${isCartOpen ? " is-open" : ""}`}
            aria-label="Cerrar carrito"
            onClick={() => setIsCartOpen(false)}
            type="button"
          />

          <aside
            aria-label="Carrito y checkout"
            aria-modal="true"
            className={`ticket-shop-checkout${isCartOpen ? " is-open" : ""}`}
            id="media-shop-checkout"
            role="dialog"
          >
            <header className="ticket-shop-drawer-header">
              <div>
                <ShoppingCart aria-hidden="true" size={24} />
                <span>Carrito</span>
                <strong>{mediaItemCount} {mediaItemCount === 1 ? "item" : "items"}</strong>
              </div>
              <button onClick={() => setIsCartOpen(false)} type="button">
                <X aria-hidden="true" size={20} />
                Cerrar
              </button>
            </header>

            <section className="ticket-shop-cart">
              {cartLines.length ? (
                <div className="ticket-shop-cart__lines">
                  {cartLines.map((line) => (
                    <article className="ticket-shop-cart-line" key={line.id}>
	                      <div>
	                        <strong>{line.product.name}</strong>
	                        <span>Paquete all inclusive · {line.product.unit}</span>
	                        <small>{getMediaCartLinePriceLabel(line, selectedMediaSelections)}</small>
	                      </div>
                      <div className="ticket-shop-cart-line__actions">
                        <button aria-label={`Quitar un ${line.product.name}`} onClick={() => changeCartQuantity(line.id, -1)} type="button">
                          <Minus aria-hidden="true" size={15} />
                        </button>
                        <b>{line.quantity}</b>
                        <button aria-label={`Agregar un ${line.product.name}`} onClick={() => changeCartQuantity(line.id, 1)} type="button">
                          <Plus aria-hidden="true" size={15} />
                        </button>
                        <button aria-label={`Eliminar ${line.product.name}`} onClick={() => removeCartItem(line.id)} type="button">
                          <Trash2 aria-hidden="true" size={15} />
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="ticket-shop-cart__empty">
                  <Camera aria-hidden="true" size={32} />
                  <strong>Carrito vacío.</strong>
                  <span>Agrega paquetes de foto y video para ver tu resumen.</span>
                </div>
              )}

              <dl className="ticket-shop-total">
                <div>
                  <dt>Total</dt>
                  <dd>{formatCurrency(total)}</dd>
                </div>
              </dl>
            </section>

            <form className="ticket-shop-buyer" onSubmit={handleBuyerSubmit}>
              <header>
                <ReceiptText aria-hidden="true" size={22} />
                <span>Datos de entrega</span>
              </header>
              <div className="ticket-shop-buyer__notice">
                <Info aria-hidden="true" size={18} />
                <span>Asegúrate de tener acceso al WhatsApp y correo que registres: por esos medios recibirás confirmaciones.</span>
              </div>
              <label>
                <span>Nombre del titular o responsable</span>
                <div>
                  <UserRound aria-hidden="true" size={17} />
                  <input autoComplete="name" onChange={updateBuyerData("name")} type="text" value={buyerData.name} />
                </div>
              </label>
              <label>
                <span>CURP del participante</span>
                <div>
                  <FileCheck2 aria-hidden="true" size={17} />
                  <input
                    autoCapitalize="characters"
                    autoComplete="off"
                    inputMode="text"
                    maxLength={18}
                    onChange={updateBuyerData("curp")}
                    type="text"
                    value={buyerData.curp}
                  />
                </div>
              </label>
              <div className="media-shop-lookup-actions">
                <button disabled={isParticipantLookupLoading} onClick={lookupParticipantDances} type="button">
                  {isParticipantLookupLoading ? "Buscando..." : "Buscar coreografías"}
                </button>
              </div>
              {participantLookup ? (
                <section className="media-shop-choreography-picker" aria-labelledby="media-shop-dance-picker-title">
                  <header>
                    <span id="media-shop-dance-picker-title">Coreografías registradas</span>
                    <strong>{participantLookup.participantName}</strong>
                    <small>{participantLookup.academyName} · {getMediaVenueLabel(participantLookup.venue)}</small>
                  </header>
                  {mediaSelectionSlots.length ? (
                    mediaSelectionSlots.map((slot) => {
                      const compatibleLines = getCompatibleMediaLines(slot.productId, participantLookup.lines);
                      const selectedDanceId = selectedDanceIdsBySlot[slot.key] ?? "";

                      return (
                        <div className="media-shop-choreography-group" key={slot.key}>
                          <div className="media-shop-choreography-group__heading">
                            <strong>{slot.product.name}</strong>
                            <small>{slot.total > 1 ? `Paquete ${slot.position} de ${slot.total}` : "Paquete seleccionado"}</small>
                          </div>
                          {compatibleLines.length ? (
                            <div className="media-shop-choreography-list">
                              {compatibleLines.map((line, index) => (
                                <button
                                  aria-pressed={selectedDanceId === line.id}
                                  className={selectedDanceId === line.id ? "is-selected" : ""}
                                  key={line.id}
                                  onClick={() => selectDance(slot.key, line.id)}
                                  type="button"
                                >
                                  <span>{String(index + 1).padStart(2, "0")}</span>
                                  <strong>{getMediaLineTitle(line)}</strong>
                                  <small>{getMediaLineMeta(line)}</small>
                                </button>
                              ))}
                            </div>
                          ) : (
                            <div className="media-shop-choreography-empty">
                              <ReceiptText aria-hidden="true" size={22} />
                              <strong>No hay coreografías de {mediaProductCategoryLabels[slot.productId]} vinculadas a este CURP</strong>
                            </div>
                          )}
                        </div>
                      );
                    })
                  ) : (
                    <div className="media-shop-choreography-empty">
                      <ReceiptText aria-hidden="true" size={22} />
                      <strong>Agrega un paquete para ver coreografías compatibles.</strong>
                    </div>
                  )}
                </section>
              ) : null}
              <label>
                <span>WhatsApp</span>
                <div>
                  <Phone aria-hidden="true" size={17} />
                  <input autoComplete="tel" inputMode="tel" onChange={updateBuyerData("whatsapp")} type="tel" value={buyerData.whatsapp} />
                </div>
              </label>
              <label>
                <span>Correo</span>
                <div>
                  <Mail aria-hidden="true" size={17} />
                  <input autoComplete="email" onChange={updateBuyerData("email")} type="email" value={buyerData.email} />
                </div>
              </label>
              {buyerError ? <p role="alert">{buyerError}</p> : null}
              {!isBuyerConfirmed ? (
                <button disabled={mediaItemCount === 0 || isCreatingOrder} type="submit">
                  {isCreatingOrder ? "Generando orden..." : "Continuar a checkout"} <ArrowRight aria-hidden="true" size={18} />
                </button>
              ) : null}
            </form>
            {isBuyerConfirmed && shopOrder ? renderTransferCheckout() : null}
          </aside>
        </div>
      </section>

      <LevitateFooter useRootLinks />
    </main>
  );
}
