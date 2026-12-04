import { AppAccountMenu, AppLauncher, useHasPermission } from '@ismou-workspace/app-react';
import { AppFrame, DriveAppIcon, FileDropZone, SidebarNavNote } from '@ismou-workspace/ui';
import { LockIcon } from '@phosphor-icons/react';
import { Link, Outlet } from 'react-router';
import { DRIVE_WEB_PATHS } from '../../app.paths';
import { useMessages } from '../../translations';
import { DriveProvidersProvider } from '../items/drive-providers';
import { UploadIndicator } from '../uploads/upload-indicator';
import { UploadsProvider, useUploads } from '../uploads/uploads-provider';
import { useUploadDestination } from '../uploads/use-upload-destination';
import { DriveWorkspace } from '../workspace/drive-workspace';
import { DriveNavigation } from './drive-navigation';
import { DriveSearchBox } from './drive-search-box';

/** Tells read-only accounts why nothing is editable. */
function ReadOnlyNotice() {
  const t = useMessages();
  return (
    <SidebarNavNote asChild icon={<LockIcon />}>
      <p>{t.navigation.readOnly}</p>
    </SidebarNavNote>
  );
}

/** The frame, taking files dropped anywhere on the window into the open folder. */
function DriveFrame() {
  const t = useMessages();
  const canWrite = useHasPermission('drive.item:write');
  const destination = useUploadDestination();
  const { upload } = useUploads();

  return (
    <FileDropZone
      label={destination && t.navigation.dropToUpload(destination.name)}
      disabled={!destination}
      onDrop={(files) => destination && upload(files, destination)}
    >
      <AppFrame
        appIcon={<DriveAppIcon />}
        appName={t.drive.appName}
        brandLink={<Link to={DRIVE_WEB_PATHS.home} />}
        navigation={<DriveNavigation />}
        sidebarFooter={canWrite ? undefined : <ReadOnlyNotice />}
        search={<DriveSearchBox />}
        actions={
          <>
            <UploadIndicator />
            <AppLauncher />
          </>
        }
        account={<AppAccountMenu />}
        layout="panels"
      >
        <Outlet />
      </AppFrame>
    </FileDropZone>
  );
}

export function DriveLayout() {
  return (
    <DriveProvidersProvider>
      <UploadsProvider>
        <DriveWorkspace>
          <DriveFrame />
        </DriveWorkspace>
      </UploadsProvider>
    </DriveProvidersProvider>
  );
}
