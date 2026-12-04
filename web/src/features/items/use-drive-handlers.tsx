import {
  entityTarget,
  handleUrl,
  useAppSession,
  useEntityHandlers,
  useEntityTypes,
} from '@ismou-workspace/app-react';
import {
  actionLabel,
  type EntityHandler,
  entityAction,
  entityTypeMessages,
  typePermission,
} from '@ismou-workspace/contracts';
import {
  DRIVE_FILE_KIND_NAMES,
  DRIVE_ITEM_ACTIONS,
  DRIVE_ITEM_TYPE_ID,
  type DriveFileKind,
  driveItemKind,
  isTrashed,
} from '@ismou-workspace/drive-contracts';
import { useLocale } from '@ismou-workspace/translations/react';
import { type EntityMenuAction, IconImage } from '@ismou-workspace/ui';
import { navigateToUrl } from '@ismou-workspace/web-kit';
import { FolderPlusIcon, PlusIcon } from '@phosphor-icons/react';
import { useMessages } from '../../translations';
import { useDriveWorkspace } from '../workspace/drive-workspace';
import type { DriveDestination, DriveEntity } from './drive-entity';
import { useNewFileKinds } from './use-drive-kinds';

/** An app handling an action here, as a menu offers it: what it reads, and where it goes. */
export interface DriveHandlerEntry {
  handler: EntityHandler;
  label: string;
  /** The handling app's page, the item in its query. */
  url: string;
}

const kindOrder = (kind: string) => DRIVE_FILE_KIND_NAMES.indexOf(kind as DriveFileKind);

/** By kind, as the type lists them, then by app. */
const byKindThenApp = (left: EntityHandler, right: EntityHandler) =>
  kindOrder(left.kind) - kindOrder(right.kind) || left.appName.localeCompare(right.appName);

/**
 * What other apps do with items, whoever provides them: open a file of a kind they handle; and
 * the kinds they have a blank template of, for the drive to create a file of. Their labels come
 * from the type, in the language spoken; nothing is offered while the handlers, the kinds or the
 * type load, or when the account lacks the permission an action needs.
 */
export function useDriveHandlers() {
  const t = useMessages();
  const locale = useLocale();
  const session = useAppSession();
  const { openDialog } = useDriveWorkspace();
  const handlers = useEntityHandlers(DRIVE_ITEM_TYPE_ID);
  const definition = useEntityTypes()?.get(DRIVE_ITEM_TYPE_ID);
  const messages = definition && entityTypeMessages(definition, locale);
  const newKinds = useNewFileKinds();

  /** The handlers of a page action the type declares and the drive app received the permission of. */
  function handlersOf(action: string): { permission: string; handlers: EntityHandler[] } {
    const declared = definition && entityAction(definition, action);
    const allowed =
      declared?.target === 'page' &&
      session.permissions.includes(typePermission(DRIVE_ITEM_TYPE_ID, declared.permission));
    return {
      permission: declared?.permission ?? '',
      handlers: allowed
        ? handlers.filter((handler) => handler.action === action).sort(byKindThenApp)
        : [],
    };
  }

  /** The apps opening the file there: "Open with Office". None for folders and the trash. */
  function openersOf(item: DriveEntity): DriveHandlerEntry[] {
    const kind = driveItemKind(item.data);
    const { permission, handlers: openers } = handlersOf(DRIVE_ITEM_ACTIONS.open);
    if (!messages || !kind || isTrashed(item.data) || !item.access.permissions.includes(permission))
      return [];
    return openers
      .filter((handler) => handler.kind === kind)
      .map((handler) => ({
        handler,
        label: actionLabel(messages, DRIVE_ITEM_ACTIONS.open, handler.appName),
        url: handleUrl(handler, entityTarget(item)),
      }));
  }

  /** "Open with…" entries of an item's menu. */
  function openActions(item: DriveEntity): EntityMenuAction[] {
    return openersOf(item).map(({ handler, label, url }) => ({
      id: `open-with:${handler.appId}`,
      label,
      icon: <IconImage src={handler.iconUrl} />,
      onSelect: () => navigateToUrl(url),
    }));
  }

  /**
   * "New ▸": a folder, then the kinds of files apps have a blank template of, which the drive
   * creates at the destination once named; `undefined` when there is none (a plain "New folder"
   * does).
   */
  function newAction(destination: DriveDestination): EntityMenuAction | undefined {
    if (newKinds.length === 0) return undefined;
    return {
      id: 'new',
      label: t.browser.new,
      icon: <PlusIcon />,
      choices: [
        {
          id: 'folder',
          label: t.browser.folder,
          icon: <FolderPlusIcon />,
          onSelect: () => openDialog({ kind: 'new-folder', destination }),
        },
        ...newKinds.map((newKind, index) => ({
          id: `new:${newKind.kind.appId}:${newKind.kind.kind}`,
          label: newKind.label,
          icon: <IconImage src={newKind.kind.iconUrl} />,
          startsGroup: index === 0,
          onSelect: () => openDialog({ kind: 'new-file', destination, newKind }),
        })),
      ],
    };
  }

  return { openersOf, openActions, newAction };
}
