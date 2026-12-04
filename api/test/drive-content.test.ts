import { CORE_API_PATHS, fillPath } from '@ismou-workspace/contracts';
import {
  DRIVE_FILE_PART,
  DRIVE_ITEM_ACTIONS,
  DRIVE_ITEM_OPERATIONS,
  DRIVE_ITEM_TYPE_ID,
} from '@ismou-workspace/drive-contracts';
import { describe, expect, it, vi } from 'vitest';
import {
  ADA,
  ada,
  createDriveTest,
  type DriveEntity,
  graceIn,
  operationPath,
  pngFile,
  textFile,
} from './support/drive-test-app';

const previewPath = (item: DriveEntity, kind: string) =>
  `${fillPath(CORE_API_PATHS.entityAction, {
    type: DRIVE_ITEM_TYPE_ID,
    providerId: 'drive',
    ownerId: ADA,
    entityId: item.id,
    action: DRIVE_ITEM_ACTIONS.preview,
  })}?kind=${kind}`;

/** A picture an app answers as a preview. */
const picture = () => new Response(pngFile('preview.png'));

describe('a new version of a file', () => {
  it('replaces its bytes, keeping its type, and drops the old ones', async () => {
    const test = createDriveTest();
    const notes = await test.uploadFile(ada, textFile('notes.txt', 'hello'));
    const stored = test.storage.files.size;

    const response = await test.replaceContent(
      ada,
      notes.id,
      new File(['hello, world'], 'whatever.bin', { type: 'application/octet-stream' }),
    );

    expect(response.status).toBe(204);
    const after = await test.json<DriveEntity>(test.read(ada, notes.id));
    expect(after.data).toMatchObject({ name: 'notes.txt', contentType: 'text/plain', size: 12 });
    expect(Date.parse(after.updatedAt ?? '')).toBeGreaterThanOrEqual(
      Date.parse(notes.updatedAt ?? ''),
    );
    expect(await (await test.content(ada, notes.id)).text()).toBe('hello, world');
    expect(test.storage.files.size).toBe(stored);
  });

  it('makes a new thumbnail of a picture the drive reads', async () => {
    const test = createDriveTest();
    const photo = await test.uploadFile(ada, pngFile('photo.png'));
    const [before] = [...test.storage.files.keys()].slice(-1);

    expect((await test.replaceContent(ada, photo.id, pngFile('other.png'))).status).toBe(204);

    const after = await test.json<DriveEntity>(test.read(ada, photo.id));
    expect(after.data.hasThumbnail).toBe(true);
    expect(test.storage.files.has(before ?? '')).toBe(false);
    expect(test.storage.files.size).toBe(2);
  });

  it('is saved within a shared folder, by whoever may write there', async () => {
    const test = createDriveTest();
    const team = await test.createFolder(ada, 'Team');
    const brief = await test.uploadFile(ada, textFile('brief.txt'), team.id);
    const secret = await test.uploadFile(ada, textFile('secret.txt'));

    const saved = await test.replaceContent(graceIn(team.id), brief.id, textFile('x', 'edited'));
    const outside = await test.replaceContent(graceIn(team.id), secret.id, textFile('x'));

    expect(saved.status).toBe(204);
    expect(await (await test.content(ada, brief.id)).text()).toBe('edited');
    expect(outside.status).toBe(404);
  });

  it('is refused to a reader, for a folder and in the trash', async () => {
    const test = createDriveTest();
    const folder = await test.createFolder(ada, 'Folder');
    const notes = await test.uploadFile(ada, textFile('notes.txt'));
    const old = await test.uploadFile(ada, textFile('old.txt'));
    await test.trash(ada, old.id);
    const form = new FormData();
    form.set(DRIVE_FILE_PART, textFile('notes.txt', 'edited'));

    const asReader = await test.call(
      ada,
      'PUT',
      operationPath(notes.id, DRIVE_ITEM_OPERATIONS.replaceContent),
      { body: form, permission: 'read' },
    );

    expect(asReader.status).toBe(403);
    expect((await test.replaceContent(ada, folder.id, textFile('x'))).status).toBe(409);
    expect((await test.replaceContent(ada, old.id, textFile('x'))).status).toBe(409);
    expect(await (await test.content(ada, notes.id)).text()).toBe('hello');
  });
});

describe('previews made by other apps', () => {
  it('asks the core for a picture of an uploaded file of a known kind, and keeps it', async () => {
    const test = createDriveTest();
    test.previews.answerWith(picture);

    const notes = await test.uploadFile(ada, textFile('notes.txt'));

    expect(test.previews.paths).toEqual([previewPath(notes, 'document')]);
    await vi.waitFor(async () => {
      const after = await test.json<DriveEntity>(test.read(ada, notes.id));
      expect(after.data.hasThumbnail).toBe(true);
    });
    const thumbnail = await test.thumbnail(ada, notes.id);
    expect(thumbnail.status).toBe(200);
    expect(thumbnail.headers.get('content-type')).toBe('image/webp');
  });

  it('asks again for a new version', async () => {
    const test = createDriveTest();
    const sheet = await test.uploadFile(ada, new File(['a,b'], 'sheet.csv', { type: 'text/csv' }));

    await test.replaceContent(ada, sheet.id, new File(['a,b,c'], 'sheet.csv'));

    expect(test.previews.paths).toEqual([
      previewPath(sheet, 'spreadsheet'),
      previewPath(sheet, 'spreadsheet'),
    ]);
  });

  it('never asks for pictures the drive reads, nor files of no known kind', async () => {
    const test = createDriveTest();

    await test.uploadFile(ada, pngFile('photo.png'));
    await test.uploadFile(ada, new File(['zip'], 'archive.zip', { type: 'application/zip' }));

    expect(test.previews.paths).toEqual([]);
  });

  it('keeps the file as it is when no app previews its kind', async () => {
    const test = createDriveTest();

    const notes = await test.uploadFile(ada, textFile('notes.txt'));

    expect(test.previews.paths).toHaveLength(1);
    const after = await test.json<DriveEntity>(test.read(ada, notes.id));
    expect(after.data.hasThumbnail).toBe(false);
    expect((await test.thumbnail(ada, notes.id)).status).toBe(404);
  });
});
