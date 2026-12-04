import { type EntityMenuAction, useFilePicker } from '@ismou-workspace/ui';
import {
  ClipboardTextIcon,
  FolderPlusIcon,
  FolderSimpleIcon,
  UploadSimpleIcon,
} from '@phosphor-icons/react';
import { useMessages } from '../../translations';
import type { DriveDestination } from '../items/drive-entity';
import { useDriveClipboard } from '../items/use-drive-clipboard';
import { useDriveHandlers } from '../items/use-drive-handlers';
import { useUploads } from '../uploads/uploads-provider';
import { useDriveWorkspace } from '../workspace/drive-workspace';

/**
 * What can be added where the account browses: a folder (or, when apps have blank templates, a
 * "New" submenu of a folder and their kinds), files or a whole folder from the computer, and what
 * was cut or copied. The same actions show in the "New" button and on a right-click of the
 * list; render `pickers` once, next to them.
 */
export function useNewItemActions(destination: DriveDestination | undefined) {
  const t = useMessages();
  const { upload } = useUploads();
  const { openDialog } = useDriveWorkspace();
  const clipboard = useDriveClipboard();
  const handlers = useDriveHandlers();
  const onPick = destination
    ? (picked: Parameters<typeof upload>[0]) => upload(picked, destination)
    : () => undefined;
  const files = useFilePicker({ onPick });
  const folder = useFilePicker({ onPick, directory: true });

  const actions: EntityMenuAction[] = destination
    ? [
        handlers.newAction(destination) ?? {
          id: 'new-folder',
          label: t.browser.newFolder,
          icon: <FolderPlusIcon />,
          onSelect: () => openDialog({ kind: 'new-folder', destination }),
        },
        {
          id: 'upload-files',
          label: t.browser.uploadFiles,
          icon: <UploadSimpleIcon />,
          onSelect: files.open,
        },
        {
          id: 'upload-folder',
          label: t.browser.uploadFolder,
          icon: <FolderSimpleIcon />,
          onSelect: folder.open,
        },
        ...(clipboard.canPasteInto(destination)
          ? [
              {
                id: 'paste',
                label: t.browser.paste,
                icon: <ClipboardTextIcon />,
                onSelect: () => clipboard.paste(destination),
              },
            ]
          : []),
      ]
    : [];

  return {
    actions,
    pickers: (
      <>
        {files.input}
        {folder.input}
      </>
    ),
  };
}
