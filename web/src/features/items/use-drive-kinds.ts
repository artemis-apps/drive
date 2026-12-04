import { useEntityKinds, useEntityTypes } from '@ismou-workspace/app-react';
import { type EntityKind, entityTypeMessages } from '@ismou-workspace/contracts';
import {
  DRIVE_FILE_KIND_NAMES,
  DRIVE_ITEM_TYPE_ID,
  type DriveFileKind,
  type DriveItem,
  driveItemKind,
} from '@ismou-workspace/drive-contracts';
import { useLocale } from '@ismou-workspace/translations/react';
import { useCallback } from 'react';
import { useMessages } from '../../translations';

/** A kind of file the drive creates from an app's blank template, as "New" offers it. */
export interface NewFileKind {
  kind: EntityKind;
  /** The kind's name ("Document"), with the app's when several apps offer it. */
  label: string;
  /** The kind's name alone: what a new file is called until it is renamed. */
  name: string;
}

/**
 * The icon of a file's kind, from the first app supporting it in the platform's order;
 * `undefined` for a folder, a file of no known kind, or a kind no app supports.
 */
export function useKindIcon(): (
  item: Pick<DriveItem, 'kind' | 'name' | 'contentType'>,
) => string | undefined {
  const kinds = useEntityKinds(DRIVE_ITEM_TYPE_ID);
  return useCallback(
    (item) => {
      const kind = driveItemKind(item);
      return kind && kinds.find((supported) => supported.kind === kind)?.iconUrl;
    },
    [kinds],
  );
}

const kindOrder = (kind: string) => DRIVE_FILE_KIND_NAMES.indexOf(kind as DriveFileKind);

/**
 * The kinds of files "New" offers: those an app has a blank template of, by kind as the type
 * lists them, then in the platform's order of apps. Named in the language spoken; none while
 * the kinds or the type load.
 */
export function useNewFileKinds(): NewFileKind[] {
  const t = useMessages();
  const locale = useLocale();
  const kinds = useEntityKinds(DRIVE_ITEM_TYPE_ID);
  const definition = useEntityTypes()?.get(DRIVE_ITEM_TYPE_ID);
  if (!definition) return [];
  const messages = entityTypeMessages(definition, locale);
  const templates = kinds
    .filter((supported) => supported.hasTemplate)
    // A stable sort: apps offering the same kind keep the platform's order.
    .sort((left, right) => kindOrder(left.kind) - kindOrder(right.kind));
  return templates.map((kind) => {
    const name = messages.kinds[kind.kind] ?? kind.kind;
    const shared = templates.some(
      (other) => other.kind === kind.kind && other.appId !== kind.appId,
    );
    return { kind, name, label: shared ? t.browser.kindByApp(name, kind.appName) : name };
  });
}
