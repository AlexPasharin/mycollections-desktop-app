import { contextBridge, ipcRenderer } from "electron";

import type { API } from "./api";

import {
  CREATE_ARTIST,
  FETCH_ARTISTS,
  OPEN_ARTIST_WINDOW,
  OPEN_ENTRY_WINDOW,
  OPEN_LABELS_WINDOW,
  OPEN_MOVIES_WINDOW,
  OPEN_TAGS_WINDOW,
  QUERY_ARTIST,
  SEARCH_ENTRIES,
} from "@/appConstants/ipcEvents";
import type { DbSource } from "@/db/db-source";
import type { CreateArtistInput } from "@/types/artists";
import type {
  CreateArtistWindowParams,
  CreateEntryWindowParams,
  SearchEntriesParams,
} from "@/types/entries";
import type { CreateLabelsWindowParams } from "@/types/labels";
import type { CreateMoviesWindowParams } from "@/types/movies";
import type { CreateTagsWindowParams } from "@/types/tags";

const api = {
  fetchArtists: (params, dbSource) =>
    ipcRenderer.invoke(FETCH_ARTISTS, params, dbSource),
  queryArtists: (query, dbSource) =>
    ipcRenderer.invoke(QUERY_ARTIST, query, dbSource),
  createArtist: (input: CreateArtistInput, dbSource: DbSource) =>
    ipcRenderer.invoke(CREATE_ARTIST, input, dbSource),
  searchEntries: (params: SearchEntriesParams, dbSource: DbSource) =>
    ipcRenderer.invoke(SEARCH_ENTRIES, params, dbSource),
  openNewEntryWindow: (params: CreateEntryWindowParams) =>
    ipcRenderer.send(OPEN_ENTRY_WINDOW, params),
  openNewArtistWindow: (params: CreateArtistWindowParams) =>
    ipcRenderer.send(OPEN_ARTIST_WINDOW, params),
  openNewTagsWindow: (params: CreateTagsWindowParams) =>
    ipcRenderer.send(OPEN_TAGS_WINDOW, params),
  openNewLabelsWindow: (params: CreateLabelsWindowParams) =>
    ipcRenderer.send(OPEN_LABELS_WINDOW, params),
  openNewMoviesWindow: (params: CreateMoviesWindowParams) =>
    ipcRenderer.send(OPEN_MOVIES_WINDOW, params),
} as const satisfies API;

contextBridge.exposeInMainWorld("api", api);
