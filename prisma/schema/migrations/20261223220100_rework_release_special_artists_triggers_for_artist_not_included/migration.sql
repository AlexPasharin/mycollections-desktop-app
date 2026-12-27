-- This migration had to be generated empty with --create-only command and populated manually, because it's content cannot be expressed in Prisma schema

-- Reworks triggers from 20261127191752_release_special_artists_association_triggers to take
-- musical_release_special_artists.artist_not_included into account.
--
-- artist_not_included = false: the row is allowed only when the artist is NOT associated with
--   the release's entry under the same (entry_artist_name_id, is_main_artist) pair
--   (NULLs compared with IS NOT DISTINCT FROM).
-- artist_not_included = true: the row is allowed only when
--   1) the artist is one of the release's entry's artists (under any alternative name),
--   2) entry_artist_name_id is NULL,
--   3) is_releases_main_artist equals is_entries_main_artist of the corresponding
--      musical_entries_artists row (NULLs compared with IS NOT DISTINCT FROM).
--
-- entry_has_artist_with_main_flag covers rules 1 and 3 for artist_not_included = true,
-- so rule 2 is checked separately.

-- True when the entry has this artist (under any alternative name) with the given
-- main-artist flag (NULL matches NULL — IS NOT DISTINCT FROM).
CREATE OR REPLACE FUNCTION entry_has_artist_with_main_flag(
	p_entry_id UUID,
	p_artist_id UUID,
	p_is_main_artist BOOLEAN
) RETURNS BOOLEAN
AS $$
	SELECT EXISTS (
		SELECT 1
		FROM musical_entries_artists AS ea
		WHERE ea.entry_id = p_entry_id
			AND ea.artist_id = p_artist_id
			AND ea.is_entries_main_artist IS NOT DISTINCT FROM p_is_main_artist
	);
$$ LANGUAGE sql STABLE;

-- musical_release_special_artists
CREATE OR REPLACE FUNCTION validate_musical_release_special_artists()
RETURNS TRIGGER AS $$
DECLARE
	release_row RECORD;
	entry_row RECORD;
	validation_errors TEXT[];
BEGIN
	SELECT * FROM musical_releases AS r
	WHERE r.release_id = NEW.release_id
	INTO release_row;

	SELECT * FROM musical_entries AS e
	WHERE e.entry_id = release_row.entry_id
	INTO entry_row;

	IF NEW.artist_not_included THEN
		IF NEW.entry_artist_name_id IS NOT NULL THEN
			validation_errors := add_formatted_message(
				validation_errors,
				'Release special artist (release "%s", version "%s", artist id "%s", entry_artist_name_id "%s") with artist_not_included is not allowed: entry_artist_name_id must be null.',
				NEW.release_id::TEXT,
				release_row.release_version,
				NEW.artist_id::TEXT,
				NEW.entry_artist_name_id::TEXT
			);
		END IF;

		IF NOT entry_has_artist_with_main_flag(
			release_row.entry_id,
			NEW.artist_id,
			NEW.is_releases_main_artist
		) THEN
			validation_errors := add_formatted_message(
				validation_errors,
				'Release special artist (release "%s", version "%s", artist id "%s", is_releases_main_artist "%s") with artist_not_included is not allowed: the artist must be associated with the release''s entry "%s" (id "%s") with the same is_entries_main_artist value (including nulls).',
				NEW.release_id::TEXT,
				release_row.release_version,
				NEW.artist_id::TEXT,
				COALESCE(NEW.is_releases_main_artist::TEXT, 'null'),
				entry_row.main_name,
				entry_row.entry_id::TEXT
			);
		END IF;
	ELSIF entry_has_matching_artist_association(
		release_row.entry_id,
		NEW.artist_id,
		NEW.entry_artist_name_id,
		NEW.is_releases_main_artist
	) THEN
		validation_errors := add_formatted_message(
			validation_errors,
			'Release special artist (release "%s", version "%s", artist id "%s", entry_artist_name_id "%s", is_releases_main_artist "%s") is not allowed: this artist is already associated with the release''s entry "%s" (id "%s") under the same alternative name and main-artist flag (including nulls).',
			NEW.release_id::TEXT,
			release_row.release_version,
			NEW.artist_id::TEXT,
			COALESCE(NEW.entry_artist_name_id::TEXT, 'null'),
			COALESCE(NEW.is_releases_main_artist::TEXT, 'null'),
			entry_row.main_name,
			entry_row.entry_id::TEXT
		);
	END IF;

	IF cardinality(validation_errors) > 0 THEN
		CALL array_of_errors_to_exception(validation_errors);
	END IF;

	RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER validate_musical_release_special_artists
