import { contextBridge, ipcRenderer } from "electron";

import type { API } from "./api";

import {
  FETCH_ARTIST_ENTRIES_GROUPED_BY_TYPE,
  FETCH_ARTIST_ENTRIES_OF_TYPE,
  CREATE_MUSICAL_ENTRY,
  FETCH_ENTRY_TYPES,
  FETCH_TAGS,
  GET_ARTIST_BY_ID,
  QUERY_ARTIST,
  UPDATE_ARTIST,
  OPEN_ARTIST_WINDOW,
  OPEN_ENTRY_WINDOW,
  SEARCH_ENTRIES,
} from "@/appConstants/ipcEvents";
import type { DbSource } from "@/db/db-source";
import type { UpdateArtistInput } from "@/types/artists";
import type {
  FetchArtistEntriesOfTypeParams,
  CreateArtistWindowParams,
  CreateEntryWindowParams,
  CreateMusicalEntryInput,
  SearchEntriesParams,
} from "@/types/entries";

const api = {
  queryArtists: (query: string, dbSource: DbSource) =>
    ipcRenderer.invoke(QUERY_ARTIST, query, dbSource),
  getArtistById: (artistId: string, dbSource: DbSource) =>
    ipcRenderer.invoke(GET_ARTIST_BY_ID, artistId, dbSource),
  updateArtist: (input: UpdateArtistInput, dbSource: DbSource) =>
    ipcRenderer.invoke(UPDATE_ARTIST, input, dbSource),
  searchEntries: (params: SearchEntriesParams, dbSource: DbSource) =>
    ipcRenderer.invoke(SEARCH_ENTRIES, params, dbSource),
  fetchArtistEntriesGroupedByType: (artistId: string, dbSource: DbSource) =>
    ipcRenderer.invoke(
      FETCH_ARTIST_ENTRIES_GROUPED_BY_TYPE,
      artistId,
      dbSource,
    ),
  fetchArtistEntriesOfType: (
    params: FetchArtistEntriesOfTypeParams,
    dbSource: DbSource,
  ) => ipcRenderer.invoke(FETCH_ARTIST_ENTRIES_OF_TYPE, params, dbSource),
  fetchTags: (dbSource: DbSource) => ipcRenderer.invoke(FETCH_TAGS, dbSource),
  fetchEntryTypes: (dbSource: DbSource) =>
    ipcRenderer.invoke(FETCH_ENTRY_TYPES, dbSource),
  createMusicalEntry: (input: CreateMusicalEntryInput, dbSource: DbSource) =>
    ipcRenderer.invoke(CREATE_MUSICAL_ENTRY, input, dbSource),
  openNewEntryWindow: (params: CreateEntryWindowParams) =>
    ipcRenderer.send(OPEN_ENTRY_WINDOW, params),
  openNewArtistWindow: (params: CreateArtistWindowParams) =>
    ipcRenderer.send(OPEN_ARTIST_WINDOW, params),
} as const satisfies API;

contextBridge.exposeInMainWorld("api", api);
