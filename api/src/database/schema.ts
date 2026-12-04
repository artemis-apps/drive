import { platformTables } from '@ismou-workspace/app-server';

/* Every table of the drive app. Import as a namespace: `import * as schema`. */

export const { appKeys, appSessions, appSignInAttempts } = platformTables;
export { driveItems } from '../modules/drive-items/drive-item.entity';
