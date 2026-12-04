import type { FC } from "react";

import AllMoviesList from "./AllMoviesList";

import type { DbSource } from "@/db/db-source";

type MoviesProps = {
  primaryDbSource: DbSource;
};

const Movies: FC<MoviesProps> = ({ primaryDbSource }) => (
  <AllMoviesList primaryDbSource={primaryDbSource} />
);

export default Movies;
