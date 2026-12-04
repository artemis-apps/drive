import { randomUUID } from 'node:crypto';
import type { DriveItemKind } from '@ismou-workspace/drive-contracts';
import { sql } from 'drizzle-orm';
import { index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

/**
 * Files and folders. Every item of a tree belongs to the owner of its root: whoever uploads
 * into a folder shared with them adds to the folder owner's drive (`createdByAccountId` keeps
 * who did it).
 */
export const driveItems = sqliteTable(
  'drive_items',
  {
    id: text()
      .primaryKey()
      .$defaultFn(() => randomUUID()),
    kind: text().$type<DriveItemKind>().notNull(),
    name: text().notNull(),
    /**
     * The name to sort and search by (`nameKey`): lower case, without accents. SQLite's own
     * `lower()` only knows ASCII, so it is computed once, here.
     */
    nameKey: text().notNull(),
    /** The folder holding it (`drive_items.id`); `null` at the top of its owner's drive. */
    parentId: text(),
    /**
     * Materialized path: the ids from its root down to itself, each followed by a slash
     * (`/<root>/<folder>/<id>/`). Its ancestors and its descendants are read from it in one
     * indexed query, whatever the depth.
     */
    path: text().notNull(),
    /** Account id (OIDC `sub`) of the owner: always the owner of its root. */
    ownerId: text().notNull(),
    /** Files only: the content, a private file of the core storage. */
    fileId: text(),
    /** Image files only: a small private WebP of the core storage, when one could be made. */
    thumbnailFileId: text(),
    /** Files only: the type the core stored the content with. */
    contentType: text(),
    /** Files only, in bytes. */
    size: integer(),
    /** In the trash, by itself or with a folder above it: every live listing leaves it out. */
    inTrash: integer({ mode: 'boolean' }).notNull().default(false),
    /** When it was moved to the trash, on the item moved there only (not on what it holds). */
    trashedAt: integer({ mode: 'timestamp_ms' }),
    /** Who moved it to the trash: it shows in their trash too, within what is shared with them. */
    trashedByAccountId: text(),
    /** Account id of who created it. */
    createdByAccountId: text().notNull(),
    /** Manifest id of the app it was created through. */
    createdByAppId: text().notNull(),
    createdAt: integer({ mode: 'timestamp_ms' }).notNull(),
    updatedAt: integer({ mode: 'timestamp_ms' }).notNull(),
  },
  (table) => [
    index('drive_items_owner_parent_index').on(table.ownerId, table.parentId),
    index('drive_items_parent_index').on(table.parentId),
    index('drive_items_path_index').on(table.path),
    index('drive_items_owner_trashed_index').on(table.ownerId, table.trashedAt),
    // One name per folder, and per top of a drive, whatever the case and the accents; what
    // sits in the trash doesn't count.
    uniqueIndex('drive_items_name_in_folder_index')
      .on(table.parentId, table.nameKey)
      .where(sql`${table.inTrash} = 0 and ${table.parentId} is not null`),
    uniqueIndex('drive_items_name_at_top_index')
      .on(table.ownerId, table.nameKey)
      .where(sql`${table.inTrash} = 0 and ${table.parentId} is null`),
  ],
);
