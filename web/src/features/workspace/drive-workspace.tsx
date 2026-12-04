import { entityKey } from '@ismou-workspace/app-react';
import * as React from 'react';
import { DeleteItemsDialog } from '../items/delete-items-dialog';
import type { DriveDestination, DriveEntity } from '../items/drive-entity';
import { DriveItemShareDialog } from '../items/drive-item-share-dialog';
import { FolderNameDialog } from '../items/folder-name-dialog';
import { MoveItemsDialog } from '../items/move-items-dialog';
import {
  useCopyItems,
  useMoveItems,
  useRestoreItems,
  useTrashItemsMutation,
} from '../items/use-drive-items';
import type { NewFileKind } from '../items/use-drive-kinds';
import { useDriveLocation } from '../items/use-drive-location';
import { DriveItemViewer } from '../preview/drive-item-viewer';

/** A dialog acting on items, opened from a menu, the selection bar or the details panel. */
export type DriveDialog =
  | { kind: 'new-folder'; destination: DriveDestination }
  /** A file of a kind, from an app's blank template. */
  | { kind: 'new-file'; destination: DriveDestination; newKind: NewFileKind }
  | { kind: 'rename'; item: DriveEntity }
  | { kind: 'move'; items: readonly DriveEntity[] }
  | { kind: 'delete'; items: readonly DriveEntity[]; emptyTrash?: boolean }
  | { kind: 'share'; item: DriveEntity };

/** Items cut or copied, waiting to be pasted somewhere: moved (`cut`) or copied there. */
export interface DriveClipboard {
  mode: 'cut' | 'copy';
  items: readonly DriveEntity[];
}

interface DriveWorkspaceValue {
  /** The items on screen, in their order: the selection and the viewer pick among them. */
  listing: readonly DriveEntity[];
  setListing: (items: readonly DriveEntity[]) => void;
  selectedKeys: ReadonlySet<string>;
  setSelection: (keys: Iterable<string>) => void;
  /** The listed items that are selected, in the listing's order. */
  selectedItems: readonly DriveEntity[];
  openDialog: (dialog: DriveDialog) => void;
  /** Shows a previewable file over the page; its neighbours in the listing are a key away. */
  preview: (item: DriveEntity) => void;
  /** Items gone for the account: out of the selection and of the details panel. */
  forget: (items: readonly DriveEntity[]) => void;
  /** What was cut or copied last, across folders, until it is pasted (cut) or replaced. */
  clipboard: DriveClipboard | undefined;
  setClipboard: (clipboard: DriveClipboard | undefined) => void;
  /**
   * The changes rows, menus and drop targets start: held once here rather than by each of them.
   */
  mutations: {
    move: ReturnType<typeof useMoveItems>;
    copy: ReturnType<typeof useCopyItems>;
    trash: ReturnType<typeof useTrashItemsMutation>;
    restore: ReturnType<typeof useRestoreItems>;
  };
}

const DriveWorkspaceContext = React.createContext<DriveWorkspaceValue | undefined>(undefined);

export function useDriveWorkspace(): DriveWorkspaceValue {
  const workspace = React.useContext(DriveWorkspaceContext);
  if (!workspace) throw new Error('useDriveWorkspace must be used inside DriveWorkspace.');
  return workspace;
}

/**
 * What every part of the screen shares about the items: the listing, the selection, the open
 * dialog and the previewed file. The dialogs and the viewer are rendered once, here.
 */
export function DriveWorkspace({ children }: { children: React.ReactNode }) {
  const { openItemKey, closeDetails } = useDriveLocation();
  const [listing, setListingState] = React.useState<readonly DriveEntity[]>([]);
  const [selectedKeys, setSelectedKeys] = React.useState<ReadonlySet<string>>(new Set());
  const [dialog, setDialog] = React.useState<DriveDialog>();
  const [clipboard, setClipboard] = React.useState<DriveClipboard>();
  const [previewed, setPreviewed] = React.useState<DriveEntity>();
  const move = useMoveItems();
  const copy = useCopyItems();
  const trash = useTrashItemsMutation();
  const restore = useRestoreItems();

  const setListing = React.useCallback((items: readonly DriveEntity[]) => {
    setListingState(items);
    // What is no longer listed (moved, deleted, another folder) is no longer selected.
    setSelectedKeys((current) => {
      const kept = new Set(items.map(entityKey).filter((key) => current.has(key)));
      return kept.size === current.size ? current : kept;
    });
  }, []);
  const setSelection = React.useCallback(
    (keys: Iterable<string>) => setSelectedKeys(new Set(keys)),
    [],
  );

  const forget = React.useCallback(
    (items: readonly DriveEntity[]) => {
      const keys = new Set(items.map(entityKey));
      setSelectedKeys((current) => new Set([...current].filter((key) => !keys.has(key))));
      setClipboard((current) => {
        if (!current) return current;
        const kept = current.items.filter((item) => !keys.has(entityKey(item)));
        return kept.length > 0 ? { mode: current.mode, items: kept } : undefined;
      });
      if (openItemKey && keys.has(openItemKey)) closeDetails();
    },
    [openItemKey, closeDetails],
  );

  const value = React.useMemo<DriveWorkspaceValue>(
    () => ({
      listing,
      setListing,
      selectedKeys,
      setSelection,
      selectedItems: listing.filter((item) => selectedKeys.has(entityKey(item))),
      openDialog: setDialog,
      preview: setPreviewed,
      forget,
      clipboard,
      setClipboard,
      mutations: { move, copy, trash, restore },
    }),
    [
      listing,
      setListing,
      selectedKeys,
      setSelection,
      forget,
      clipboard,
      move,
      copy,
      trash,
      restore,
    ],
  );

  const closeDialog = (open: boolean) => !open && setDialog(undefined);

  return (
    <DriveWorkspaceContext.Provider value={value}>
      {children}
      <FolderNameDialog
        open={
          dialog?.kind === 'new-folder' || dialog?.kind === 'new-file' || dialog?.kind === 'rename'
        }
        onOpenChange={closeDialog}
        destination={
          dialog?.kind === 'new-folder' || dialog?.kind === 'new-file'
            ? dialog.destination
            : undefined
        }
        newKind={dialog?.kind === 'new-file' ? dialog.newKind : undefined}
        item={dialog?.kind === 'rename' ? dialog.item : undefined}
      />
      {dialog?.kind === 'move' && (
        <MoveItemsDialog items={dialog.items} open onOpenChange={closeDialog} />
      )}
      {dialog?.kind === 'delete' && (
        <DeleteItemsDialog
          items={dialog.items}
          emptyTrash={dialog.emptyTrash ?? false}
          open
          onOpenChange={closeDialog}
          onDeleted={() => forget(dialog.items)}
        />
      )}
      {dialog?.kind === 'share' && (
        <DriveItemShareDialog
          item={dialog.item}
          open
          onOpenChange={closeDialog}
          onLeft={() => forget([dialog.item])}
        />
      )}
      <DriveItemViewer
        item={previewed}
        listing={listing}
        onItemChange={setPreviewed}
        onClose={() => setPreviewed(undefined)}
      />
    </DriveWorkspaceContext.Provider>
  );
}
