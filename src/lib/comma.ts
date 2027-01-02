import type { SessionUser } from '#lib/auth.ts';

// The numeric id, because GitHub usernames can be renamed and then claimed by someone else.
const OWNER_GITHUB_ID = '132518562';

export const isOwner = (user: SessionUser | null) =>
	user?.provider === 'github' && user.id === OWNER_GITHUB_ID;

// The same port on the comma serves Remote UI, which can tap the screen. Without dots or slashes
// in a segment, no path that matches can climb out of the viewer's folder.
const VIEWER_PATH = /^(?:static\/[\w-]+\.(?:js|css)|fonts\/[\w-]+\.ttf|api(?:\/[\w-]+)+)?$/;

/** Whether a path under the comma's `/drives/` belongs to the drive log viewer. */
export const isViewerPath = (path: string) => VIEWER_PATH.test(path);

/** Why the viewer can't be reached. */
export type CommaProblem = 'setup' | 'refused' | 'offline';
