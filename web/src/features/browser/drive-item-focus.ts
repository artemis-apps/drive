/** Marks each item's whole entry (a row, a tile, with its checkbox and menu button). */
export const ENTRY_SELECTOR = '[data-drive-entry]';

/** Marks the focusable items (rows or tiles), for arrow-key navigation and `focusFirstItem`. */
export const ITEM_SELECTOR = '[data-drive-item]';

/** Moves the focus to the first listed item (e.g. Enter in the search box). */
export function focusFirstItem(): boolean {
  const item = document.querySelector<HTMLElement>(ITEM_SELECTOR);
  item?.focus();
  return item !== null;
}
