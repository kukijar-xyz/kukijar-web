import { Link } from "react-router";

export function WritingTips() {
  return (
    <section className="writing-tips" aria-label="Writing tips">
      <h2>What makes a good kuki</h2>
      <ul>
        <li>
          <strong>Your own words.</strong> Write what you understood. Don’t
          paste AI-generated text; readers can mark it as slop.
        </li>
        <li>
          <strong>Show the real work.</strong> Code, a link, a source, a formula
          or a screenshot, so readers can check it.
        </li>
        <li>
          <strong>Building something?</strong> Show what you learned, not just
          that you launched.
        </li>
        <li>
          <strong>Mistakes count.</strong> What broke and how you fixed it is
          often the most useful part.
        </li>
        <li>
          <strong>One idea, short.</strong> Lead with the point: the feed shows
          only chunk 1. Add chunks for the details.
        </li>
      </ul>
      <Link to="/rules">Read the house rules</Link>
    </section>
  );
}
