import { route, type RouteConfig } from "@react-router/dev/routes";
export default [route("__ui", "routes/gallery.tsx"), route("*", "routes/legacy.ts")] satisfies RouteConfig;
