import type { CreateArtist, FetchArtists, QueryArtist } from "@/types/artists";
import type {
  CreateArtistWindowParams,
  CreateEntryWindowParams,
  SearchEntries,
} from "@/types/entries";
import type { CreateLabelsWindowParams } from "@/types/labels";
import type { CreateMoviesWindowParams } from "@/types/movies";
import type { CreateTagsWindowParams } from "@/types/tags";

export type API = {
  fetchArtists: FetchArtists;
  queryArtists: QueryArtist;
  createArtist: CreateArtist;
  searchEntries: SearchEntries;
  openNewEntryWindow: (params: CreateEntryWindowParams) => void;
  openNewArtistWindow: (params: CreateArtistWindowParams) => void;
  openNewTagsWindow: (params: CreateTagsWindowParams) => void;
  openNewLabelsWindow: (params: CreateLabelsWindowParams) => void;
  openNewMoviesWindow: (params: CreateMoviesWindowParams) => void;
};

// eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion, @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
const api: API = (window as any).api;

export default api;