BEFORE INSERT OR UPDATE ON musical_release_special_artists
FOR EACH ROW
EXECUTE FUNCTION validate_musical_release_special_artists();

-- musical_entries_artists: inserting or updating an association must not make an existing
-- release special artist of that entry invalid.
--   * artist_not_included = false special artists must not end up duplicating the new association
--     (INSERT and UPDATE).
--   * artist_not_included = true special artists that relied on the old association must still
--     have an association of the artist with the same main-artist flag after the update (UPDATE only).
-- Deleting associations is handled by a separate trigger below.
CREATE OR REPLACE FUNCTION validate_musical_entries_artists_against_release_special_artists()
RETURNS TRIGGER AS $$
DECLARE
	conflicting_special_artist RECORD;
	entry_row RECORD;
	release_row RECORD;
	validation_errors TEXT[];
BEGIN
	SELECT * FROM musical_entries AS e
	WHERE e.entry_id = NEW.entry_id
	INTO entry_row;

	FOR conflicting_special_artist IN
		SELECT sa.*
		FROM musical_release_special_artists AS sa
		INNER JOIN musical_releases AS r ON r.release_id = sa.release_id
		WHERE NOT sa.artist_not_included
			AND r.entry_id = NEW.entry_id
			AND sa.artist_id = NEW.artist_id
			AND sa.entry_artist_name_id IS NOT DISTINCT FROM NEW.entry_artist_name_id
			AND sa.is_releases_main_artist IS NOT DISTINCT FROM NEW.is_entries_main_artist
	LOOP
		SELECT * FROM musical_releases AS r
		WHERE r.release_id = conflicting_special_artist.release_id
		INTO release_row;

		validation_errors := add_formatted_message(
			validation_errors,
			'Cannot %s entry-artist association (entry "%s", id "%s", artist id "%s", entry_artist_name_id "%s", is_entries_main_artist "%s"): it would duplicate release special artist on release "%s" (version "%s"). A special artist is only allowed when the artist is not on the entry under the same alternative name and main-artist flag (including nulls).',
			lower(TG_OP),
			entry_row.main_name,
			NEW.entry_id::TEXT,
			NEW.artist_id::TEXT,
			COALESCE(NEW.entry_artist_name_id::TEXT, 'null'),
			COALESCE(NEW.is_entries_main_artist::TEXT, 'null'),
			release_row.release_id::TEXT,
			release_row.release_version
		);
	END LOOP;

	IF TG_OP = 'UPDATE' THEN
		-- artist_not_included special artists that relied on the OLD association
		-- (any alternative name; only the artist and main-artist flag matter)
		FOR conflicting_special_artist IN
			SELECT sa.*
			FROM musical_release_special_artists AS sa
			INNER JOIN musical_releases AS r ON r.release_id = sa.release_id
			WHERE sa.artist_not_included
				AND r.entry_id = OLD.entry_id
				AND sa.artist_id = OLD.artist_id
				AND sa.is_releases_main_artist IS NOT DISTINCT FROM OLD.is_entries_main_artist
				-- (entry_id, artist_id) is unique, so the updated row is the only possible support;
				-- it must still be the same entry and artist with a matching main-artist flag
				AND NOT (
					NEW.entry_id = OLD.entry_id
					AND NEW.artist_id = sa.artist_id
					AND NEW.is_entries_main_artist IS NOT DISTINCT FROM sa.is_releases_main_artist
				)
		LOOP
			SELECT * FROM musical_releases AS r
			WHERE r.release_id = conflicting_special_artist.release_id
			INTO release_row;

			validation_errors := add_formatted_message(
				validation_errors,
				'Cannot update entry-artist association (entry "%s", id "%s", artist id "%s"): release special artist with artist_not_included on release "%s" (version "%s") requires the artist to stay associated with the entry with the same main-artist flag (including nulls).',
				entry_row.main_name,
				OLD.entry_id::TEXT,
				OLD.artist_id::TEXT,
				release_row.release_id::TEXT,
				release_row.release_version
			);
		END LOOP;
	END IF;

	IF cardinality(validation_errors) > 0 THEN
		CALL array_of_errors_to_exception(validation_errors);
	END IF;

	RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER validate_musical_entries_artists_against_release_special_artists
BEFORE INSERT OR UPDATE ON musical_entries_artists
FOR EACH ROW
EXECUTE FUNCTION validate_musical_entries_artists_against_release_special_artists();

-- musical_entries_artists: deleting an association must not leave an artist_not_included
-- release special artist without its artist on the entry.
-- (entry_id, artist_id) is unique, so the deleted row is the only possible support.
-- artist_not_included = false special artists can't be broken by a deletion.
CREATE OR REPLACE FUNCTION validate_musical_entries_artists_delete_against_release_special_artists()
RETURNS TRIGGER AS $$
DECLARE
	conflicting_special_artist RECORD;
	entry_row RECORD;
	release_row RECORD;
	validation_errors TEXT[];
