import { createContext } from "react";

// Maps an image id to its URL, so a picture block can show its preview.
export const ImageContext = createContext<Record<string, string>>({});
