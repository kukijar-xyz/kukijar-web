import { metadata } from "../../meta";

export function loader() {
    throw new Response("Not found", { status: 404 });
}

export const meta = () => metadata("Page not found · kukijar");

export default function NotFound() {
    return null;
}
