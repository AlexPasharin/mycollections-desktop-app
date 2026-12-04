import { contextBridge, ipcRenderer } from "electron";

import type { API } from "./api";

import { FETCH_MOVIES } from "@/appConstants/ipcEvents";
import type { DbSource } from "@/db/db-source";

const api = {
  fetchMovies: (dbSource: DbSource) =>
    ipcRenderer.invoke(FETCH_MOVIES, dbSource),
} as const satisfies API;

contextBridge.exposeInMainWorld("api", api);
