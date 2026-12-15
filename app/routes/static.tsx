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
}) =>
  metadata(
    (data?.title || "kukijar") + " · kukijar",
    "How kukijar works.",
    data?.url,
  );

export default function Policy() {
  const { kind, title } = useLoaderData<typeof loader>();
  const rules = kind === "rules";

  function renderPolicy() {
    if (rules) {
      return (
        <>
          <aside>
            <div>
              <span>📚</span>
              <p>
                <strong>Every kuki goes in a track.</strong> No random posts.
              </p>
            </div>
            <div>
              <span>🔬</span>
              <p>
                <strong>Show the real work.</strong> Code, a proof, a source, a
                mistake. Building something? Show what you learned, not just
                that you launched.
              </p>
            </div>
            <div>
              <span>🤝</span>
              <p>
                <strong>React to the work,</strong> not the person.
              </p>
            </div>
          </aside>
          {content.rules.map((rule) => {
            function renderRuleDetails() {
              if (rule.weights) {
                return (
                  <dl>
                    {rule.weights.map(([name, weight]) => (
                      <div key={name}>
                        <dt>{name}</dt>
                        <dd>{weight}</dd>
                      </div>
                    ))}
                  </dl>
                );
              }

              return (
                <ul>
                  {rule.paragraphs.slice(1).map((text) => (
                    <li key={text}>{text}</li>
                  ))}
                </ul>
              );
            }

            return (
              <section
                id={rule.title.toLowerCase().replaceAll(" ", "-")}
                key={rule.title}
              >
                <h2>
                  <span aria-hidden="true">{rule.icon}</span>
                  {rule.title}
                </h2>
                <p>{rule.paragraphs[0]}</p>
                {renderRuleDetails()}
                {rule.note && <p className="rule-note">{rule.note}</p>}
                {rule.title === "Leaving probation" && (
                  <p className="rule-note">
                    <b>✓ Full member</b> 3 kukis a day, Explore, and 2 invites.
                  </p>
                )}
              </section>
            );
          })}
          <footer>
            🚫 No like counts 🚫 No follower counts 🚫 No algorithm 🚫 No paid
            reach
          </footer>
        </>
      );
    }

    return (
      <>
        <aside>
          We collect only what we need to run kukijar. We don’t sell your data
          or show ads.
        </aside>
        {content.privacy.map((section) => {
          function renderParagraphs() {
            if (section.paragraphs.length === 1) {
              return <p>{section.paragraphs[0]}</p>;
            }

            return (
              <ul>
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
            <section key={section.title}>
              <h2>{section.title}</h2>
              {renderParagraphs()}
            </section>
          );
        })}
      </>
    );
  }

  return (
    <article className={"policy " + kind}>
      <header>
        {rules && <span aria-hidden="true">🍪</span>}
        <h1>{title}</h1>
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
