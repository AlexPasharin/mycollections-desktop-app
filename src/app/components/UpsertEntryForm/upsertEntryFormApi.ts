import type { GetArtistById, QueryArtist } from "@/types/artists";
import type {
  CreateArtistWindowParams,
  CreateMusicalEntry,
  UpdateMusicalEntry,
} from "@/types/entries";
import type { FetchEntryTypes } from "@/types/entryTypes";
import type { GetEntryReleaseTagIds } from "@/types/releases";

export type UpsertEntryFormUpdateApi = {
  fetchEntryTypes: FetchEntryTypes;
  queryArtists: QueryArtist;
  getArtistById: GetArtistById;
  openNewArtistWindow: (params: CreateArtistWindowParams) => void;
  getEntryReleaseTagIds: GetEntryReleaseTagIds;
  updateMusicalEntry: UpdateMusicalEntry;
};

export type UpsertEntryFormCreateApi = {
  fetchEntryTypes: FetchEntryTypes;
  queryArtists: QueryArtist;
  getArtistById: GetArtistById;
  openNewArtistWindow: (params: CreateArtistWindowParams) => void;
  createMusicalEntry: CreateMusicalEntry;
};
