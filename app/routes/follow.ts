import type { ActionFunctionArgs } from "react-router";
import { action as social } from "./social";
export const action = (args: ActionFunctionArgs) =>
  social({ ...args, params: { ...args.params, kind: "follow" } });
