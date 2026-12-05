import { entityKey, useAppSession } from '@ismou-workspace/app-react';
import {
  FileTypeIcon,
  SELECTABLE_ATTRIBUTE,
  useDragSource,
  useDropTarget,
} from '@ismou-workspace/ui';
import { UserIcon } from '@phosphor-icons/react';
import type * as React from 'react';
import { thumbnailUrl } from '../../api/drive-items.api';
import { useMessages } from '../../translations';
import type { DriveEntity } from '../items/drive-entity';
import { subjectOf, thumbnailFitOf } from '../items/drive-item-labels';
import { useDriveClipboard } from '../items/use-drive-clipboard';
import { useDriveItemActions } from '../items/use-drive-item-actions';
import { useKindIcon } from '../items/use-drive-kinds';
import { DRIVE_ITEM_DRAG_TYPE, useDriveMoves } from '../items/use-drive-moves';
import { useDriveWorkspace } from '../workspace/drive-workspace';

/** How a click picks items, as in a file manager. */
export interface ItemSelectionHandlers {
  /** Items not owned by the account show as shortcuts (the root of its drive). */
  markShortcuts: boolean;
  /** A click: Ctrl/⌘ toggles the item, Shift extends from the last one, a plain click picks it. */
  onSelect: (item: DriveEntity, event: React.MouseEvent | React.KeyboardEvent) => void;
  /** Its checkbox. */
  onToggle: (item: DriveEntity) => void;
}

export interface DriveItemIconProps {
  item: DriveEntity;
  size: 'sm' | 'md' | 'lg';
  /** A shortcut to an item shared with the account: a person over its corner. */
  shortcut?: boolean;
}

/**
 * The picture of an item: its thumbnail when it has one, else the icon of its kind when an app
 * supports it, its type's mark otherwise.
 */
export function DriveItemIcon({ item, size, shortcut = false }: DriveItemIconProps) {
  const kindIcon = useKindIcon();
  return (
    <FileTypeIcon
      kind={item.data.kind}
      contentType={item.data.contentType}
      name={item.data.name}
      thumbnailUrl={item.data.hasThumbnail ? thumbnailUrl(item) : undefined}
      fit={thumbnailFitOf(item)}
      iconUrl={kindIcon(item.data)}
      badge={shortcut ? <UserIcon weight="bold" /> : undefined}
      size={size}
    />
  );
}

/** Whether the item shows as a shortcut, among items listed with `markShortcuts`. */
export function useIsShortcut(item: DriveEntity, markShortcuts: boolean): boolean {
  const { account } = useAppSession();
  return markShortcuts && item.ownerId !== account.id;
}

/**
 * What a row and a tile share: dragging (the whole selection when the item is part of it),
 * taking drops when it is a folder, its menu, and its clicks and keys. A double click or Enter
 * opens it. Its menu acts like a file manager's: on the selection when the item is part of it;
 * otherwise the item alone is selected first.
 */
export function useItemInteractions(
  item: DriveEntity,
  { onSelect, onToggle, markShortcuts }: ItemSelectionHandlers,
) {
  const t = useMessages();
  const shortcut = useIsShortcut(item, markShortcuts);
  const { selectedKeys, selectedItems, setSelection } = useDriveWorkspace();
  const actions = useDriveItemActions();
  const moves = useDriveMoves();
  const { isCut } = useDriveClipboard();
  const selected = selectedKeys.has(entityKey(item));
  const draggedCount = selected ? selectedKeys.size : 1;

  const drag = useDragSource(
    {
      type: DRIVE_ITEM_DRAG_TYPE,
      id: entityKey(item),
      label: draggedCount > 1 ? t.labels.itemCount(draggedCount) : item.data.name,
      preview: <DriveItemIcon item={item} size="sm" shortcut={shortcut} />,
    },
    { disabled: !moves.canMove(item) },
  );
  const target = moves.folderTargetOf(item);
  const drop = useDropTarget({
    id: `drive-folder:${entityKey(item)}`,
    label: item.data.name,
    accepts: (dragged) =>
      item.data.kind === 'folder' && moves.canMoveInto(target, moves.itemsOf(dragged)),
    onDrop: (dragged) => moves.moveInto(target, moves.itemsOf(dragged), { notify: true }),
  });

  const targetProps = {
    ...drag.props,
    'data-drive-item': '',
    'aria-pressed': selected,
    onClick: (event: React.MouseEvent) => onSelect(item, event),
    onDoubleClick: () => actions.open(item),
    onKeyDown: (event: React.KeyboardEvent) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        actions.open(item);
      } else if (event.key === ' ') {
        event.preventDefault();
        onToggle(item);
      }
    },
  };

  return {
    shortcut,
    selected,
    /**
     * On the whole row or tile: a click elsewhere in the list is a click beside the items, and a
     * band drawn over the list picks it.
     */
    entryProps: {
      'data-drive-entry': '',
      [SELECTABLE_ATTRIBUTE]: entityKey(item),
      // Cut, waiting to be pasted elsewhere.
      dimmed: isCut(item),
    },
    menu: {
      label: t.browser.actionsFor(subjectOf(selected ? selectedItems : [item])),
      // A right-click acts on the selection when the item is part of it, else on the item alone.
      actions: actions.actionsForItems(selected ? selectedItems : [item]),
      onOpen: () => {
        if (!selected) setSelection([entityKey(item)]);
      },
    },
    drag,
    drop,
    targetProps,
  };
}
