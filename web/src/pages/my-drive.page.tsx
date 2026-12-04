import { EmptyState } from '@ismou-workspace/ui';
import { CloudArrowUpIcon } from '@phosphor-icons/react';
import { DriveBrowser } from '../features/browser/drive-browser';
import { SearchResults } from '../features/browser/search-results';
import { useTopItems } from '../features/items/use-drive-items';
import { spaceOf, useDriveLocation } from '../features/items/use-drive-location';
import { useUploadDestination } from '../features/uploads/use-upload-destination';
import { useMessages } from '../translations';

/** The top of the account's own drive in a space. */
export function MyDrivePage() {
  const t = useMessages();
  const { scope, search } = useDriveLocation();
  const space = spaceOf(scope);
  const top = useTopItems({ space, enabled: !search });
  const destination = useUploadDestination();
  if (search) return <SearchResults search={search} />;

  return (
    <DriveBrowser
      key={space}
      title={t.drive.myDrive}
      items={top.own}
      error={top.query.error}
      destination={destination}
      empty={
        <EmptyState
          variant="plain"
          icon={<CloudArrowUpIcon />}
          title={t.pages.myDrive.emptyTitle}
          description={destination ? t.pages.addHint : t.pages.nothingYet}
        />
      }
    />
  );
}
