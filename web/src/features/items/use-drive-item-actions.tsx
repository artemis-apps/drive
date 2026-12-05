import { useHasPermission } from '@ismou-workspace/app-react';
import {
  DRIVE_ITEM_OPERATIONS,
  isTrashed as isTrashedData,
} from '@ismou-workspace/drive-contracts';
import { type EntityMenuAction, toast } from '@ismou-workspace/ui';
import { navigateToUrl } from '@ismou-workspace/web-kit';
import {
  ArrowCounterClockwiseIcon,
  ArrowSquareOutIcon,
  ClipboardTextIcon,
  CopyIcon,
  DownloadSimpleIcon,
  EyeIcon,
  FolderOpenIcon,
  FolderSimpleIcon,
  PencilSimpleIcon,
  ScissorsIcon,
  TrashIcon,
  UsersThreeIcon,
} from '@phosphor-icons/react';
import { contentUrl } from '../../api/drive-items.api';
import { useMessages } from '../../translations';
import { useDriveWorkspace } from '../workspace/drive-workspace';
import { type DriveDestination, type DriveEntity, folderRefOf } from './drive-entity';
import { isPreviewable, opensInTab, subjectOf } from './drive-item-labels';
import { useDriveAbility } from './drive-providers';
import { useDriveClipboard } from './use-drive-clipboard';
import { useDriveHandlers } from './use-drive-handlers';
import { useDriveLocation } from './use-drive-location';
import { useDriveMoves } from './use-drive-moves';

/** Asks the browser to save the file: a same-origin link with `download` never navigates. */
function startDownload(item: DriveEntity) {
  const link = document.createElement('a');
  link.href = contentUrl(item);
  link.download = item.data.name;
  link.click();
}

/** Opens the file in a tab of its own (a PDF): the browser shows it, or saves it. */
function openInTab(item: DriveEntity) {
  window.open(contentUrl(item), '_blank', 'noopener');
}

/** The drive's own way to show a file: a menu action, a button of the details panel. */
export interface DriveView extends EntityMenuAction {
  label: string;
  onSelect: () => void;
}

/** Whether the item is an entry of the trash (it was moved there by itself). */
export const isTrashed = (item: DriveEntity) => isTrashedData(item.data);

/** A folder as a place to add to. */
export function destinationOf(folder: DriveEntity): DriveDestination {
  return { providerId: folder.providerId, folder: folderRefOf(folder), name: folder.data.name };
}

/**
 * What the account may do with items, wherever they show (a row's menu, the selection bar, the
 * details panel): opening, downloading, sharing, renaming, moving and moving to the trash; and,
 * for items of the trash, restoring them or deleting them for good. Each is offered where the
 * item's provider implements it and the account's access allows it.
 */
