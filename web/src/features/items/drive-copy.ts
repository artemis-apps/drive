import { MAX_COPIED_ITEMS } from '@ismou-workspace/drive-contracts';
import {
  copyItemInPlace,
  createFolder,
  fetchContent,
  listFolder,
  uploadFile,
} from '../../api/drive-items.api';
import { type DriveDestination, type DriveEntity, folderRefOf, sameVia } from './drive-entity';

/** A copy across owners or providers would make more items than one copy may. */
export class CopyTooLargeError extends Error {
  override readonly name = 'CopyTooLargeError';
}

/**
 * Whether the item's provider can copy it there itself: the same provider and owner, reached
 * the same way (its own drive, or the same share).
 */
export function copiesInPlace(
  item: DriveEntity,
  destination: DriveDestination,
  accountId: string,
): boolean {
  if (item.providerId !== destination.providerId) return false;
  const { folder } = destination;
  if (folder) return folder.ownerId === item.ownerId && sameVia(folder.via, item.access.via);
  return item.ownerId === accountId && item.access.via === null;
}

/**
 * Copies an item to the destination: its provider does it when it stays in the same drive;
 * otherwise (a shared item copied into one's own drive, another provider) the copy is created
 * there, file by file, a folder merging into one of the same name already there.
 */
export async function copyItem(
  item: DriveEntity,
  destination: DriveDestination,
  accountId: string,
): Promise<void> {
  if (copiesInPlace(item, destination, accountId)) {
    await copyItemInPlace(item, destination.folder?.id ?? null);
    return;
  }
  let budget = MAX_COPIED_ITEMS;
  async function copyInto(source: DriveEntity, into: DriveDestination): Promise<void> {
    budget -= 1;
    if (budget < 0) throw new CopyTooLargeError();
    if (source.data.kind === 'file') {
      const content = await fetchContent(source);
      const type = source.data.contentType ?? content.type;
      await uploadFile(new File([content], source.data.name, { type }), into);
      return;
    }
    const { entity: folder } = await createFolder(into, {
      name: source.data.name,
      ifExists: 'reuse',
    });
    const { entities } = await listFolder(folderRefOf(source));
    const inside: DriveDestination = {
      providerId: folder.providerId,
      folder: folderRefOf(folder),
      name: folder.data.name,
    };
    for (const child of entities) {
      if (child.ownerId === source.ownerId) await copyInto(child, inside);
    }
  }
  await copyInto(item, destination);
}
