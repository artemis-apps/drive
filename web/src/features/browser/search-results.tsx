import { Button, EmptyState } from '@ismou-workspace/ui';
import { MagnifyingGlassIcon } from '@phosphor-icons/react';
import { useMessages } from '../../translations';
import { useSearchItems } from '../items/use-drive-items';
import { useDriveLocation } from '../items/use-drive-location';
import { DriveBrowser } from './drive-browser';

/** Every item the account reaches whose name matches, wherever it sits. */
export function SearchResults({ search }: { search: string }) {
  const t = useMessages();
  const { setSearch } = useDriveLocation();
  const results = useSearchItems(search);
  const count = results.data?.entities.length;

  return (
    <DriveBrowser
      title={t.pages.search.title}
      description={count === undefined ? ' ' : t.pages.search.description(count, search)}
      items={results.data?.entities}
      markShortcuts
      error={results.error}
      empty={
        <EmptyState
          variant="plain"
          icon={<MagnifyingGlassIcon />}
          title={t.pages.search.emptyTitle}
          description={t.pages.search.emptyDescription(search)}
          action={
            <Button variant="outline" size="sm" onClick={() => setSearch('')}>
              {t.pages.search.clear}
            </Button>
          }
        />
      }
    />
  );
}
