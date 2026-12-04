import { useHasPermission } from '@ismou-workspace/app-react';
import { useMessages } from '../../translations';
import type { DriveDestination } from '../items/drive-entity';
import { hasOwnDrive, useSpaceProvider } from '../items/drive-providers';
import { destinationOf, useDriveItemActions } from '../items/use-drive-item-actions';
import { useFolder } from '../items/use-drive-items';
import { useDriveLocation } from '../items/use-drive-location';

/**
 * Where files dropped or picked now would go: the open folder, or the top of the account's own
 * drive in the space. None while searching, in "Shared with me", in a trash, or in a folder the
 * account may not add to.
 */
export function useUploadDestination(): DriveDestination | undefined {
  const t = useMessages();
  const canWrite = useHasPermission('drive.item:write');
  const { scope, search } = useDriveLocation();
  const provider = useSpaceProvider(scope.kind === 'my-drive' ? scope.providerId : undefined);
  const actions = useDriveItemActions();
  const folder = useFolder(scope.kind === 'folder' ? scope.folder : undefined).data?.entity;
  if (!canWrite || search) return undefined;
  if (scope.kind === 'my-drive') {
    const takesItems =
      provider &&
      hasOwnDrive(provider) &&
      provider.available &&
      provider.operations.includes('create');
    return takesItems
      ? { providerId: provider.id, folder: null, name: t.drive.myDrive }
      : undefined;
  }
  if (scope.kind === 'folder' && folder && actions.canAddTo(folder)) return destinationOf(folder);
  return undefined;
}
