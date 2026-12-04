import { entityKey } from '@ismou-workspace/app-react';
import {
  BreadcrumbItem,
  Breadcrumbs,
  Button,
  EmptyState,
  Panel,
  useDropTarget,
} from '@ismou-workspace/ui';
import {
  FolderOpenIcon,
  HardDriveIcon,
  ShareNetworkIcon,
  UsersThreeIcon,
} from '@phosphor-icons/react';
import { Link } from 'react-router';
import { DRIVE_WEB_PATHS } from '../app.paths';
import { DriveBrowser } from '../features/browser/drive-browser';
import { SearchResults } from '../features/browser/search-results';
import type { DriveFolderRef } from '../features/items/drive-entity';
import { useDriveItemActions } from '../features/items/use-drive-item-actions';
import { useAncestors, useFolder, useFolderItems } from '../features/items/use-drive-items';
import { useDriveLocation } from '../features/items/use-drive-location';
import { type MoveTarget, useDriveMoves } from '../features/items/use-drive-moves';
import { useUploadDestination } from '../features/uploads/use-upload-destination';
import { useDriveWorkspace } from '../features/workspace/drive-workspace';
import { useMessages } from '../translations';

/** A folder above the open one: a link back to it, taking the items dropped on it. */
function FolderCrumb({ place, target }: { place: DriveFolderRef; target: MoveTarget }) {
  const { folderTo } = useDriveLocation();
  const moves = useDriveMoves();
  const drop = useDropTarget({
    id: `drive-crumb:${entityKey(place)}`,
    label: target.name,
    accepts: (dragged) => moves.canMoveInto(target, moves.itemsOf(dragged)),
    onDrop: (dragged) => moves.moveInto(target, moves.itemsOf(dragged), { notify: true }),
  });
  return (
    <BreadcrumbItem ref={drop.ref} dropState={drop.state} asChild>
      <Link to={folderTo(place)}>{target.name}</Link>
    </BreadcrumbItem>
  );
}

/** The top of the account's drive in the space, taking the items its owner drops on it. */
function MyDriveCrumb({ space }: { space: string }) {
  const t = useMessages();
  const { myDriveTo } = useDriveLocation();
  const moves = useDriveMoves();
  const target = moves.rootTargetOf(space);
  const drop = useDropTarget({
    id: `drive-crumb:root:${space}`,
    label: t.drive.myDrive,
    accepts: (dragged) => moves.canMoveInto(target, moves.itemsOf(dragged)),
    onDrop: (dragged) => target && moves.moveInto(target, moves.itemsOf(dragged), { notify: true }),
  });
  return (
    <BreadcrumbItem ref={drop.ref} dropState={drop.state} asChild icon={<HardDriveIcon />}>
      <Link to={myDriveTo(space)}>{t.drive.myDrive}</Link>
    </BreadcrumbItem>
  );
}

/** One folder: its trail back to the top of the drive (or the share), then its items. */
export function FolderPage() {
  const t = useMessages();
  const { scope, search, sharedTo } = useDriveLocation();
  const place = scope.kind === 'folder' ? scope.folder : undefined;
  const read = useFolder(place);
  const ancestors = useAncestors(place);
  const children = useFolderItems(place, { enabled: !search });
  const destination = useUploadDestination();
  const actions = useDriveItemActions();
  const moves = useDriveMoves();
  const { openDialog } = useDriveWorkspace();
  if (search) return <SearchResults search={search} />;

  const folder = read.data?.entity;
  const missing = read.isError || (folder !== undefined && folder.data.kind !== 'folder');
  if (missing || !place) {
    return (
      <Panel className="flex-1">
        <EmptyState
          variant="plain"
          icon={<FolderOpenIcon />}
          title={t.pages.folder.goneTitle}
          description={t.pages.folder.goneDescription}
          action={
            <Button asChild variant="outline" size="sm">
              <Link to={DRIVE_WEB_PATHS.home}>{t.drive.backToMyDrive}</Link>
            </Button>
          }
        />
      </Panel>
    );
  }

  // The folders above lie within the same share: the account holds the same access there.
  const writable = folder !== undefined && actions.canAddTo(folder);

  return (
    <DriveBrowser
      // Another folder starts afresh: nothing picked, at the top.
      key={entityKey(place)}
      title={folder?.data.name ?? ' '}
      breadcrumbs={
        folder && (
          <Breadcrumbs label={t.drive.folderPath}>
            {place.via ? (
              <BreadcrumbItem asChild icon={<ShareNetworkIcon />}>
                <Link to={sharedTo}>{t.drive.shared}</Link>
              </BreadcrumbItem>
            ) : (
              <MyDriveCrumb space={place.providerId} />
            )}
            {ancestors.data?.ancestors.map((ancestor) => {
              const above = { ...place, id: ancestor.id };
              return (
                <FolderCrumb
                  key={ancestor.id}
                  place={above}
                  target={moves.placeTarget(above, ancestor.name, writable)}
                />
              );
            })}
            <BreadcrumbItem current>{folder.data.name}</BreadcrumbItem>
          </Breadcrumbs>
        )
      }
      actions={
        folder &&
        actions.canSeeShares && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => openDialog({ kind: 'share', item: folder })}
          >
            <UsersThreeIcon />
            {actions.canShare(folder) ? t.common.share : t.actions.whoHasAccess}
          </Button>
        )
      }
      items={children.items}
      error={children.query.error}
      destination={destination}
      empty={
        <EmptyState
          variant="plain"
          icon={<FolderOpenIcon />}
          title={t.pages.folder.emptyTitle}
          description={destination ? t.pages.addHint : t.pages.nothingYet}
        />
      }
    />
  );
}
