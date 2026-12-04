import { MOVIES_WINDOW } from "@/appConstants/appWindows";
import type { CreateMoviesWindowParams } from "@/types/movies";
import createWindow from "@/utils/windows";

const createMoviesWindow = (params: CreateMoviesWindowParams) =>
  createWindow(MOVIES_WINDOW)(params);

export default createMoviesWindow;
