import * as m from "motion/react-m";
import { Switch as S } from "radix-ui";
import type { ComponentProps } from "react";

export function Switch(props: ComponentProps<typeof S.Root>) {
  return (
    <S.Root {...props}>
      <S.Thumb asChild>
        <m.span
          initial={false}
          animate={{ x: props.checked ? "var(--switch-travel)" : "0px" }}
          transition={{ type: "spring", stiffness: 620, damping: 27 }}
        />
      </S.Thumb>
    </S.Root>
  );
}
