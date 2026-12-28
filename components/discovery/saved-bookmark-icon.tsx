import { Bookmark } from "lucide-react";

export default function SavedBookmarkIcon({ count, pulse = false, size = 20 }: { count: number; pulse?: boolean; size?: number }) {
  const displayCount = count > 99 ? "99+" : String(count);

  return (
    <span className={`saved-bookmark-icon${pulse ? " saved-bookmark-icon-pulse" : ""}`} aria-hidden="true">
      <Bookmark size={size} />
      {count > 0 && <span className="saved-bookmark-count">{displayCount}</span>}
    </span>
  );
}
