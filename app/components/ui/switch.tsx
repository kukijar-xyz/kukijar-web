import { Switch as S } from "radix-ui";
import type { ComponentProps } from "react";

export function Switch(props: ComponentProps<typeof S.Root>) {
  return (
    <S.Root {...props}>
      <S.Thumb />
    </S.Root>
  );
}
