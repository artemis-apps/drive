import { DriveItemNameSchema } from '@ismou-workspace/drive-contracts';
import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  ErrorAlert,
  FormField,
  Input,
  Stack,
} from '@ismou-workspace/ui';
import { parseForm } from '@ismou-workspace/web-kit';
import { type FormEvent, useState } from 'react';
import { z } from 'zod';
import { useMessages } from '../../translations';
import type { DriveDestination, DriveEntity } from './drive-entity';
import { useCreateFile, useCreateFolder, useKindTemplate, useRenameItem } from './use-drive-items';
import type { NewFileKind } from './use-drive-kinds';

const NameFormSchema = z.object({ name: DriveItemNameSchema });

/** A file name's extension, its dot included ("" without one): what a new file keeps. */
function extensionOf(fileName: string): string {
  const dot = fileName.lastIndexOf('.');
  return dot > 0 ? fileName.slice(dot) : '';
}

interface FolderNameFormProps {
  /** The item to rename; without one, the form creates a folder (or a file) at `destination`. */
  item?: DriveEntity;
  destination?: DriveDestination;
  /** Creates a file of this kind, from its app's template, rather than a folder. */
  newKind?: NewFileKind;
  onSaved: () => void;
}

function FolderNameForm({ item, destination, newKind, onSaved }: FolderNameFormProps) {
  const { common, folderName: t } = useMessages();
  const createFolder = useCreateFolder();
  const createFile = useCreateFile();
  const template = useKindTemplate(newKind);
  const rename = useRenameItem();
  const save = item ? rename : newKind ? createFile : createFolder;
  const [name, setName] = useState(item?.data.name ?? newKind?.name ?? '');
  const [error, setError] = useState<string>();
  const isFile = item?.data.kind === 'file';
  // Known once the template is: the new file keeps it, whatever its name.
  const extension = template.data ? extensionOf(template.data.name) : '';

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // A new file's extension typed again is not doubled.
    const typed =
      extension && name.toLowerCase().endsWith(extension.toLowerCase())
        ? name.slice(0, -extension.length)
        : name;
    const result = parseForm(NameFormSchema, { name: typed }, { name: t.invalidName });
    if (!result.success) {
      setError(result.fieldErrors.name);
      return;
    }
    setError(undefined);
    if (item) rename.mutate({ item, name: result.data.name }, { onSuccess: onSaved });
    else if (destination && newKind) {
      if (!template.data) return;
      createFile.mutate(
        { template: template.data, name: `${result.data.name}${extension}`, destination },
        { onSuccess: onSaved },
      );
    } else if (destination) {
      createFolder.mutate({ name: result.data.name, destination }, { onSuccess: onSaved });
    }
  }

  return (
    <Stack asChild gap="lg">
      <form noValidate onSubmit={handleSubmit}>
        <DialogHeader>
          <DialogTitle>
            {item
              ? isFile
                ? t.renameFileTitle
                : t.renameFolderTitle
              : newKind
                ? t.newFileTitle
                : t.newTitle}
          </DialogTitle>
          <DialogDescription>
            {item
              ? t.renameDescription
              : newKind
                ? t.newFileDescription(newKind.name, newKind.kind.appName)
                : t.newDescription}
          </DialogDescription>
        </DialogHeader>
        <FormField label={t.name} htmlFor="drive-item-name" error={error}>
          <Input
            id="drive-item-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            onFocus={(event) => {
              // Renaming a file usually keeps its extension: only the name before it is selected.
              const dot = isFile ? event.target.value.lastIndexOf('.') : -1;
              if (dot > 0) event.target.setSelectionRange(0, dot);
              else event.target.select();
            }}
            suffix={newKind ? extension : undefined}
            autoComplete="off"
            autoFocus
          />
        </FormField>
        <ErrorAlert title={t.templateFailed} error={template.error} />
        <ErrorAlert
          title={
            item
              ? isFile
                ? t.renameFileFailed
                : t.renameFolderFailed
              : newKind
                ? t.createFileFailed
                : t.createFailed
          }
          error={save.error}
        />
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">{common.cancel}</Button>
          </DialogClose>
          <Button
            type="submit"
            loading={save.isPending || (newKind !== undefined && template.isFetching)}
            disabled={newKind !== undefined && !template.data}
          >
            {item ? common.rename : newKind ? t.createFile : t.create}
          </Button>
        </DialogFooter>
      </form>
    </Stack>
  );
}

export interface FolderNameDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The item to rename; without one, the dialog creates a folder (or a file) at `destination`. */
  item?: DriveEntity;
  /** Where a new folder or file goes. */
  destination?: DriveDestination;
  /** Creates a file of this kind from its app's blank template, rather than a folder. */
  newKind?: NewFileKind;
}

/**
 * Names a new folder, or a new file of a kind (its extension, the template's, shown after the
 * name and kept), or renames a file or a folder. A new file opens nowhere: it is listed.
 */
export function FolderNameDialog({
  open,
  onOpenChange,
  item,
  destination,
  newKind,
}: FolderNameDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        {/* Remounted on every opening, so it always starts from the current name. */}
        {open && (
          <FolderNameForm
            item={item}
            destination={destination}
            newKind={newKind}
            onSaved={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
