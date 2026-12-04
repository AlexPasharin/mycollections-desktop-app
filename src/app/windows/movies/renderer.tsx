import { createRoot } from "react-dom/client";

import MoviesWindowWrapper from "./MoviesWindowWrapper";

import "@/styles/tailwind.css";

const root = createRoot(document.body);
root.render(<MoviesWindowWrapper />);
