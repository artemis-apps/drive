import { EmptyState } from '@ismou-workspace/ui';
import { ShareNetworkIcon } from '@phosphor-icons/react';
import { DriveBrowser } from '../features/browser/drive-browser';
import { SearchResults } from '../features/browser/search-results';
import { useTopItems } from '../features/items/use-drive-items';
import { useDriveLocation } from '../features/items/use-drive-location';
import { useMessages } from '../translations';

/**
 * What others shared with the account, at every provider: the shared items, folders opening onto
 * the rest. The viewer needs nothing of its own at a provider (no link to an outside service):
 * the owner's is what reaches them.
 */
export function SharedPage() {
  const t = useMessages();
  const { search } = useDriveLocation();
  const top = useTopItems({ enabled: !search });
  if (search) return <SearchResults search={search} />;

  return (
    <DriveBrowser
      title={t.drive.shared}
      items={top.shared}
      error={top.query.error}
      empty={
        <EmptyState
          variant="plain"
          icon={<ShareNetworkIcon />}
          title={t.pages.shared.emptyTitle}
          description={t.pages.shared.emptyDescription}
        />
      }
    />
  );
}
