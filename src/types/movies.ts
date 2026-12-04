import type { DbSource } from "@/db/db-source";

export type MovieListItem = {
  movieId: string;
  name: string;
};

export type FetchMovies = (dbSource: DbSource) => Promise<MovieListItem[]>;

export type CreateMoviesWindowParams = {
  source: DbSource;
};
