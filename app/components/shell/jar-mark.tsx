import { useId } from "react";
import { JarIcon } from "../jar-icon";

export function JarMark({ size = 32 }: { size?: number }) {
    const mask = useId();

    return <JarIcon size={size} mask={mask} />;
}