BEGIN
	SELECT * FROM musical_entries AS e
	WHERE e.entry_id = OLD.entry_id
	INTO entry_row;

	FOR conflicting_special_artist IN
		SELECT sa.*
		FROM musical_release_special_artists AS sa
		INNER JOIN musical_releases AS r ON r.release_id = sa.release_id
		WHERE sa.artist_not_included
			AND r.entry_id = OLD.entry_id
			AND sa.artist_id = OLD.artist_id
	LOOP
		SELECT * FROM musical_releases AS r
		WHERE r.release_id = conflicting_special_artist.release_id
		INTO release_row;

		validation_errors := add_formatted_message(
			validation_errors,
			'Cannot delete entry-artist association (entry "%s", id "%s", artist id "%s"): release special artist with artist_not_included on release "%s" (version "%s") requires the artist to stay associated with the entry. Delete the special artist first.',
			entry_row.main_name,
			OLD.entry_id::TEXT,
			OLD.artist_id::TEXT,
			release_row.release_id::TEXT,
			release_row.release_version
		);
	END LOOP;

	IF cardinality(validation_errors) > 0 THEN
		CALL array_of_errors_to_exception(validation_errors);
	END IF;

	RETURN OLD;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER validate_musical_entries_artists_delete_against_release_special_artists
BEFORE DELETE ON musical_entries_artists
FOR EACH ROW
EXECUTE FUNCTION validate_musical_entries_artists_delete_against_release_special_artists();

-- musical_releases: changing entry_id must not leave special artists that are invalid
-- for the new entry.
CREATE OR REPLACE FUNCTION validate_musical_releases_special_artists_on_entry_change()
RETURNS TRIGGER AS $$
DECLARE
	special_artist RECORD;
	entry_row RECORD;
	validation_errors TEXT[];
BEGIN
	IF OLD.entry_id IS NOT DISTINCT FROM NEW.entry_id THEN
		RETURN NEW;
	END IF;

	SELECT * FROM musical_entries AS e
	WHERE e.entry_id = NEW.entry_id
	INTO entry_row;

	FOR special_artist IN
		SELECT sa.*
		FROM musical_release_special_artists AS sa
		WHERE sa.release_id = NEW.release_id
			AND (
				CASE WHEN sa.artist_not_included
					THEN NOT entry_has_artist_with_main_flag(
						NEW.entry_id,
						sa.artist_id,
						sa.is_releases_main_artist
					)
					ELSE entry_has_matching_artist_association(
						NEW.entry_id,
						sa.artist_id,
						sa.entry_artist_name_id,
						sa.is_releases_main_artist
					)
				END
			)
	LOOP
		IF special_artist.artist_not_included THEN
			validation_errors := add_formatted_message(
				validation_errors,
				'Cannot change entry_id of release "%s" (version "%s") to entry "%s" (id "%s"): release special artist with artist_not_included (artist id "%s", is_releases_main_artist "%s") has no entry-artist association with the same main-artist flag (including nulls) on the new entry.',
				NEW.release_id::TEXT,
				NEW.release_version,
				entry_row.main_name,
				NEW.entry_id::TEXT,
				special_artist.artist_id::TEXT,
				COALESCE(special_artist.is_releases_main_artist::TEXT, 'null')
			);
		ELSE
			validation_errors := add_formatted_message(
				validation_errors,
				'Cannot change entry_id of release "%s" (version "%s") to entry "%s" (id "%s"): release special artist (artist id "%s", entry_artist_name_id "%s", is_releases_main_artist "%s") matches an existing entry-artist association on the new entry. A special artist is only allowed when the artist is not on the entry under the same alternative name and main-artist flag (including nulls).',
				NEW.release_id::TEXT,
				NEW.release_version,
				entry_row.main_name,
				NEW.entry_id::TEXT,
				special_artist.artist_id::TEXT,
				COALESCE(special_artist.entry_artist_name_id::TEXT, 'null'),
				COALESCE(special_artist.is_releases_main_artist::TEXT, 'null')
			);
		END IF;
	END LOOP;

	-- artist_not_included special artists must also keep entry_artist_name_id null
	-- (guaranteed by the special artists trigger, so nothing extra to check here)

	IF cardinality(validation_errors) > 0 THEN
		CALL array_of_errors_to_exception(validation_errors);
	END IF;

	RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER validate_musical_releases_special_artists_on_entry_change
BEFORE UPDATE OF entry_id ON musical_releases
FOR EACH ROW
EXECUTE FUNCTION validate_musical_releases_special_artists_on_entry_change();
