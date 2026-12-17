import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { appOrigin } from "../api/http.server";

import content from "../content/policies.json";
import { metadata } from "../meta";

export function loader({ request, url }: LoaderFunctionArgs) {
  const kind = url.pathname === "/privacy" ? "privacy" : "rules";

  return {
    kind,
    title: kind === "privacy" ? "Privacy" : "House rules",
    url: appOrigin(request) + "/" + kind,
  };
}

export const meta = ({
  loaderData: data,
}: {
  loaderData?: ReturnType<typeof loader>;
}) => {
  let description =
    "How kukijar works: tracks, probation, reactions, folding, trust and invites.";
  if (data?.kind === "privacy") {
    description = "What kukijar collects, what is public, and your choices.";
  }
  return metadata(
    (data?.title || "kukijar") + " · kukijar",
    description,
    data?.url,
  );
};

export default function Policy() {
  const { kind, title } = useLoaderData<typeof loader>();
  const rules = kind === "rules";

  function renderPolicy() {
    if (rules) {
      return (
        <>
          <aside className="mb-1 grid gap-3.5 rounded-sheet bg-ink px-4.75 py-5.5 desktop:my-3.5 desktop:grid-cols-2 desktop:gap-4 desktop:rounded-panel desktop:px-6">
            <div className="flex gap-3">
              <span className="text-display leading-none">📚</span>
              <p>
                <strong>Every kuki goes in a track.</strong> No random posts.
              </p>
            </div>
            <div className="flex gap-3">
              <span className="text-display leading-none">🔬</span>
              <p>
                <strong>Show the real work.</strong> Code, a proof, a source, a
                mistake. Building something? Show what you learned, not just
                that you launched.
              </p>
            </div>
            <div className="flex gap-3">
              <span className="text-display leading-none">🤝</span>
              <p>
                <strong>React to the work,</strong> not the person.
              </p>
            </div>
          </aside>
          {content.rules.map((rule) => {
            function renderRuleDetails() {
              if (rule.weights) {
                return (
                  <dl className="mt-3 grid gap-1.5 text-sm leading-copy">
                    {rule.weights.map(([name, weight]) => (
                      <div className="flex items-center gap-2.5" key={name}>
                        <dt className="w-25 text-content desktop:w-27.5">
                          {name}
                        </dt>
                        <dd className="flex items-center gap-2.5 text-secondary before:h-2.5 before:w-6.5 before:rounded-md before:bg-muted desktop:before:w-12.5">
                          {weight}
                        </dd>
                      </div>
                    ))}
                  </dl>
                );
              }

              return (
                <ul className="mt-3 grid gap-1.5 text-sm leading-copy text-content">
                  {rule.paragraphs.slice(1).map((text) => (
                    <li key={text}>{text}</li>
                  ))}
                </ul>
              );
            }

            return (
              <section
                className="rounded-sheet border border-line bg-card p-4.5 desktop:rounded-panel desktop:px-5.5"
                id={rule.title.toLowerCase().replaceAll(" ", "-")}
                key={rule.title}
              >
                <h2>
                  <span
                    className="grid size-11 place-items-center rounded-xl bg-soft leading-ui font-normal"
                    aria-hidden="true"
                  >
                    {rule.icon}
                  </span>
                  {rule.title}
                </h2>
                <p>{rule.paragraphs[0]}</p>
                {renderRuleDetails()}
                {rule.note && (
                  <p className="mt-3 text-sm leading-copy text-secondary">
                    {rule.note}
                  </p>
                )}
                {rule.title === "Leaving probation" && (
                  <p className="mt-3 text-sm leading-copy text-secondary">
                    <b className="mr-1 inline-block rounded-card bg-success-bg px-2.5 py-1 leading-help font-semibold text-success">
                      ✓ Full member
                    </b>{" "}
                    3 kukis a day, Explore, and 2 invites.
                  </p>
                )}
              </section>
            );
          })}
          <footer className="mt-3 text-sm leading-copy text-secondary">
            🚫 No like counts 🚫 No follower counts 🚫 No algorithm 🚫 No paid
            reach
          </footer>
        </>
      );
    }

    return (
      <>
        <aside className="rounded-sheet bg-ink px-4.75 py-4.5 text-base leading-normal font-medium text-on-ink desktop:rounded-panel desktop:px-6.5 desktop:py-5 desktop:text-lg desktop:leading-normal">
          We collect only what we need to run kukijar. We don’t sell your data
          or show ads.
        </aside>
        {content.privacy.map((section) => {
          function renderParagraphs() {
            if (section.paragraphs.length === 1) {
              return <p>{section.paragraphs[0]}</p>;
            }

            return (
              <ul className="list-disc space-y-2.5 pl-5">
                {section.paragraphs.map((text) => {
                  let end;
                  if (section.title === "What we collect") {
                    end = text.indexOf(".") + 1;
                  } else {
                    end = 0;
                  }

                  return (
                    <li key={text}>
                      {end > 0 && <strong>{text.slice(0, end)}</strong>}
                      {text.slice(end)}
                    </li>
                  );
                })}
              </ul>
            );
          }

          return (
            <section
              className="rounded-sheet border border-line bg-card px-4.75 py-4.5 desktop:rounded-panel desktop:px-6.5 desktop:py-5"
              key={section.title}
            >
              <h2>{section.title}</h2>
              {renderParagraphs()}
            </section>
          );
        })}
      </>
    );
  }

  return (
    <article
      className={
        "policy grid grid-cols-1 gap-3 text-label leading-copy wrap-anywhere text-body " +
        kind
      }
    >
      <header className="max-desktop:px-1.5 max-desktop:pt-4 max-desktop:pb-1">
        {rules && (
          <span className="leading-none" aria-hidden="true">
            🍪
          </span>
        )}
        <h1 className="font-bold text-ink">{title}</h1>
        <p>
          {rules
            ? "How kukijar works, in two minutes."
            : "Last updated December 11, 2026"}
        </p>
      </header>
      {renderPolicy()}
    </article>
  );
}
