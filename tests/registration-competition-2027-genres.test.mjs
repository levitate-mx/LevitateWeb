import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";

const canonicalSchema = readFileSync(new URL("../db/registration_d1_schema.sql", import.meta.url), "utf8");
const migration = readFileSync(new URL("../db/registration_competition_2027_genres.sql", import.meta.url), "utf8");

function schemaBeforePrimavera2027Genres() {
  return canonicalSchema
    .replace("      'open_cintas',\n", "")
    .replace("      'open_cadenas',\n", "")
    .replace("      'open_espiral',\n", "")
    .replace("      'showdance',\n", "");
}

test("the Primavera 2027 genre migration preserves choreography metadata and expands the CHECK", (t) => {
  const sqlite = new DatabaseSync(":memory:");
  t.after(() => sqlite.close());
  sqlite.exec(schemaBeforePrimavera2027Genres());
  sqlite.exec(`
    INSERT INTO registration_academies (id, name, contact_name, email, phone)
      VALUES ('academy-1', 'Academia', 'Responsable', 'academy@example.test', '5555555555');
    INSERT INTO registration_users (id, academy_id, name, username, email, password_hash)
      VALUES ('user-1', 'academy-1', 'Responsable', 'responsable', 'responsable@example.test', 'hash');
    INSERT INTO registration_participants (id, academy_id, full_name, curp, division, shirt_size)
      VALUES ('participant-1', 'academy-1', 'Participante', 'TEST-CURP-2027', 'teen', 'm');
    INSERT INTO registration_choreographers (id, academy_id, full_name)
      VALUES ('choreographer-1', 'academy-1', 'Coreógrafa');
    INSERT INTO registration_dances (
      id, academy_id, title, genre, subgenre, subgenre_detail, program_json, is_releve,
      category, level, venue, event_id, created_by_user_id
    ) VALUES (
      'dance-existing', 'academy-1', 'Existente', 'aereo', 'open_otro', 'Aparato histórico',
      '{"block":7}', 1, 'solo', 'nudo', 'veracruz', 'orizaba-2027', 'user-1'
    );
    INSERT INTO registration_dance_participants (dance_id, participant_id)
      VALUES ('dance-existing', 'participant-1');
    INSERT INTO registration_dance_choreographers (dance_id, choreographer_id)
      VALUES ('dance-existing', 'choreographer-1');
  `);

  sqlite.exec(migration);

  assert.deepEqual(
    { ...sqlite.prepare(`SELECT subgenre_detail, program_json, is_releve, event_id FROM registration_dances WHERE id = 'dance-existing'`).get() },
    { subgenre_detail: "Aparato histórico", program_json: '{"block":7}', is_releve: 1, event_id: "orizaba-2027" },
  );

  for (const [subgenre, genre, level] of [
    ["showdance", "motion", null],
    ["open_cintas", "aereo", "intermedio"],
    ["open_cadenas", "aereo", "intermedio"],
    ["open_espiral", "aereo", "intermedio"],
    ["open_aerial", "aereo", "intermedio"],
  ]) {
    sqlite.prepare(`INSERT INTO registration_dances
      (id, academy_id, title, genre, subgenre, category, level, venue, event_id)
      VALUES (?, 'academy-1', ?, ?, ?, 'solo', ?, 'veracruz', 'orizaba-2027')`)
      .run(`dance-${subgenre}`, subgenre, genre, subgenre, level);
  }

  const indexes = new Set(sqlite.prepare("SELECT name FROM sqlite_schema WHERE type = 'index' AND tbl_name = 'registration_dances'").all().map((row) => row.name));
  for (const index of [
    "idx_registration_dances_academy_id",
    "idx_registration_dances_venue",
    "idx_registration_dances_event_id",
  ]) assert.ok(indexes.has(index), index);

  assert.equal(sqlite.prepare("PRAGMA foreign_key_check").all().length, 0);
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS total FROM registration_dance_participants WHERE dance_id = 'dance-existing'").get().total, 1);
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS total FROM registration_dance_choreographers WHERE dance_id = 'dance-existing'").get().total, 1);
});
