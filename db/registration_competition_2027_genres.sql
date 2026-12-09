-- Expand the registration catalog for Primavera 2027 without losing existing
-- choreography metadata. SQLite CHECK constraints require a table rebuild.
PRAGMA foreign_keys = OFF;

DROP TABLE IF EXISTS registration_dances_next;

CREATE TABLE registration_dances_next (
  id TEXT PRIMARY KEY,
  academy_id TEXT NOT NULL REFERENCES registration_academies(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  genre TEXT NOT NULL CHECK (genre IN ('aereo', 'motion')),
  subgenre TEXT NOT NULL CHECK (
    subgenre IN (
      'aro',
      'tela',
      'open_aerial',
      'open_trapecio',
      'open_cuna',
      'open_cintas',
      'open_cadenas',
      'open_espiral',
      'open_luna',
      'open_esfera',
      'open_pole_aereo',
      'open_suspension_capilar',
      'open_otro',
      'acrojazz',
      'ballet',
      'belly_dance',
      'contemporaneo',
      'folklore',
      'jazz',
      'lirico',
      'open_motion',
      'showdance',
      'urbanos'
    )
  ),
  subgenre_detail TEXT,
  program_json TEXT CHECK (program_json IS NULL OR json_valid(program_json)),
  is_releve INTEGER NOT NULL DEFAULT 0 CHECK (is_releve IN (0, 1)),
  category TEXT NOT NULL CHECK (
    category IN (
      'solo',
      'duo',
      'trio',
      'grupo',
      'dupla_1_aparato',
      'duo_2_aparatos',
      'terna_1_aparato',
      'trio_3_aparatos'
    )
  ),
  level TEXT CHECK (
    (genre = 'motion' AND level IS NULL)
    OR (genre = 'aereo' AND level IN ('nudo', 'principiante', 'intermedio', 'avanzado', 'elite'))
  ),
  venue TEXT NOT NULL CHECK (venue IN ('cdmx', 'puebla', 'edomex', 'veracruz')),
  event_id TEXT,
  created_by_user_id TEXT REFERENCES registration_users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT INTO registration_dances_next (
  id,
  academy_id,
  title,
  genre,
  subgenre,
  subgenre_detail,
  program_json,
  is_releve,
  category,
  level,
  venue,
  event_id,
  created_by_user_id,
  created_at,
  updated_at
)
SELECT
  id,
  academy_id,
  title,
  genre,
  subgenre,
  subgenre_detail,
  program_json,
  is_releve,
  category,
  level,
  venue,
  event_id,
  created_by_user_id,
  created_at,
  updated_at
FROM registration_dances;

-- SQLite validates dependent views while renaming the replacement table.
-- Recreate the only view that reads registration_dances around the swap.
DROP VIEW IF EXISTS participant_portal_memberships;

DROP TABLE registration_dances;
ALTER TABLE registration_dances_next RENAME TO registration_dances;

CREATE VIEW IF NOT EXISTS participant_portal_memberships AS
SELECT dp.participant_id,dp.dance_id FROM registration_dance_participants dp
UNION
SELECT pd.participant_id,pd.dance_id FROM participant_portal_additional_dances pd
JOIN registration_participants p ON p.id=pd.participant_id
JOIN participant_portal_events e ON e.id=pd.event_id
JOIN registration_dances d ON d.id=pd.dance_id AND d.academy_id=p.academy_id AND d.venue=e.venue
WHERE json_valid(d.program_json) AND json_extract(d.program_json,'$.eventId')=pd.event_id
UNION
SELECT gd.guest_id AS participant_id,gd.dance_id FROM participant_portal_guest_dances gd
JOIN participant_portal_guests g ON g.id=gd.guest_id
JOIN participant_portal_events e ON e.id=g.event_id
JOIN registration_dances d ON d.id=gd.dance_id AND d.academy_id=g.academy_id AND d.venue=e.venue
WHERE json_valid(d.program_json) AND json_extract(d.program_json,'$.eventId')=g.event_id;

CREATE INDEX IF NOT EXISTS idx_registration_dances_academy_id ON registration_dances(academy_id);
CREATE INDEX IF NOT EXISTS idx_registration_dances_venue ON registration_dances(venue);
CREATE INDEX IF NOT EXISTS idx_registration_dances_event_id ON registration_dances(event_id);

PRAGMA foreign_keys = ON;
