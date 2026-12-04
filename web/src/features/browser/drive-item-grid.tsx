import { entityKey } from '@ismou-workspace/app-react';
import {
  EntityMenu,
  EntityMenuButton,
  FileTypeIcon,
  Identity,
  SectionLabel,
  Stack,
  Tile,
  TileAction,
  TileGrid,
  TileMedia,
  TileTarget,
} from '@ismou-workspace/ui';
import { UserIcon } from '@phosphor-icons/react';
import { thumbnailUrl } from '../../api/drive-items.api';
import { useMessages } from '../../translations';
import type { DriveEntity } from '../items/drive-entity';
import { thumbnailFitOf } from '../items/drive-item-labels';
import { useKindIcon } from '../items/use-drive-kinds';
import { type ItemSelectionHandlers, useItemInteractions } from './use-item-interactions';

interface DriveItemTileProps extends ItemSelectionHandlers {
  item: DriveEntity;
}

function DriveItemTile({ item, ...handlers }: DriveItemTileProps) {
  const kindIcon = useKindIcon();
  const { shortcut, selected, entryProps, menu, drag, drop, targetProps } = useItemInteractions(
    item,
    handlers,
  );
  // A folder has no picture: a compact tile, its line alone, its shortcut mark on its icon; a
  // file's mark sits half over its picture's corner.
  const folder = item.data.kind === 'folder';
  const icon = (size: 'sm' | 'xl') => (
    <FileTypeIcon
      kind={item.data.kind}
      contentType={item.data.contentType}
      name={item.data.name}
      iconUrl={kindIcon(item.data)}
      badge={shortcut && folder ? <UserIcon weight="bold" /> : undefined}
      size={size}
    />
  );
  return (
    <EntityMenu {...menu}>
      <Tile ref={drop.ref} dropState={drop.state} selected={selected} {...entryProps}>
        <TileTarget ref={drag.ref} {...targetProps}>
          {!folder && (
            <TileMedia
              src={item.data.hasThumbnail ? thumbnailUrl(item) : undefined}
              fit={thumbnailFitOf(item)}
              badge={shortcut ? <UserIcon weight="bold" /> : undefined}
            >
              {icon('xl')}
            </TileMedia>
          )}
          <Identity size="sm" icon={icon('sm')} title={item.data.name} />
        </TileTarget>
        <TileAction>
          <EntityMenuButton size="icon-xs" />
        </TileAction>
      </Tile>
    </EntityMenu>
  );
}

export interface DriveItemGridProps extends ItemSelectionHandlers {
  items: readonly DriveEntity[];
}

/**
 * The items as cards, in two grids each under its label: the folders (compact cards), then the
 * files (their thumbnails leading).
 */
export function DriveItemGrid({ items, ...props }: DriveItemGridProps) {
  const t = useMessages();
  const groups = [
    { label: t.browser.folders, items: items.filter((item) => item.data.kind === 'folder') },
    { label: t.browser.files, items: items.filter((item) => item.data.kind !== 'folder') },
  ].filter((group) => group.items.length > 0);
  return (
    <Stack gap="lg">
      {groups.map((group) => (
        <Stack key={group.label} gap="sm">
          <SectionLabel>{group.label}</SectionLabel>
          <TileGrid aria-label={group.label}>
            {group.items.map((item) => (
              <DriveItemTile key={entityKey(item)} item={item} {...props} />
            ))}
          </TileGrid>
        </Stack>
      ))}
    </Stack>
  );
}
