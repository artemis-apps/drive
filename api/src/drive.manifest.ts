import type { AppManifestDeclaration } from '@ismou-workspace/contracts';
import { driveItemType } from '@ismou-workspace/drive-contracts';

export const driveManifest: AppManifestDeclaration = {
  id: 'drive',
  name: 'Drive',
  description: 'Store, organize and share your files.',
  // The account (its menu), the directory (whom to share with), and every item permission:
  // the web client reaches items, the drive's own included, through the core.
  permissions: [
    'account:read',
    'directory:read',
    'drive.item:read',
    'drive.item:write',
    'drive.item:share',
  ],
  types: [driveItemType],
};
