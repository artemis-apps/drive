import type { RouteObject } from 'react-router';
import { DRIVE_WEB_PATHS } from './app.paths';
import { DriveLayout } from './features/layout/drive-layout';
import { ErrorPage } from './pages/error.page';
import { FolderPage } from './pages/folder.page';
import { HomePage } from './pages/home.page';
import { MyDrivePage } from './pages/my-drive.page';
import { SharedPage } from './pages/shared.page';
import { TrashPage } from './pages/trash.page';

export const appRoutes: RouteObject[] = [
  {
    Component: DriveLayout,
    ErrorBoundary: ErrorPage,
    children: [
      { path: DRIVE_WEB_PATHS.home, Component: HomePage },
      { path: DRIVE_WEB_PATHS.myDrive, Component: MyDrivePage },
      { path: DRIVE_WEB_PATHS.shared, Component: SharedPage },
      { path: DRIVE_WEB_PATHS.trash, Component: TrashPage },
      { path: DRIVE_WEB_PATHS.folder, Component: FolderPage },
    ],
  },
];
