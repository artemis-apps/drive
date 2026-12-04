import { fillPath } from '@ismou-workspace/contracts';
import { EmptyState } from '@ismou-workspace/ui';
import { HardDriveIcon } from '@phosphor-icons/react';
import { Navigate, useLocation } from 'react-router';
import { DRIVE_WEB_PATHS } from '../app.paths';
import { DriveBrowser } from '../features/browser/drive-browser';
import { hasOwnDrive } from '../features/items/drive-providers';
import { useDriveSpaces } from '../features/items/use-drive-items';
import { useMessages } from '../translations';

/**
 * Leads to the first space: the account's own drive at the first provider holding one, in the
 * platform's order; else what others shared with it. Loading, failing or
 * with no space at all, it shows an empty drive saying so.
 */
export function HomePage() {
  const t = useMessages();
  // What the address asks besides the place (a search, an open item) goes along.
  const { search } = useLocation();
  const { providers, error } = useDriveSpaces();
  const own = providers?.find(hasOwnDrive);
  if (own) {
    const pathname = fillPath(DRIVE_WEB_PATHS.myDrive, { providerId: own.id });
    return <Navigate to={{ pathname, search }} replace />;
  }
  // No drive of its own anywhere: what others shared with it.
  if (providers?.length)
    return <Navigate to={{ pathname: DRIVE_WEB_PATHS.shared, search }} replace />;

  return (
    <DriveBrowser
      title={t.drive.myDrive}
      items={providers && []}
      error={error}
      empty={
        <EmptyState
          variant="plain"
          icon={<HardDriveIcon />}
          title={t.pages.home.emptyTitle}
          description={t.pages.home.emptyDescription}
        />
      }
    />
  );
}
