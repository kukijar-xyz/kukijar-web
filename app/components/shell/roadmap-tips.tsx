import { Card } from "@components/ui";

export function RoadmapTips() {
    return (
        <Card className="px-4.5 py-4">
            <h2 className="text-sm leading-ui font-bold">How roadmaps work</h2>
            <ul className="mt-2.5 grid list-disc gap-1.5 pl-4.5 text-caption leading-normal text-secondary">
                <li>Made a plan with AI or in a doc? Paste each part into its step, as it is.</li>
                <li>Check a step on the Roadmap tab when it’s done.</li>
                <li>Pick a step when you post a kuki. It shows under that step.</li>
                <li>A step checked without a kuki shows faint. Show the real work.</li>
                <li>
                    Drag a step by its handle to reorder. With a keyboard, press Space, use the
                    arrow keys, then press Space again.
                </li>
                <li>Deleting a step never deletes its kukis.</li>
            </ul>
        </Card>
    );
}
