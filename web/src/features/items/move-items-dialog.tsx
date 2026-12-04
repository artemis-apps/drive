import { entityKey, useAppSession } from '@ismou-workspace/app-react';
import {
  BreadcrumbItem,
  Breadcrumbs,
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  EmptyState,
  ErrorAlert,
  FileTypeIcon,
  Identity,
  RowList,
  RowListItem,
  RowListSkeleton,
  RowTarget,
  Stack,
} from '@ismou-workspace/ui';
import { FolderSimpleIcon, HardDriveIcon, ShareNetworkIcon } from '@phosphor-icons/react';
import { useState } from 'react';
import { useMessages } from '../../translations';
import { type DriveEntity, type DriveFolderRef, folderRefOf } from './drive-entity';
import { subjectOf } from './drive-item-labels';
import { useAncestors, useFolder, useFolderItems, useTopItems } from './use-drive-items';
import { useDriveMoves } from './use-drive-moves';

export interface MoveItemsDialogProps {
  items: readonly DriveEntity[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** The folder holding the item, when the account reaches it (not above a shared item). */
function parentRefOf(item: DriveEntity): DriveFolderRef | undefined {
  if (!item.parent || item.access.via?.id === item.id) return undefined;
  return { ...folderRefOf(item), id: item.parent.id };
}

/**
 * Moves items into a folder picked by browsing the folders, from where they are now. Items
 * stay in their owner's drive at their provider: the account's own items browse from its
 * drive there, the others from the folders shared with it there.
 */
export function MoveItemsDialog({ items, open, onOpenChange }: MoveItemsDialogProps) {
  const t = useMessages();
  const { account } = useAppSession();
  const moves = useDriveMoves();
  const [first] = items;
  const ownerId = first?.ownerId ?? account.id;
  const providerId = first?.providerId;
  const ownsAll = items.every((item) => item.ownerId === account.id && item.access.via === null);
  // `undefined`: the top (My Drive, or Shared with me); unchosen, where the first item sits.
  const [chosen, setChosen] = useState<{ place: DriveFolderRef | undefined }>();
  const place = chosen ? chosen.place : first && parentRefOf(first);

  const top = useTopItems({ space: providerId, enabled: place === undefined });
  const folderItems = useFolderItems(place);
  const folder = useFolder(place);
  const ancestors = useAncestors(place);
  const listing = place ? folderItems.items : ownsAll ? top.own : top.shared;
  const listingQuery = place ? folderItems.query : top.query;
  const movedIds = new Set(items.map((item) => item.id));

  const current = place && folder.data?.entity;
  const target = place
    ? current && moves.folderTargetOf(current)
    : ownsAll
      ? providerId === undefined
        ? undefined
        : moves.rootTargetOf(providerId)
      : undefined;
  const canMoveHere = moves.canMoveInto(target, items);
  // Only the folders of the items' owner, at their provider, can take them.
  const subfolders =
    listing?.filter(
      (item) =>
        item.data.kind === 'folder' &&
        item.ownerId === ownerId &&
        item.providerId === providerId &&
        !movedIds.has(item.id),
    ) ?? [];
  const rootLabel = ownsAll ? t.drive.myDrive : t.drive.shared;

  function handleMove() {
    if (!target) return;
    moves.move.mutate({ items, folderId: target.id }, { onSuccess: () => onOpenChange(false) });
  }

  function renderFolders() {
    if (listingQuery.isError) {
      return <ErrorAlert title={t.move.loadFailed} error={listingQuery.error} />;
    }
    if (!listing) {
      return <RowListSkeleton label={t.move.loading} rows={3} media="square" />;
    }
    if (subfolders.length === 0) {
      return <EmptyState icon={<FolderSimpleIcon />} title={t.move.empty} />;
    }
    return (
      <RowList>
        {subfolders.map((subfolder) => (
          <RowListItem key={entityKey(subfolder)}>
            <RowTarget onClick={() => setChosen({ place: folderRefOf(subfolder) })}>
              <Identity
                size="sm"
                media={<FileTypeIcon kind="folder" size="sm" />}
                title={subfolder.data.name}
              />
            </RowTarget>
          </RowListItem>
        ))}
      </RowList>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <Stack gap="lg">
          <DialogHeader>
            <DialogTitle>{t.move.title(subjectOf(items))}</DialogTitle>
            <DialogDescription>{t.move.description}</DialogDescription>
          </DialogHeader>
          <Stack gap="sm">
            <Breadcrumbs label={t.drive.folderPath}>
              <BreadcrumbItem
                asChild
                current={place === undefined}
                icon={ownsAll ? <HardDriveIcon /> : <ShareNetworkIcon />}
              >
                {place === undefined ? (
                  rootLabel
                ) : (
                  <button type="button" onClick={() => setChosen({ place: undefined })}>
                    {rootLabel}
                  </button>
                )}
              </BreadcrumbItem>
              {place &&
                ancestors.data?.ancestors.map((ancestor) => (
                  <BreadcrumbItem key={ancestor.id} asChild>
                    <button
                      type="button"
                      onClick={() => setChosen({ place: { ...place, id: ancestor.id } })}
                    >
                      {ancestor.name}
                    </button>
                  </BreadcrumbItem>
                ))}
              {current && <BreadcrumbItem current>{current.data.name}</BreadcrumbItem>}
            </Breadcrumbs>
            {renderFolders()}
          </Stack>
          <ErrorAlert title={t.move.failed} error={moves.move.error} />
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">{t.common.cancel}</Button>
            </DialogClose>
            <Button disabled={!canMoveHere} loading={moves.move.isPending} onClick={handleMove}>
              {t.move.confirm}
            </Button>
          </DialogFooter>
        </Stack>
      </DialogContent>
    </Dialog>
  );
}
