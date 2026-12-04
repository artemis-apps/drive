import { Button, EmptyState } from '@ismou-workspace/ui';
import { TrashIcon } from '@phosphor-icons/react';
import { DriveBrowser } from '../features/browser/drive-browser';
import { SearchResults } from '../features/browser/search-results';
import { useDriveItemActions } from '../features/items/use-drive-item-actions';
import { useTrashItems } from '../features/items/use-drive-items';
import { spaceOf, useDriveLocation } from '../features/items/use-drive-location';
import { useDriveWorkspace } from '../features/workspace/drive-workspace';
import { useMessages } from '../translations';

/**
 * What was moved to a space's trash, in the account's drive there or by the account in drives
 * shared with it there: restored where it was, or deleted for good, one by one or all at once.
 */
export function TrashPage() {
  const t = useMessages();
  const { scope, search } = useDriveLocation();
  const space = spaceOf(scope);
  const { openDialog } = useDriveWorkspace();
  const actions = useDriveItemActions();
  const trash = useTrashItems(space);
  if (search) return <SearchResults search={search} />;

  const deletable = trash.data?.entities.filter(actions.canDelete) ?? [];
  return (
    <DriveBrowser
      key={space}
      title={t.drive.trash}
      items={trash.data?.entities}
      error={trash.error}
      markShortcuts
      actions={
        deletable.length > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => openDialog({ kind: 'delete', items: deletable, emptyTrash: true })}
          >
            <TrashIcon />
            {t.actions.emptyTrash}
          </Button>
        )
      }
      empty={
        <EmptyState
          variant="plain"
          icon={<TrashIcon />}
          title={t.pages.trash.emptyTitle}
          description={t.pages.trash.emptyDescription}
        />
      }
    />
  );
}
