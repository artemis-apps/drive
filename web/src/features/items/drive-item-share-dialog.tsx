import { EntityShareDialog } from '@ismou-workspace/app-react';
import { useMessages } from '../../translations';
import type { DriveEntity } from './drive-entity';
import { useRefreshDrive } from './use-drive-items';

export interface DriveItemShareDialogProps {
  item: DriveEntity;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Once the signed-in account left the item. */
  onLeft?: () => void;
}

/** Who a file or a folder is shared with, kept by the core: a folder shares everything inside. */
export function DriveItemShareDialog({
  item,
  open,
  onOpenChange,
  onLeft,
}: DriveItemShareDialogProps) {
  const t = useMessages().share;
  const refresh = useRefreshDrive();

  return (
    <EntityShareDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t.title(item.data.name)}
      description={item.data.kind === 'folder' ? t.folderDescription : t.fileDescription}
      note={item.parent && t.inheritedNote}
      entity={item}
      onChanged={refresh}
      onLeft={onLeft}
    />
  );
}
