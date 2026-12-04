import { dbClient } from "../client/kysely";

import type { FetchMovies } from "@/types/movies";

export const fetchMovies: FetchMovies = (dbSource) =>
  dbClient(dbSource)
    .selectFrom("movies")
    .select(["movieId", "name"])
    .orderBy("name")
    .execute();
