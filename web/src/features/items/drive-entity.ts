import type { EntityTarget } from '@ismou-workspace/app-react';
import type { Entity, EntityPointer } from '@ismou-workspace/contracts';
import { DRIVE_ITEM_TYPE_ID, type DriveItem } from '@ismou-workspace/drive-contracts';

/** A file or a folder, as the core answers it: the envelope around the item's data. */
export type DriveEntity = Entity<DriveItem>;

/**
 * A folder as a place: what opening it, adding to it or moving into it needs, wherever it comes
 * from (a listed item, the page's address, a breadcrumb).
 */
export interface DriveFolderRef {
  providerId: string;
  ownerId: string;
  id: string;
  /** The shared item it is reached through; `null` for the owner. */
  via: EntityPointer | null;
}

/** Where new items go: a folder, or the top of the account's own drive at a provider. */
export interface DriveDestination {
  providerId: string;
  /** `null`: the top of the account's own drive. */
  folder: DriveFolderRef | null;
  /** For display: the folder's name, or "My Drive". */
  name: string;
}

export function folderRefOf(entity: DriveEntity): DriveFolderRef {
  return {
    providerId: entity.providerId,
    ownerId: entity.ownerId,
    id: entity.id,
    via: entity.access.via,
  };
}

/** A folder as operations name it. */
export function folderTarget(folder: DriveFolderRef): EntityTarget {
  return { type: DRIVE_ITEM_TYPE_ID, ...folder };
}

/** The shared item a folder of the address is reached through (`?via=<id>`). */
export function viaPointer(id: string | null | undefined): EntityPointer | null {
  return id ? { type: DRIVE_ITEM_TYPE_ID, id } : null;
}

/** Whether two places reach the owner's drive the same way (the same share, or none). */
export function sameVia(left: EntityPointer | null, right: EntityPointer | null): boolean {
  return left?.id === right?.id && left?.type === right?.type;
}

/** The folders, then the files, each in the order given (cards show them apart). */
export function foldersFirst(items: readonly DriveEntity[]): DriveEntity[] {
  return [
    ...items.filter((item) => item.data.kind === 'folder'),
    ...items.filter((item) => item.data.kind !== 'folder'),
  ];
}
