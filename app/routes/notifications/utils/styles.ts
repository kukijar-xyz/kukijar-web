export const noticeRow =
    "relative flex gap-3 not-first:border-t not-first:border-line-soft px-4.5 py-3.5 max-desktop:data-[new=false]:px-3.5 desktop:gap-3.5 desktop:px-5 desktop:py-4";
export const actorsStyle =
    "notice-actors relative grid size-9 flex-none place-items-center rounded-full has-[>svg]:bg-soft has-[>svg]:text-secondary desktop:size-10";
export const noticeCopy =
    "notice-copy flex min-w-0 flex-1 flex-col gap-1.5 text-sm leading-copy wrap-anywhere desktop:gap-2 desktop:text-label desktop:leading-normal";
export const excerptStyle =
    "truncate rounded-input border border-line-soft bg-subtle px-3 py-2 text-sm leading-copy text-body";
// Module scope keeps the ref stable, so a re-render does not focus the row again.
export const focusOnMount = (element: HTMLElement | null) => element?.focus();
