-- DropIndex
DROP INDEX "musical_entries_artists_entry_id_artist_id_entry_artist_nam_key";

-- CreateIndex
CREATE UNIQUE INDEX "musical_entries_artists_entry_id_artist_id_key" ON "musical_entries_artists"("entry_id", "artist_id");
