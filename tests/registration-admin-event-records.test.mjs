import assert from "node:assert/strict";
import test from "node:test";
import { belongsToAdminEvent, getAdminEventRecords } from "../src/components/admin/adminEventRecords.ts";

const cdmx = { eventId: "cdmx-2027", value: "cdmx-2027" };
const archive = { eventId: "cdmx-2026", value: "cdmx" };
const orizaba = { eventId: "orizaba-2027", value: "veracruz" };
const ids = (records) => records.map((record) => record.id);

test("explicit event IDs take precedence over the stored venue and bare CDMX remains historical", () => {
  for (const [record, expected] of [
    [{ venue: "cdmx", eventId: "cdmx-2027" }, cdmx],
    [{ venue: "cdmx-2027", eventId: "cdmx-2026" }, archive],
    [{ venue: "cdmx" }, archive],
    [{ venue: "cdmx-2027" }, cdmx],
    [{ venue: "veracruz", eventId: "" }, orizaba],
    [{ venue: "veracruz", eventId: "another-edition" }, null],
  ]) {
    const matches = [cdmx, archive, orizaba].filter((event) => belongsToAdminEvent(record, event));
    assert.deepEqual(matches, expected ? [expected] : []);
  }
});

test("the same academy, dancer and teacher have independent counts and latest titles in each edition", () => {
  const academy = { id: "a", name: "Academia", danceCount: 9, participantCount: 15, eventVenues: ["cdmx", "veracruz"] };
  const dancer = { id: "p", academyId: "a", curp: "TEST-01", fullName: "Ana" };
  const teacher = { id: "t", academyId: "a", fullName: "Alex", danceCount: 9, latestDanceTitle: "Global" };
  const assistant = { ...teacher, id: "second" };
  const routine = { academyId: "a", venue: "cdmx", participants: [dancer], choreographers: [teacher] };
  const order = { academyId: "a", curp: dancer.curp, venue: "cdmx" };
  const source = {
    academies: [academy], participants: [dancer], choreographers: [teacher, assistant],
    dances: [
      { ...routine, id: "new", eventId: cdmx.eventId, title: "Luz", createdAt: "2027-01-05", musicUpload: { id: "song" } },
      { ...routine, id: "archived", title: "Sol", createdAt: "2026-05-01" },
      { ...routine, id: "first", eventId: cdmx.eventId, title: "Aire", createdAt: "2027-01-02", choreographers: [teacher, assistant] },
      { ...routine, id: "other", venue: "veracruz", eventId: orizaba.eventId, title: "Luna", createdAt: "2027-02-02" },
    ],
    orders: [
      { ...order, id: "old-shop", orderType: "shop" },
      { ...order, id: "current-shop", orderType: "shop", eventId: cdmx.eventId },
      { ...order, id: "current-fee", orderType: "registration", eventId: cdmx.eventId },
      { ...order, id: "other-fee", venue: "veracruz" },
    ],
  };
  const before = structuredClone(source);
  const current = getAdminEventRecords(cdmx, source);
  assert.deepEqual(ids(current.dances), ["new", "first"]);
  assert.deepEqual(ids(current.orders), ["current-shop", "current-fee"]);
  assert.deepEqual(current.participants, [{ ...dancer, eventVenues: ["cdmx-2027"] }]);
  assert.deepEqual(current.academies, [{
    ...academy, eventVenues: ["cdmx-2027"], participantCount: 1, choreographerCount: 2, danceCount: 2,
    musicUploadCount: 1, inscriptionOrderCount: 1, shopOrderCount: 1,
  }]);
  assert.deepEqual(current.choreographers, [
    { ...teacher, eventVenues: ["cdmx-2027"], danceCount: 2, latestDanceTitle: "Luz", latestDanceAt: "2027-01-05" },
    { ...assistant, eventVenues: ["cdmx-2027"], danceCount: 1, latestDanceTitle: "Aire", latestDanceAt: "2027-01-02" },
  ]);

  for (const [event, dance, title, orderId, shopCount] of [
    [archive, "archived", "Sol", "old-shop", 1],
    [orizaba, "other", "Luna", "other-fee", 0],
  ]) {
    const result = getAdminEventRecords(event, source);
    assert.deepEqual(ids(result.dances), [dance]);
    assert.deepEqual(ids(result.orders), [orderId]);
    assert.deepEqual(ids(result.choreographers), [teacher.id]);
    assert.equal(result.choreographers[0].latestDanceTitle, title);
    assert.equal(result.choreographers[0].danceCount, 1);
    assert.deepEqual(result.academies, [{
      ...academy, eventVenues: [event.value], participantCount: 1, choreographerCount: 1, danceCount: 1,
      musicUploadCount: 0, inscriptionOrderCount: 1 - shopCount, shopOrderCount: shopCount,
    }]);
  }
  assert.deepEqual(source, before);
});

