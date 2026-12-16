import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [
        {
          text: [
            "caption",
            "label",
            "subtitle",
            "section",
            "title",
            "dialog",
            "display",
          ],
        },
      ],
    },
  },
});

export const cn = (...values: ClassValue[]) => twMerge(clsx(values));
