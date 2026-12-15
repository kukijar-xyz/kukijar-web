import type { LoaderFunctionArgs, ActionFunctionArgs } from "react-router";
import { proxy } from "../api/proxy.server";
export const loader = ({ request }: LoaderFunctionArgs) => proxy(request);
export const action = ({ request }: ActionFunctionArgs) => proxy(request);