export function useDriveItemActions() {
  const t = useMessages();
  const ability = useDriveAbility();
  const canWrite = useHasPermission('drive.item:write');
  const canSeeShares = useHasPermission('directory:read');
  const { openFolder } = useDriveLocation();
  const { openDialog, preview, forget, mutations } = useDriveWorkspace();
  const moves = useDriveMoves();
  const clipboard = useDriveClipboard();
  const handlers = useDriveHandlers();

  /**
   * A folder opens; a file opens in the first app handling its kind, or else a picture or a video
   * shows over the page, a PDF in a tab of its own, and anything else downloads.
   */
  function open(item: DriveEntity) {
    const [opener] = handlers.openersOf(item);
    if (item.data.kind === 'folder' && !isTrashed(item)) openFolder(folderRefOf(item));
    else if (opener) navigateToUrl(opener.url);
    else if (isPreviewable(item)) preview(item);
    else if (opensInTab(item)) openInTab(item);
    else if (item.data.kind === 'file') startDownload(item);
  }

  function download(items: readonly DriveEntity[]) {
    for (const item of items) if (item.data.kind === 'file') startDownload(item);
  }

  const canRename = (item: DriveEntity) => !isTrashed(item) && ability.can(item, 'update');
  const canTrash = (item: DriveEntity) =>
    !isTrashed(item) && ability.can(item, DRIVE_ITEM_OPERATIONS.trash);
  const canRestore = (item: DriveEntity) =>
    isTrashed(item) && ability.can(item, DRIVE_ITEM_OPERATIONS.restore);
  const canDelete = (item: DriveEntity) => isTrashed(item) && ability.can(item, 'delete');
  const canShare = (item: DriveEntity) => ability.canShare(item);
  /** Whether items can be added to the folder (uploads, new folders, pasted items). */
  const canAddTo = (folder: DriveEntity) =>
    folder.data.kind === 'folder' && !isTrashed(folder) && ability.can(folder, 'create');

  /** Cut (to move) and copy, for live items; what the account may only read, it may copy. */
  function clipboardActions(items: readonly DriveEntity[]): EntityMenuAction[] {
    if (!canWrite) return [];
    const actions: EntityMenuAction[] = [];
    if (items.every(moves.canMove)) {
      actions.push({
        id: 'cut',
        label: t.actions.cut,
        icon: <ScissorsIcon />,
        onSelect: () => clipboard.cut(items),
      });
    }
    actions.push({
      id: 'copy',
      label: t.common.copy,
      icon: <CopyIcon />,
      onSelect: () => clipboard.copy(items),
    });
    return actions;
  }

  /** On a folder the account may add to: what was cut or copied goes into it. */
  function pasteIntoAction(folder: DriveEntity): EntityMenuAction[] {
    if (!canAddTo(folder)) return [];
    const destination = destinationOf(folder);
    if (!clipboard.canPasteInto(destination)) return [];
    return [
      {
        id: 'paste',
        label: t.actions.pasteInto,
        icon: <ClipboardTextIcon />,
        onSelect: () => clipboard.paste(destination),
      },
    ];
  }

  /** Restores the items in a toast's "Undo", or from the trash itself. */
  function restore(items: readonly DriveEntity[], { notify = false } = {}) {
    mutations.restore.mutate(items, {
      onSuccess: () => notify && toast.success(t.actions.restored(subjectOf(items))),
      onError: (error) =>
        toast.error(t.actions.restoreFailed(subjectOf(items)), { description: error.message }),
    });
  }

  /** Nothing is lost: a toast says where it went, and can undo it. */
  function moveToTrash(items: readonly DriveEntity[]) {
    mutations.trash.mutate(items, {
      onSuccess: () => {
        forget(items);
        toast.success(t.actions.trashed(subjectOf(items)), {
          action: { label: t.common.undo, onClick: () => restore(items) },
        });
      },
      onError: (error) =>
        toast.error(t.actions.trashFailed(subjectOf(items)), { description: error.message }),
    });
  }

  /** How the drive itself shows a file: a picture or a video over the page, a PDF in a tab. */
  function viewAction(item: DriveEntity): DriveView | undefined {
    if (isPreviewable(item)) {
      return {
        id: 'open',
        label: t.actions.preview,
        icon: <EyeIcon />,
        onSelect: () => preview(item),
      };
    }
    if (opensInTab(item)) {
      return {
        id: 'open',
        label: t.actions.openInTab,
        icon: <ArrowSquareOutIcon />,
        onSelect: () => openInTab(item),
      };
    }
    return undefined;
  }

  function actionsFor(item: DriveEntity): EntityMenuAction[] {
    const view = viewAction(item);
    if (isTrashed(item)) {
      const actions: EntityMenuAction[] = [];
      if (view) actions.push(view);
      if (canRestore(item)) {
        actions.push({
          id: 'restore',
          label: t.actions.restore,
          icon: <ArrowCounterClockwiseIcon />,
          onSelect: () => restore([item], { notify: true }),
        });
      }
      if (canDelete(item)) {
        actions.push({
          id: 'delete',
          label: t.actions.deleteForever,
          icon: <TrashIcon />,
          destructive: true,
          onSelect: () => openDialog({ kind: 'delete', items: [item] }),
        });
      }
      return actions;
    }

    const folder = item.data.kind === 'folder';
    const actions: EntityMenuAction[] = [];
    const openers = handlers.openActions(item);
    if (folder) {
      actions.push({
        id: 'open',
        label: t.common.open,
        icon: <FolderOpenIcon />,
        onSelect: () => open(item),
      });
      const create = canAddTo(item) ? handlers.newAction(destinationOf(item)) : undefined;
      if (create) actions.push(create);
    } else if (view) {
      actions.push(view);
    } else if (openers.length === 0) {
      // Downloads it: no app opens it, and the browser can't show it.
      actions.push({
        id: 'open',
        label: t.common.open,
        icon: <ArrowSquareOutIcon />,
        onSelect: () => open(item),
      });
    }
    actions.push(...openers);
    if (!folder) {
      actions.push({
        id: 'download',
        label: t.common.download,
        icon: <DownloadSimpleIcon />,
        onSelect: () => startDownload(item),
      });
    }
    actions.push(...clipboardActions([item]), ...pasteIntoAction(item));
    if (canSeeShares) {
      actions.push({
        id: 'share',
        label: canShare(item) ? t.common.share : t.actions.whoHasAccess,
        icon: <UsersThreeIcon />,
        onSelect: () => openDialog({ kind: 'share', item }),
      });
    }
    if (canRename(item)) {
      actions.push({
        id: 'rename',
        label: t.common.rename,
        icon: <PencilSimpleIcon />,
        onSelect: () => openDialog({ kind: 'rename', item }),
      });
    }
    if (moves.canMove(item)) {
      actions.push({
        id: 'move',
        label: t.actions.moveTo,
        icon: <FolderSimpleIcon />,
        onSelect: () => openDialog({ kind: 'move', items: [item] }),
      });
    }
    if (canTrash(item)) {
      actions.push({
        id: 'trash',
        label: t.actions.moveToTrash,
        icon: <TrashIcon />,
        destructive: true,
        onSelect: () => moveToTrash([item]),
      });
    }
    return actions;
  }

  /**
   * The menu of several items at once: what applies to all of them. Opening, renaming and
   * sharing are for one item, so only `actionsFor` offers them.
   */
  function actionsForMany(items: readonly DriveEntity[]): EntityMenuAction[] {
    const count = items.length;
    const actions: EntityMenuAction[] = [];
    if (items.every(isTrashed)) {
      if (items.every(canRestore)) {
        actions.push({
          id: 'restore',
          label: t.actions.restoreMany(count),
          icon: <ArrowCounterClockwiseIcon />,
          onSelect: () => restore(items, { notify: true }),
        });
      }
      if (items.every(canDelete)) {
        actions.push({
          id: 'delete',
          label: t.actions.deleteManyForever(count),
          icon: <TrashIcon />,
          destructive: true,
          onSelect: () => openDialog({ kind: 'delete', items }),
        });
      }
      return actions;
    }
    if (items.some(isTrashed)) return actions;
    const files = items.filter((item) => item.data.kind === 'file');
    if (files.length > 0) {
      actions.push({
        id: 'download',
        label: t.actions.downloadFiles(files.length),
        icon: <DownloadSimpleIcon />,
        onSelect: () => download(files),
      });
    }
    actions.push(...clipboardActions(items));
    if (items.every(moves.canMove)) {
      actions.push({
        id: 'move',
        label: t.actions.moveManyTo(count),
        icon: <FolderSimpleIcon />,
        onSelect: () => openDialog({ kind: 'move', items }),
      });
    }
    if (items.every(canTrash)) {
      actions.push({
        id: 'trash',
        label: t.actions.moveManyToTrash(count),
        icon: <TrashIcon />,
        destructive: true,
        onSelect: () => moveToTrash(items),
      });
    }
    return actions;
  }

  /** The menu of what is picked: one item's own, or what applies to all of several. */
  function actionsForItems(items: readonly DriveEntity[]): EntityMenuAction[] {
    const [only] = items;
    if (only && items.length === 1) return actionsFor(only);
    return actionsForMany(items);
  }

  return {
    open,
    /** The viewer over the page, for a picture or a video. */
    preview,
    /** The drive's own way to show a file, whatever app opens it otherwise. */
    viewAction,
    download,
    actionsFor,
    actionsForItems,
    moveToTrash,
    restore,
    canRename,
    canTrash,
    canRestore,
    canDelete,
    canShare,
    canAddTo,
    canMove: moves.canMove,
    canSeeShares,
  };
}
