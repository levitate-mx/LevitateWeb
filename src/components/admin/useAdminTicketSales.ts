import { useCallback, useEffect, useState } from "react";
import type { AdminTicketSalesSnapshot } from "./AdminTicketSalesPanel";
import { RegistrationApiError } from "./registrationApi";

type SalesResult = {
  eventId: string;
  sales: AdminTicketSalesSnapshot | null;
  status: "loading" | "ready" | "unavailable" | "error";
  error?: string;
};

export function useAdminTicketSales({ enabled, eventId, request }: {
  enabled: boolean;
  eventId?: string;
  request: (path: string, options?: RequestInit) => Promise<{ sales: AdminTicketSalesSnapshot }>;
}) {
  const [result, setResult] = useState<SalesResult | null>(null);
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision((value) => value + 1), []);

  useEffect(() => {
    if (!enabled || !eventId) {
      setResult(null);
      return;
    }
    const controller = new AbortController();
    setResult((previous) => ({
      eventId, status: "loading", sales: previous?.eventId === eventId ? previous.sales : null,
    }));
    const params = new URLSearchParams({ eventId });
    void request(`/api/registration/admin/ticket-sales-summary?${params}`, { signal: controller.signal })
      .then(({ sales }) => {
        if (controller.signal.aborted) return;
        if (sales?.eventId !== eventId) throw new Error("El reporte no corresponde a la edición seleccionada.");
        // Approved purchases can decrease after cancellations or payment corrections.
        setResult({ eventId, status: "ready", sales });
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        if (cause instanceof RegistrationApiError && cause.status === 404 && cause.code === "ticket_sales_event_not_found") {
          setResult({ eventId, status: "unavailable", sales: null });
          return;
        }
        const error = cause instanceof TypeError
          ? "No se pudo conectar para consultar las ventas. Intenta actualizar de nuevo."
          : cause instanceof Error ? cause.message : "No se pudieron actualizar los boletos comprados por bloque.";
        setResult((previous) => ({
          eventId, status: "error", error, sales: previous?.eventId === eventId ? previous.sales : null,
        }));
      });
    return () => controller.abort();
  }, [enabled, eventId, request, revision]);

  // Hide the previous edition in the first render, before the effect runs.
  const current = enabled && result?.eventId === eventId ? result : null;
  return {
    sales: current?.sales ?? null,
    isLoading: enabled && Boolean(eventId) && (!current || current.status === "loading"),
    error: current?.error ?? "",
    emptyMessage: !eventId
      ? "Selecciona una edición para consultar la venta de boletos."
      : current?.status === "unavailable" ? "No hay venta de boletos configurada para esta edición." : "",
    refresh,
  };
}
