import { entityKey } from '@ismou-workspace/app-react';
import { ViewerAction, ViewerDialog, ViewerImage, ViewerVideo } from '@ismou-workspace/ui';
import { DownloadSimpleIcon } from '@phosphor-icons/react';
import { contentUrl } from '../../api/drive-items.api';
import { useMessages } from '../../translations';
import type { DriveEntity } from '../items/drive-entity';
import { isPreviewable, isVideo, useItemLabels } from '../items/drive-item-labels';

export interface DriveItemViewerProps {
  /** The file shown; nothing while `undefined`. */
  item: DriveEntity | undefined;
  /** The items on screen: the arrows go to the previewable files around this one. */
  listing: readonly DriveEntity[];
  onItemChange: (item: DriveEntity) => void;
  onClose: () => void;
}

/** A picture or a video over the page, served by the drive itself. */
export function DriveItemViewer({ item, listing, onItemChange, onClose }: DriveItemViewerProps) {
  const t = useMessages();
  const { formatBytes, itemTypeLabel } = useItemLabels();
  const previewable = listing.filter(isPreviewable);
  const index = item
    ? previewable.findIndex((candidate) => entityKey(candidate) === entityKey(item))
    : -1;
  const previous = index > 0 ? previewable[index - 1] : undefined;
  const next = index >= 0 ? previewable[index + 1] : undefined;

  return (
    <ViewerDialog
      open={item !== undefined}
      onOpenChange={(open) => !open && onClose()}
      title={item?.data.name}
      description={
        item &&
        [itemTypeLabel(item), item.data.size !== null && formatBytes(item.data.size)]
          .filter(Boolean)
          .join(' · ')
      }
      onPrevious={previous && (() => onItemChange(previous))}
      onNext={next && (() => onItemChange(next))}
      actions={
        item && (
          <ViewerAction label={t.common.download} asChild>
            <a href={contentUrl(item)} download={item.data.name}>
              <DownloadSimpleIcon />
            </a>
          </ViewerAction>
        )
      }
    >
      {item &&
        (isVideo(item) ? (
          <ViewerVideo key={entityKey(item)} src={contentUrl(item)} title={item.data.name} />
        ) : (
          <ViewerImage key={entityKey(item)} src={contentUrl(item)} alt={item.data.name} />
        ))}
    </ViewerDialog>
  );
}
