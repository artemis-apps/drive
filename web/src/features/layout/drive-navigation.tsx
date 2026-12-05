import { entityKey, useAppSession } from '@ismou-workspace/app-react';
import type { ProviderSummary } from '@ismou-workspace/contracts';
import {
  AppLogo,
  InlineIdentity,
  SidebarNav,
  SidebarNavItem,
  SidebarNavNote,
  SidebarNavSection,
  useDropTarget,
} from '@ismou-workspace/ui';
import {
  FolderSimpleIcon,
  FolderSimpleUserIcon,
  HardDriveIcon,
  ShareNetworkIcon,
  TrashIcon,
  WarningIcon,
} from '@phosphor-icons/react';
import * as React from 'react';
import { Link } from 'react-router';
import { useMessages } from '../../translations';
import { type DriveEntity, folderRefOf } from '../items/drive-entity';
import { hasOwnDrive, hasTrash } from '../items/drive-providers';
import { isTrashed, useDriveItemActions } from '../items/use-drive-item-actions';
import { useDriveSpaces, useFolderItems, useTopItems } from '../items/use-drive-items';
import { useDriveLocation } from '../items/use-drive-location';
import { useDriveMoves } from '../items/use-drive-moves';

/** Which entries of the tree are open, by key: a place of a space, or a folder within a place. */
interface TreeState {
  isExpanded: (key: string) => boolean;
  setExpanded: (key: string, expanded: boolean) => void;
}

const TreeContext = React.createContext<TreeState>({
  isExpanded: () => false,
  setExpanded: () => undefined,
});

/** The folders among listed items: what the tree shows. */
const foldersOf = (items: readonly DriveEntity[] | undefined) =>
  items?.filter((item) => item.data.kind === 'folder') ?? [];

/** The tree key of a space's place ("my-drive", "shared"). */
const placeKey = (space: string, place: string) => JSON.stringify([space, place]);

interface FolderNodeProps {
  folder: DriveEntity;
  /** The place it is listed under: a folder may show both in My Drive and in Shared with me. */
  branch: string;
  level: number;
}

/**
 * A folder of the tree: opens it, takes the items dropped on it, and lists its own folders
 * when expanded (fetched only then).
 */
function FolderNode({ folder, branch, level }: FolderNodeProps) {
  const t = useMessages();
  const { account } = useAppSession();
  const { scope, search, folderTo } = useDriveLocation();
  const tree = React.useContext(TreeContext);
  const moves = useDriveMoves();
  const key = `${branch}/${entityKey(folder)}`;
  const expanded = folder.data.hasFolders && tree.isExpanded(key);
  const children = useFolderItems(folderRefOf(folder), { enabled: expanded });
  const target = moves.folderTargetOf(folder);
  const drop = useDropTarget({
    id: `drive-tree:${key}`,
    label: folder.data.name,
    accepts: (dragged) => moves.canMoveInto(target, moves.itemsOf(dragged)),
    onDrop: (dragged) => moves.moveInto(target, moves.itemsOf(dragged), { notify: true }),
  });
  const shared = folder.ownerId !== account.id;
  const active =
    !search && scope.kind === 'folder' && entityKey(scope.folder) === entityKey(folder);

  return (
    <>
      <SidebarNavItem
        ref={drop.ref}
        dropState={drop.state}
        asChild
        level={level}
        icon={shared ? <FolderSimpleUserIcon /> : <FolderSimpleIcon />}
        active={active}
        expanded={expanded}
        onExpandedChange={
          folder.data.hasFolders ? (next) => tree.setExpanded(key, next) : undefined
        }
        expandLabel={
          expanded
            ? t.navigation.hideFolders(folder.data.name)
            : t.navigation.showFolders(folder.data.name)
        }
      >
        <Link to={folderTo(folderRefOf(folder))} title={folder.data.name}>
          <span className="truncate">{folder.data.name}</span>
        </Link>
      </SidebarNavItem>
      {expanded &&
        foldersOf(children.items).map((child) => (
          <FolderNode key={entityKey(child)} folder={child} branch={branch} level={level + 1} />
        ))}
    </>
  );
}

/** A space's "My Drive": its root folders below it; the items its owner drops on it go there. */
function MyDriveNode({ space }: { space: string }) {
  const t = useMessages();
  const { scope, search, myDriveTo } = useDriveLocation();
  const tree = React.useContext(TreeContext);
  const moves = useDriveMoves();
  const key = placeKey(space, 'my-drive');
  const expanded = tree.isExpanded(key);
  // This space's own top folders only: every drive's come in the same list.
  const top = useTopItems({ space, enabled: expanded });
  const target = moves.rootTargetOf(space);
  const drop = useDropTarget({
    id: `drive-tree:${key}`,
    label: t.drive.myDrive,
    accepts: (dragged) => moves.canMoveInto(target, moves.itemsOf(dragged)),
    onDrop: (dragged) => target && moves.moveInto(target, moves.itemsOf(dragged), { notify: true }),
  });
  return (
    <>
      <SidebarNavItem
        ref={drop.ref}
        dropState={drop.state}
        asChild
        icon={<HardDriveIcon />}
        active={!search && scope.kind === 'my-drive' && scope.providerId === space}
        expanded={expanded}
        onExpandedChange={(next) => tree.setExpanded(key, next)}
        expandLabel={
          expanded
            ? t.navigation.hideFolders(t.drive.myDrive)
            : t.navigation.showFolders(t.drive.myDrive)
        }
      >
        <Link to={myDriveTo(space)}>{t.drive.myDrive}</Link>
      </SidebarNavItem>
      {expanded &&
        foldersOf(top.own).map((folder) => (
          <FolderNode key={entityKey(folder)} folder={folder} branch={key} level={1} />
        ))}
    </>
  );
}

