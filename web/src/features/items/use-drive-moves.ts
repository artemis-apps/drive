import { entityKey, useAppSession } from '@ismou-workspace/app-react';
import type { EntityPointer } from '@ismou-workspace/contracts';
import { isTrashed } from '@ismou-workspace/drive-contracts';
import { type DragItem, toast } from '@ismou-workspace/ui';
import { useMessages } from '../../translations';
import { useDriveWorkspace } from '../workspace/drive-workspace';
import { type DriveEntity, type DriveFolderRef, sameVia } from './drive-entity';
import { subjectOf } from './drive-item-labels';
import { hasOwnDrive, useDriveAbility, useDriveProviders } from './drive-providers';

/** The type of drive items being dragged (`useDragSource`). */
export const DRIVE_ITEM_DRAG_TYPE = 'drive-item';

/** Where items can go: a folder, or the top of the account's own drive. */
export interface MoveTarget {
  providerId: string;
  ownerId: string;
  /** `null`: the top of the owner's drive (the account's own). */
  id: string | null;
  name: string;
  via: EntityPointer | null;
  /** The account may add items there. */
  writable: boolean;
}

/**
 * Moving items, whatever starts it (a drop on a folder, a breadcrumb or the sidebar, the move
 * dialog). Items move between the folders of their owner, reached the same way, that the account
 * may add to; only owners move items to the top of their drive. Items never change owner by
 * moving, which the provider enforces too. A drop says so in a toast, which can undo it.
 */
export function useDriveMoves() {
  const t = useMessages();
  const { account } = useAppSession();
  const ability = useDriveAbility();
  const { providers } = useDriveProviders();
  const { listing, selectedKeys, selectedItems, mutations } = useDriveWorkspace();
  const { move } = mutations;

  /** The top of the account's own drive in a space, once its provider is known to hold one. */
  function rootTargetOf(space: string): MoveTarget | undefined {
    const provider = providers.get(space);
    return provider && hasOwnDrive(provider)
      ? {
          providerId: provider.id,
          ownerId: account.id,
          id: null,
          name: t.drive.myDrive,
          via: null,
          writable: provider.operations.includes('update'),
        }
      : undefined;
  }

  /** A folder as a target, the account's access there deciding whether it takes items. */
  function folderTargetOf(folder: DriveEntity): MoveTarget {
    return {
      providerId: folder.providerId,
      ownerId: folder.ownerId,
      id: folder.id,
      name: folder.data.name,
      via: folder.access.via,
      writable: folder.data.kind === 'folder' && ability.can(folder, 'create'),
    };
  }

  /** A folder known by its place only (a breadcrumb): the access of the folder below it. */
  function placeTarget(place: DriveFolderRef, name: string, writable: boolean): MoveTarget {
    return { ...place, name, writable };
  }

  function canMove(item: DriveEntity): boolean {
    return !isTrashed(item.data) && ability.can(item, 'update');
  }

  /**
   * What a drag carries (its id is the item's `entityKey`): the whole selection when the
   * dragged item is part of it.
   */
  function itemsOf(dragged: DragItem): DriveEntity[] {
    if (dragged.type !== DRIVE_ITEM_DRAG_TYPE) return [];
    if (selectedKeys.has(dragged.id)) return [...selectedItems];
    const item = listing.find((candidate) => entityKey(candidate) === dragged.id);
    return item ? [item] : [];
  }

  function canMoveInto(target: MoveTarget | undefined, items: readonly DriveEntity[]): boolean {
    if (!target?.writable || items.length === 0) return false;
    return items.every(
      (item) =>
        canMove(item) &&
        item.providerId === target.providerId &&
        item.ownerId === target.ownerId &&
        item.id !== target.id &&
        (item.parent?.id ?? null) !== target.id &&
        // The owner moves anywhere in their drive; through a share, within that share.
        (item.access.via === null || (target.id !== null && sameVia(item.access.via, target.via))),
    );
  }

  /** `notify`: confirm it in a toast with an undo (a drop gives no other feedback). */
  function moveInto(target: MoveTarget, items: readonly DriveEntity[], { notify = false } = {}) {
    const subject = subjectOf(items);
    move.mutate(
      { items, folderId: target.id },
      {
        onSuccess: () => {
          if (!notify) return;
          toast.success(t.actions.moved(subject, target.name), {
            action: {
              label: t.common.undo,
              onClick: () => {
                // Back where each one was: they may come from different folders (a search).
                const byParent = Map.groupBy(items, (item) => item.parent?.id ?? null);
                for (const [folderId, group] of byParent) move.mutate({ items: group, folderId });
              },
            },
          });
        },
        onError: (error) => {
          if (notify) toast.error(t.actions.moveFailed(subject), { description: error.message });
        },
      },
    );
  }

  return {
    rootTargetOf,
    folderTargetOf,
    placeTarget,
    canMove,
    itemsOf,
    canMoveInto,
    moveInto,
    move,
  };
}
