import { entityKey } from '@ismou-workspace/app-react';
import {
  EntityMenu,
  EntityMenuButton,
  Identity,
  RowAction,
  RowList,
  RowListItem,
  RowMeta,
  RowSelect,
  RowTarget,
  Separator,
  Stack,
} from '@ismou-workspace/ui';
import { Fragment } from 'react';
import { useMessages } from '../../translations';
import type { DriveEntity } from '../items/drive-entity';
import { useItemLabels } from '../items/drive-item-labels';
import {
  DriveItemIcon,
  type ItemSelectionHandlers,
  useItemInteractions,
} from './use-item-interactions';

interface DriveItemRowProps extends ItemSelectionHandlers {
  item: DriveEntity;
  /** Some items are picked: every checkbox shows. */
  selecting: boolean;
  /** Narrower rows, when the details panel shares the screen. */
  compact: boolean;
}

function DriveItemRow({ item, selecting, compact, ...handlers }: DriveItemRowProps) {
  const t = useMessages();
  const { itemSummary, itemTypeLabel } = useItemLabels();
  const { shortcut, selected, entryProps, menu, drag, drop, targetProps } = useItemInteractions(
    item,
    handlers,
  );
  return (
    <EntityMenu {...menu}>
      <RowListItem ref={drop.ref} dropState={drop.state} selected={selected} {...entryProps}>
        <RowSelect
          label={t.browser.select(item.data.name)}
          checked={selected}
          onCheckedChange={() => handlers.onToggle(item)}
          selecting={selecting}
        />
        <RowTarget ref={drag.ref} {...targetProps}>
          <Identity
            className="flex-1"
            media={<DriveItemIcon item={item} size="md" shortcut={shortcut} />}
            title={item.data.name}
            description={itemSummary(item)}
          />
          {!compact && <RowMeta className="hidden lg:block">{itemTypeLabel(item)}</RowMeta>}
        </RowTarget>
        <RowAction>
          <EntityMenuButton />
        </RowAction>
      </RowListItem>
    </EntityMenu>
  );
}

export interface DriveItemListProps extends ItemSelectionHandlers {
  items: readonly DriveEntity[];
  selecting: boolean;
  compact: boolean;
}

/**
 * The items as rows (a picture, the name, the size and date, the type): the folders, then the
 * files, a line between them.
 */
export function DriveItemList({ items, ...props }: DriveItemListProps) {
  const groups = [
    items.filter((item) => item.data.kind === 'folder'),
    items.filter((item) => item.data.kind !== 'folder'),
  ].filter((group) => group.length > 0);
  return (
    <Stack gap="sm">
      {groups.map((group, index) => (
        <Fragment key={group[0]?.data.kind}>
          {index > 0 && <Separator />}
          <RowList>
            {group.map((item) => (
              <DriveItemRow key={entityKey(item)} item={item} {...props} />
            ))}
          </RowList>
        </Fragment>
      ))}
    </Stack>
  );
}
