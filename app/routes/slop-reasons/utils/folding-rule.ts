import policies from "../../../content/policies.json";

export const foldingRule = policies.rules.find(
  (rule) => rule.title === "Folding",
)!.paragraphs[0];
