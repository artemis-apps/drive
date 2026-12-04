import { entityKey, useAppSession } from '@ismou-workspace/app-react';
import { MAX_COPIED_ITEMS } from '@ismou-workspace/drive-contracts';
import { toast } from '@ismou-workspace/ui';
import { useMessages } from '../../translations';
import { useDriveWorkspace } from '../workspace/drive-workspace';
import { CopyTooLargeError } from './drive-copy';
import type { DriveDestination, DriveEntity } from './drive-entity';
import { subjectOf } from './drive-item-labels';
import { type MoveTarget, useDriveMoves } from './use-drive-moves';

/**
 * Cut, copy and paste, as in a file manager: cut items move where they are pasted (once, within
 * their owner's drive), copied ones are copied there (as often as pasted, anywhere the account
 * may add to). The clipboard holds across folders.
 */
export function useDriveClipboard() {
  const t = useMessages();
  const { account } = useAppSession();
  const { clipboard, setClipboard, mutations } = useDriveWorkspace();
  const moves = useDriveMoves();

  /** The destination as a target of moves: it takes items, or it wouldn't be one. */
  const moveTargetOf = ({ providerId, folder, name }: DriveDestination): MoveTarget => ({
    providerId,
    ownerId: folder?.ownerId ?? account.id,
    id: folder?.id ?? null,
    name,
    via: folder?.via ?? null,
    writable: true,
  });

  function cut(items: readonly DriveEntity[]) {
    setClipboard({ mode: 'cut', items });
  }

  function copy(items: readonly DriveEntity[]) {
    setClipboard({ mode: 'copy', items });
    toast.success(t.actions.copied(subjectOf(items)), { description: t.actions.copiedHint });
  }

  function isCut(item: DriveEntity): boolean {
    const key = entityKey(item);
    return clipboard?.mode === 'cut' && clipboard.items.some((cut) => entityKey(cut) === key);
  }

  /** Whether the clipboard can land there: never in one of its own folders, nor (cut) where it is. */
  function canPasteInto(destination: DriveDestination): boolean {
    if (!clipboard) return false;
    const folderId = destination.folder?.id ?? null;
    const { folder } = destination;
    if (folder && clipboard.items.some((item) => entityKey(item) === entityKey(folder)))
      return false;
    if (clipboard.mode === 'copy') return true;
    const moved = clipboard.items.filter((item) => (item.parent?.id ?? null) !== folderId);
    return moves.canMoveInto(moveTargetOf(destination), moved);
  }

  /** Why a copy failed, in the language spoken when the drive itself refused it. */
  const copyFailure = (error: Error) =>
    error instanceof CopyTooLargeError ? t.actions.copyTooLarge(MAX_COPIED_ITEMS) : error.message;

  function paste(destination: DriveDestination) {
    if (!clipboard || !canPasteInto(destination)) return;
    const { mode, items } = clipboard;
    const subject = subjectOf(items);
    const folderId = destination.folder?.id ?? null;
    if (mode === 'cut') {
      const moved = items.filter((item) => (item.parent?.id ?? null) !== folderId);
      mutations.move.mutate(
        { items: moved, folderId },
        {
          onSuccess: () => {
            setClipboard(undefined);
            toast.success(t.actions.moved(subject, destination.name));
          },
          onError: (error) =>
            toast.error(t.actions.moveFailed(subject), { description: error.message }),
        },
      );
      return;
    }
    mutations.copy.mutate(
      { items, destination },
      {
        onSuccess: () => toast.success(t.actions.copiedTo(subject, destination.name)),
        onError: (error) =>
          toast.error(t.actions.copyFailed(subject), { description: copyFailure(error) }),
      },
    );
  }

  return { clipboard, cut, copy, isCut, canPasteInto, paste };
}
