import {
    closestCenter,
    DndContext,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
} from "@dnd-kit/core";
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    useSortable,
    verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowDown, ArrowUp, GripVertical } from "lucide-react";
import type { ReactNode } from "react";
import { Button, Card, Row } from "./ui";

export function SortableList<T extends { id: string }>({
    items,
    onChange,
    children,
}: {
    items: T[];
    onChange: (items: T[]) => void;
    children: (item: T, index: number) => ReactNode;
}) {
    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        }),
    );

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={({ active, over }) => {
                if (over && active.id !== over.id) {
                    onChange(
                        arrayMove(
                            items,
                            items.findIndex((item) => item.id === active.id),
                            items.findIndex((item) => item.id === over.id),
                        ),
                    );
                }
            }}
        >
            <SortableContext items={items} strategy={verticalListSortingStrategy}>
                {items.map((item, index) => (
                    <SortableItem
                        key={item.id}
                        id={item.id}
                        index={index}
                        last={index === items.length - 1}
                        move={(offset) => onChange(arrayMove(items, index, index + offset))}
                    >
                        {children(item, index)}
                    </SortableItem>
                ))}
            </SortableContext>
        </DndContext>
    );
}

function SortableItem({
    id,
    index,
    last,
    move,
    children,
}: {
    id: string;
    index: number;
    last: boolean;
    move: (offset: number) => void;
    children: ReactNode;
}) {
    const sortable = useSortable({ id });

    return (
        <div
            ref={sortable.setNodeRef}
            style={{
                transform: CSS.Transform.toString(sortable.transform),
                transition: sortable.transition,
            }}
        >
            <Card className="sortable-entry">
                <Row className="sort-handles mb-3">
                    <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        aria-label={"Move item " + (index + 1)}
                        {...sortable.attributes}
                        {...sortable.listeners}
                    >
                        <GripVertical />
                    </Button>
                    <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        disabled={index === 0}
                        onClick={() => move(-1)}
                        aria-label="Move up"
                    >
                        <ArrowUp size={18} />
                    </Button>
                    <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        disabled={last}
                        onClick={() => move(1)}
                        aria-label="Move down"
                    >
                        <ArrowDown size={18} />
                    </Button>
                </Row>
                {children}
            </Card>
        </div>
    );
}
