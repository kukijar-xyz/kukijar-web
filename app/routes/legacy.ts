import type { Route } from "./+types/legacy";
import { proxy } from "../api/proxy.server";
export const loader = ({ request }: Route.LoaderArgs) => proxy(request);
export const action = ({ request }: Route.ActionArgs) => proxy(request);
