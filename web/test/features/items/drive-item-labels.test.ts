import { translate } from '@ismou-workspace/translations';
import { describe, expect, it } from 'vitest';
import type { DriveEntity } from '../../../src/features/items/drive-entity';
import {
  formatBytes,
  isPreviewable,
  isVideo,
  itemSummary,
  itemTypeLabel,
  opensInTab,
} from '../../../src/features/items/drive-item-labels';
import { en } from '../../../src/translations/en';
import { fr } from '../../../src/translations/fr';

const OWNER = '5b9e1f37-2c4d-4e6f-8a1b-3c5d7e9f0a2b';

const file = (contentType: string | null, name = 'file'): DriveEntity => ({
  type: 'drive.item',
  providerId: 'drive',
  ownerId: OWNER,
  id: '0a7d3c52-6f1e-4b8a-9c2d-1e4f5a6b7c8d',
  parent: null,
  url: null,
  createdAt: new Date(0).toISOString(),
  updatedAt: new Date(0).toISOString(),
  data: {
    kind: 'file',
    name,
    contentType,
    size: 1,
    hasThumbnail: false,
    hasFolders: false,
    trashedAt: null,
    createdBy: { accountId: OWNER, appId: 'drive' },
  },
  access: { permissions: ['read', 'write', 'share'], via: null },
});

const folder = (): DriveEntity => {
  const entity = file(null);
  return { ...entity, data: { ...entity.data, kind: 'folder', size: null } };
};

describe('drive item labels', () => {
  it('formats sizes in decimal units', () => {
    expect(formatBytes(0, en, 'en')).toBe('0 bytes');
    expect(formatBytes(1, en, 'en')).toBe('1 byte');
    expect(formatBytes(2_400_000, en, 'en')).toBe('2.4 MB');
    expect(formatBytes(15_000, en, 'en')).toBe('15 KB');
  });

  it('formats sizes in the language spoken', () => {
    const french = translate(en, fr);
    expect(formatBytes(1, french, 'fr')).toBe('1 octet');
    expect(formatBytes(2_400_000, french, 'fr')).toBe('2,4 Mo');
  });

  it('previews pictures and videos the drive serves inline; a PDF opens in a tab', () => {
    expect(isPreviewable(file('image/png'))).toBe(true);
    expect(isPreviewable(file('video/mp4'))).toBe(true);
    expect(isVideo(file('video/mp4'))).toBe(true);
    expect(isPreviewable(file('application/pdf'))).toBe(false);
    expect(opensInTab(file('application/pdf'))).toBe(true);
    expect(isPreviewable(file('image/svg+xml'))).toBe(false);
    expect(isPreviewable(file('text/html'))).toBe(false);
    expect(isPreviewable(folder())).toBe(false);
  });

  it('names types and counts', () => {
    expect(itemTypeLabel(file('application/pdf'), en)).toBe('PDF document');
    expect(itemTypeLabel(folder(), en)).toBe('Folder');
    expect(en.labels.itemCount(1)).toBe('1 item');
    expect(en.labels.itemCount(3)).toBe('3 items');
  });

  it('sums an item up by its size and its last change, when the provider tells it', () => {
    expect(itemSummary(file('text/plain'), en, 'en')).toBe('1 byte · Jan 1, 1970');
    expect(itemSummary({ ...folder(), updatedAt: null }, en, 'en')).toBe('');
  });
});
