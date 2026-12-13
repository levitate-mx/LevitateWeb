import assert from 'node:assert/strict';
import test from 'node:test';
import { getAcademyEventRecords, getAcademyPaymentLabel } from '../src/components/admin/academyRegistration.ts';

test('one academy keeps a shared directory and separate rosters, dances and payments per edition', () => {
  const shared = { id: 'a', curp: 'EXT-001' };
  const onlyMexicoCity = { id: 'b', curp: 'EXT-002' };
  const teacher = { id: 't' };
  const records = {
    participants: [shared, onlyMexicoCity, { id: 'new', curp: 'EXT-003' }],
    choreographers: [teacher, { id: 'unused' }],
    dances: [
      { id: 'past', eventId: 'cdmx-2026', participants: [shared], choreographers: [teacher] },
      { id: 'solo', eventId: 'orizaba-2027', participants: [shared], choreographers: [teacher] },
      { id: 'duo', eventId: 'cdmx-2027', participants: [shared, onlyMexicoCity], choreographers: [teacher] },
      { id: 'second', eventId: 'cdmx-2027', participants: [shared], choreographers: [teacher] },
    ],
    inscriptionOrders: [
      { eventId: 'cdmx-2026', curp: shared.curp, status: 'paid', lineItems: [{ id: 'past' }] },
      { eventId: 'orizaba-2027', curp: shared.curp, status: 'paid', lineItems: [{ id: 'solo' }] },
      { eventId: 'cdmx-2027', curp: shared.curp, status: 'paid', lineItems: [{ id: 'duo' }] },
      { eventId: 'cdmx-2027', curp: onlyMexicoCity.curp, status: 'payment_reported', lineItems: [{ id: 'duo' }] },
    ],
  };
  const original = structuredClone(records);
  const orizaba = getAcademyEventRecords('orizaba-2027', records);
  const cdmx = getAcademyEventRecords('cdmx-2027', records);

  assert.deepEqual(getAcademyEventRecords('cdmx-2026', records), {
    dances: [], participants: [], choreographers: [], inscriptionOrders: [],
  });
  assert.deepEqual(orizaba.participants, [shared]);
  assert.deepEqual(cdmx.participants, [shared, onlyMexicoCity]);
  assert.deepEqual(cdmx.choreographers, [teacher]);
  assert.deepEqual(orizaba.dances.map(dance => dance.id), ['solo']);
  assert.deepEqual(cdmx.dances.map(dance => dance.id), ['duo', 'second']);
  assert.deepEqual(cdmx.inscriptionOrders, records.inscriptionOrders.slice(2));
  assert.equal(getAcademyPaymentLabel(shared, orizaba.dances, orizaba.inscriptionOrders), 'Pagado');
  assert.equal(getAcademyPaymentLabel(shared, cdmx.dances, cdmx.inscriptionOrders), 'Falta pagar');
  assert.equal(getAcademyPaymentLabel(onlyMexicoCity, cdmx.dances, cdmx.inscriptionOrders), 'En revisión');
  assert.deepEqual(records, original);
});
