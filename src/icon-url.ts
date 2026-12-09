/** Join a base URL and a base-relative icon path with exactly one slash.
 *  `base` may carry a trailing slash (normalized away); `path` must be
 *  base-relative — a leading "/" is a contract violation and throws (it
 *  would 404 under a sub-path deploy). Pure: the base is always injected
 *  (the renderer passes the production base; tests pass any literal). */
export function iconUrl(base: string, path: string): string {
  if (path.startsWith('/')) {
    throw new Error(`iconUrl: path must be base-relative, got "${path}"`);
  }
  return base.replace(/\/$/, '') + '/' + path;
}

/** The smoothed copy of an icon: public/icons-hd/ mirrors public/icons/
 *  with each small pixel-art icon enlarged 4x by Scale2x twice
 *  (scripts/upscale-icons.py), so the browser downsamples it smoothly
 *  instead of stretching a 27 px sprite by a non-integer factor. Data keeps
 *  the original `icons/...` paths; only the display swaps the folder. */
export const HD_ICON_DIR = 'icons-hd/';
export function hdIconUrl(base: string, path: string): string {
  return iconUrl(base, path.replace(/^icons\//, HD_ICON_DIR));
}