test("buyers without routines match by academy and normalized CURP, never by shared names or a public order", () => {
  const person = { id: "buyer", academyId: "a", fullName: "Ana", curp: "SHARED-01" };
  const order = { eventId: orizaba.eventId, venue: "veracruz", academyName: "Estudio", curp: " shared-01 " };
  const source = {
    academies: [{ id: "a", name: "Estudio" }, { id: "b", name: "Estudio" }],
    participants: [person, { ...person, id: "other", academyId: "b" }, { ...person, id: "public", curp: "PUBLIC-01" }],
    choreographers: [], dances: [],
    orders: [
      { ...order, id: "shop", orderType: "shop", academyId: "a" },
      { ...order, id: "public", orderType: "shop", academyId: null, curp: "PUBLIC-01" },
      { ...order, id: "fee", orderType: "registration", academyId: "b", eventId: cdmx.eventId, venue: "cdmx" },
    ],
  };
  const first = getAdminEventRecords(orizaba, source);
  assert.deepEqual(ids(first.orders), ["shop", "public"]);
  assert.deepEqual(ids(first.participants), ["buyer"]);
  assert.deepEqual(ids(first.academies), ["a"]);
  assert.equal(first.academies[0].shopOrderCount, 1);
  assert.equal(first.academies[0].inscriptionOrderCount, 0);
  const second = getAdminEventRecords(cdmx, source);
  assert.deepEqual(ids(second.participants), ["other"]);
  assert.deepEqual(ids(second.academies), ["b"]);
  assert.equal(second.academies[0].inscriptionOrderCount, 1);
  assert.equal(second.academies[0].shopOrderCount, 0);
  assert.deepEqual(getAdminEventRecords(archive, source), {
    orders: [], dances: [], participants: [], choreographers: [], academies: [],
  });
});

test("unassigned directory excludes every edition while keeping unused contacts of an active academy", () => {
  const enrolled = { id: "p", academyId: "a", curp: "USE" };
  const buyer = { id: "b", academyId: "b", curp: "SHOP" };
  const teacher = { id: "t", academyId: "a" };
  const result = getAdminEventRecords(null, {
    academies: [{ id: "a" }, { id: "b" }, { id: "c" }],
    dances: [{ id: "archive", venue: "cdmx", academyId: "a", participants: [enrolled], choreographers: [teacher] }],
    orders: [{ id: "shop", venue: "veracruz", academyId: "b", curp: "shop", orderType: "shop" }],
    participants: [enrolled, buyer, { id: "new", academyId: "a", curp: "SHOP" }],
    choreographers: [teacher, { id: "available", academyId: "a" }],
  });
  assert.deepEqual(ids(result.participants), ["new"]);
  assert.deepEqual(ids(result.choreographers), ["available"]);
  assert.deepEqual(ids(result.academies), ["c"]);
  assert.deepEqual(result.orders, []);
  assert.deepEqual(result.dances, []);
});
