import { Search, X } from "lucide-react";
import { useId } from "react";
import { useLocation } from "react-router";
import { Form } from "@components/form";

export function RailSearch() {
    const id = useId();
    const { search, pathname } = useLocation();
    const query = new URLSearchParams(search).get("q") || "";

    return (
        <Form
            pending="Searching…"
            action="/search"
            role="search"
            className="rail-search flex h-11.5 items-center gap-2.5 rounded-xl bg-soft px-3.5 text-secondary"
        >
            <Search className="flex-none" size={18} aria-hidden="true" />
            <label htmlFor={id} className="sr-only">
                Search
            </label>
            <input
                className="min-w-0 flex-1 border-0 bg-transparent text-label leading-ui font-normal text-content"
                id={id}
                type="search"
                name="q"
                placeholder="Search tracks, topics, people"
                key={query}
                defaultValue={query}
            />
            {pathname === "/search" && (
                <button
                    type="button"
                    aria-label="Clear search"
                    onClick={(event) => {
                        const input = event.currentTarget.form?.querySelector("input");

                        if (input) {
                            input.value = "";
                            input.focus();
                        }
                    }}
                >
                    <X size={15} />
                </button>
            )}
        </Form>
    );
}
