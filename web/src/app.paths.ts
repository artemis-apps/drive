/**
 * Pages of the drive web client: what others shared with the account (every provider), then a
 * space per provider of drive items holding the account's drive there, and that drive's trash.
 */
export const DRIVE_WEB_PATHS = {
  /** Leads to the first space. */
  home: '/',
  /** The top of the account's own drive at a provider. */
  myDrive: '/spaces/:providerId',
  /** The items others shared with the account, at every provider. */
  shared: '/shared',
  /** What was moved to a provider's trash: restored, or deleted for good. */
  trash: '/spaces/:providerId/trash',
  /** One folder, of any provider and owner: the account's own, or one shared with it. */
  folder: '/folders/:providerId/:ownerId/:folderId',
} as const;

/** Query parameters kept across pages, so a refresh restores the screen. */
export const DRIVE_WEB_PARAMS = {
  /** The search text (`?q=`): the page lists the matching items, of every space, instead. */
  search: 'q',
  /** The item open in the details panel (`?item=<entity key>`), among those listed. */
  item: 'item',
  /** How items are laid out (`?layout=list`); cards when absent. */
  layout: 'layout',
  /** A folder reached through a share: the id of the shared item (`?via=<id>`). */
  via: 'via',
} as const;
