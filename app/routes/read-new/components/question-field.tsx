import { useState } from "react";
import { Field, Input } from "../../../components/ui";

export function QuestionField() {
    const [question, setQuestion] = useState("What do you want to get out of this book?");

    return (
        <div>
            <Field id="question" label="Question for people who ask to join">
                <Input
                    id="question"
                    name="question"
                    value={question}
                    onChange={(event) => setQuestion(event.target.value)}
                    required
                    maxLength={200}
                />
            </Field>
            <p>
                <span className="float-right">{question.length} / 200</span>Only you see the
                answers.
            </p>
        </div>
    );
}
