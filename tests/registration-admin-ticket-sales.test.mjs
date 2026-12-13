import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import test from "node:test";
import { setImmediate as settle } from "node:timers/promises";
import vm from "node:vm";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { RegistrationApiError } from "../src/components/admin/registrationApi.ts";
import * as dates from "../src/utils/mexicoCityTime.ts";

const nativeRequire = createRequire(import.meta.url);
async function compile(fileName) {
  const source = await readFile(new URL(`../src/components/admin/${fileName}`, import.meta.url), "utf8");
  return ts.transpileModule(source, {
    fileName, compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
}
const hook = await compile("useAdminTicketSales.ts");
const panel = await compile("AdminTicketSalesPanel.tsx");

function harness() {
  const slots = [], requests = [];
  let cursor = 0, dependencies, cleanup, effect;
  const react = {
    useState(initial) {
      const index = cursor++;
      if (!(index in slots)) slots[index] = initial;
      return [slots[index], value => { slots[index] = typeof value === "function" ? value(slots[index]) : value; }];
    },
    useCallback(callback) { return callback; },
    useEffect(next, deps) {
      if (dependencies && deps.every((dep, index) => dep === dependencies[index])) return;
      dependencies = deps;
      effect = next;
    },
  };
  const scope = { exports: {}, AbortController, URLSearchParams, Error, TypeError,
    require(path) {
      if (path === "react") return react;
      if (path === "./registrationApi") return { RegistrationApiError };
      if (path === "../../utils/mexicoCityTime") return dates;
      if (path.endsWith(".css")) return {};
      return nativeRequire(path);
    },
  };
  vm.runInNewContext(hook, scope);
  vm.runInNewContext(panel, scope);
  const request = (path, options) => new Promise((resolve, reject) => requests.push({ path, options, resolve, reject }));
  return {
    requests,
    render(eventId, enabled = true) {
      cursor = 0;
      const view = scope.exports.useAdminTicketSales({ enabled, eventId, request });
      // Check the very first paint after a switch, before effects can clear stale state.
      const html = renderToStaticMarkup(scope.exports.AdminTicketSalesPanel({ ...view, onRefresh: view.refresh }));
      if (effect) { cleanup?.(); cleanup = effect(); effect = null; }
      return { ...view, html };
    },
  };
}

const sales = (eventId, eventName, date) => ({
  eventId, eventName, updatedAt: "2026-12-13T15:00:00Z", uniqueTickets: 1, capacityPerBlock: 500, unassignedTickets: 0,
  blocks: [{ id: "bloque-1", label: "Bloque 1", date, total: 1, single: 1, day: 0, full: 0 }],
});
const orizaba = sales("orizaba-2027", "Orizaba 2027", "2027-03-06");
const cdmx = sales("cdmx-2027", "CDMX 2027", "2027-04-17");

test("ticket sales never paint a previous edition during a switch or after a late refresh", async () => {
  const { requests, render } = harness();
  render(undefined);
  render(orizaba.eventId, false);
  assert.equal(requests.length, 0);
  render(orizaba.eventId);
  assert.equal(requests[0].path, "/api/registration/admin/ticket-sales-summary?eventId=orizaba-2027");
  requests[0].resolve({ sales: orizaba });
  await settle();
  const first = render(orizaba.eventId);
  assert.match(first.html, /Orizaba 2027/);
  first.refresh();
  render(orizaba.eventId);
  const changing = render(cdmx.eventId);
  assert.equal(changing.isLoading, true);
  assert.doesNotMatch(changing.html, /Orizaba|2027-03-06/);
  assert.equal(requests[1].options.signal.aborted, true);
  assert.equal(requests[2].path, "/api/registration/admin/ticket-sales-summary?eventId=cdmx-2027");
  requests[2].resolve({ sales: cdmx });
  await settle();
  requests[1].resolve({ sales: orizaba });
  await settle();
  const current = render(cdmx.eventId);
  assert.match(current.html, /CDMX 2027/);
  assert.match(current.html, /2027-04-17/);
  assert.doesNotMatch(current.html, /Orizaba|2027-03-06/);
  assert.equal(render(cdmx.eventId, false).sales, null);
});

test("missing historical catalogs show an empty state, not another edition or a suppressed auth error", async () => {
  const { requests, render } = harness();
  render("cdmx-2026");
  requests[0].reject(new RegistrationApiError("Sin evento", 404, "ticket_sales_event_not_found"));
  await settle();
  const empty = render("cdmx-2026");
  assert.match(empty.html, /No hay venta de boletos configurada/);
  assert.doesNotMatch(empty.html, /role="alert"|Bloque 1/);
  render("puebla-2026");
  requests[1].reject(new RegistrationApiError("Sin acceso", 403));
  await settle();
  assert.match(render("puebla-2026").html, /role="alert">Sin acceso/);
  render("cdmx-2026");
  requests[2].resolve({ sales: cdmx });
  await settle();
  const mismatch = render("cdmx-2026");
  assert.match(mismatch.error, /edición seleccionada/);
  assert.equal(mismatch.sales, null);
});
