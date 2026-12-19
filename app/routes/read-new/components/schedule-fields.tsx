import { dayOfRead } from "../../../components/chapter-fields";
import { Field, Input } from "../../../components/ui";

export function ScheduleFields({
    start,
    setStart,
    pace,
    setPace,
    count,
}: {
    start: string;
    setStart: (start: string) => void;
    pace: number;
    setPace: (pace: number) => void;
    count: number;
}) {
    return (
        <div className="grid grid-cols-1 gap-3 desktop:grid-cols-2">
            <Field id="start" label="Starts">
                <Input
                    id="start"
                    type="date"
                    name="starts_on"
                    required
                    value={start}
                    onChange={(event) => setStart(event.target.value)}
                />
            </Field>
            <fieldset className="flex min-w-0 gap-2">
                <legend className="mb-1.5">Pace</legend>
                {[7, 14].map((days) => (
                    <label
                        className="grid h-11 flex-1 cursor-pointer place-items-center rounded-input border border-line-strong has-checked:border-ink has-checked:bg-subtle has-checked:inset-ring has-checked:inset-ring-ink max-desktop:text-label!"
                        key={days}
                    >
                        <input
                            className="sr-only"
                            type="radio"
                            name="pace_days"
                            value={days}
                            checked={pace === days}
                            onChange={() => setPace(days)}
                        />
                        {days === 7 ? "Every week" : "Every 2 weeks"}
                    </label>
                ))}
            </fieldset>
            {start && (
                <p className="col-span-full">
                    One chapter every {pace === 7 ? "week" : "2 weeks"}. Chapter 1 opens{" "}
                    {dayOfRead(start, 0)}
                    {count > 1 &&
                        " and chapter " + count + " opens " + dayOfRead(start, (count - 1) * pace)}
                    . The read ends {dayOfRead(start, count * pace)}.
                </p>
            )}
        </div>
    );
}
