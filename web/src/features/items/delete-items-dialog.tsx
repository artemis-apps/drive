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
} from '@ismou-workspace/ui';
import { useMessages } from '../../translations';
import type { DriveEntity } from './drive-entity';
import { subjectOf } from './drive-item-labels';
import { useDeleteItems } from './use-drive-items';

export interface DeleteItemsDialogProps {
  items: readonly DriveEntity[];
  /** The items are the whole trash the account may delete: it says so. */
  emptyTrash: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called once every item is deleted. */
  onDeleted: () => void;
}

/** Deletes items of the trash for good, everything inside the folders included. */
export function DeleteItemsDialog({
  items,
  emptyTrash,
  open,
  onOpenChange,
  onDeleted,
}: DeleteItemsDialogProps) {
  const t = useMessages();
  const remove = useDeleteItems();
  const hasFolder = items.some((item) => item.data.kind === 'folder');

  async function handleDelete() {
    try {
      // `mutateAsync` resolves even if the deletion unmounts this dialog first.
      await remove.mutateAsync(items);
    } catch {
      return; // Shown by the alert below.
    }
    onOpenChange(false);
    onDeleted();
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        remove.reset();
        onOpenChange(next);
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {emptyTrash ? t.emptyTrash.title : t.delete.title(subjectOf(items))}
          </DialogTitle>
          <DialogDescription>
            {emptyTrash
              ? t.emptyTrash.description
              : hasFolder
                ? t.delete.withFolders
                : t.delete.withoutFolders}
          </DialogDescription>
        </DialogHeader>
        <ErrorAlert
          title={emptyTrash ? t.emptyTrash.failed : t.delete.failed}
          error={remove.error}
        />
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">{t.common.cancel}</Button>
          </DialogClose>
          <Button variant="destructive" loading={remove.isPending} onClick={handleDelete}>
            {emptyTrash ? t.actions.emptyTrash : t.actions.deleteForever}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
