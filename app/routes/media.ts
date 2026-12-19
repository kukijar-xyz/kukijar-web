import type { LoaderFunctionArgs } from "react-router";
import { mediaFile } from "../api/media.server";

export const loader = ({ params }: LoaderFunctionArgs) =>
  mediaFile(params["*"]!);
