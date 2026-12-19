import type { LucideIcon } from "lucide-react";
import { Toolbar } from "radix-ui";
import { Button } from "../../components/ui";

export function ToolButton({
    icon: Icon,
    label,
    title = label,
    pressed,
    className,
    onClick,
}: {
    icon: LucideIcon;
    label: string;
    title?: string;
    pressed: boolean;
    className: string;
    onClick: () => void;
}) {
    return (
        <Toolbar.Button asChild>
            <Button
                type="button"
                variant="ghost"
                className={className}
                aria-label={label}
                title={title}
                aria-pressed={pressed}
                onClick={onClick}
            >
                <Icon size={18} aria-hidden="true" />
            </Button>
        </Toolbar.Button>
    );
}