/** "Shared with me", at every provider: the folders shared with the account, below it. */
function SharedNode() {
  const t = useMessages();
  const { scope, search, sharedTo } = useDriveLocation();
  const tree = React.useContext(TreeContext);
  const key = 'shared';
  const expanded = tree.isExpanded(key);
  const top = useTopItems({ enabled: expanded });
  return (
    <>
      <SidebarNavItem
        asChild
        icon={<ShareNetworkIcon />}
        active={!search && scope.kind === 'shared'}
        expanded={expanded}
        onExpandedChange={(next) => tree.setExpanded(key, next)}
        expandLabel={expanded ? t.navigation.hideShared : t.navigation.showShared}
      >
        <Link to={sharedTo}>{t.drive.shared}</Link>
      </SidebarNavItem>
      {expanded &&
        foldersOf(top.shared).map((folder) => (
          <FolderNode key={entityKey(folder)} folder={folder} branch={key} level={1} />
        ))}
    </>
  );
}

/** A space's "Trash": items of that space dropped on it move to the trash. */
function TrashNode({ space }: { space: string }) {
  const t = useMessages();
  const { scope, search, trashTo } = useDriveLocation();
  const moves = useDriveMoves();
  const actions = useDriveItemActions();
  const trashable = (items: readonly DriveEntity[]) =>
    items.length > 0 &&
    items.every((item) => item.providerId === space && !isTrashed(item) && actions.canTrash(item));
  const drop = useDropTarget({
    id: `drive-tree:${placeKey(space, 'trash')}`,
    label: t.drive.trash,
    accepts: (dragged) => trashable(moves.itemsOf(dragged)),
    onDrop: (dragged) => actions.moveToTrash(moves.itemsOf(dragged)),
  });
  return (
    <SidebarNavItem
      ref={drop.ref}
      dropState={drop.state}
      asChild
      icon={<TrashIcon />}
      active={!search && scope.kind === 'trash' && scope.providerId === space}
    >
      <Link to={trashTo(space)}>{t.drive.trash}</Link>
    </SidebarNavItem>
  );
}

/**
 * A provider's space: the account's own drive there and that drive's trash. Headed by the
 * provider when there are several.
 */
function SpaceSection({ provider, headed }: { provider: ProviderSummary; headed: boolean }) {
  const t = useMessages();
  return (
    <SidebarNavSection
      label={
        headed && (
          <InlineIdentity
            media={<AppLogo src={provider.iconUrl} name={provider.name} size="inline" />}
          >
            {provider.name}
          </InlineIdentity>
        )
      }
    >
      <MyDriveNode space={provider.id} />
      {hasTrash(provider) && <TrashNode space={provider.id} />}
      {!provider.available && (
        <SidebarNavNote icon={<WarningIcon />}>{t.navigation.unavailable}</SidebarNavNote>
      )}
    </SidebarNavSection>
  );
}

/**
 * The sidebar: what others shared with the account (every provider), then one space per provider
 * holding the account's drive, each unfolding into its folders (items can be dropped on any of
 * them). The first drive starts unfolded.
 */
export function DriveNavigation() {
  const t = useMessages();
  const { providers } = useDriveSpaces();
  const [expanded, setExpandedKeys] = React.useState<ReadonlySet<string>>(() => new Set());
  // Its folders are where people go most: the first drive starts unfolded, once known.
  const drives = React.useMemo(() => providers?.filter(hasOwnDrive) ?? [], [providers]);
  const firstDrive = drives[0]?.id;
  React.useEffect(() => {
    if (firstDrive) {
      setExpandedKeys((current) => new Set([...current, placeKey(firstDrive, 'my-drive')]));
    }
  }, [firstDrive]);
  const tree = React.useMemo<TreeState>(
    () => ({
      isExpanded: (key) => expanded.has(key),
      setExpanded: (key, next) =>
        setExpandedKeys((current) => {
          const keys = new Set(current);
          if (next) keys.add(key);
          else keys.delete(key);
          return keys;
        }),
    }),
    [expanded],
  );

  return (
    <TreeContext.Provider value={tree}>
      <SidebarNav label={t.navigation.label}>
        {providers && (
          <SidebarNavSection>
            <SharedNode />
          </SidebarNavSection>
        )}
        {drives.map((provider) => (
          <SpaceSection key={provider.id} provider={provider} headed={drives.length > 1} />
        ))}
      </SidebarNav>
    </TreeContext.Provider>
  );
}
