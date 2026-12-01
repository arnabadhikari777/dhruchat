# Implemented frontend features (all on mock data)

**Chat** — direct and group chats; text; image/video/document attachments with preview-before-send and simulated upload progress
(cancel/retry); voice messages (real local recording via MediaRecorder + playback); replies with quoted preview; forwarding (multi-chat);
editing (own text); delete for me / delete for everyone (tombstone); emoji reactions; pinning with pinned bar; multi-select with
bulk copy/forward/delete; in-chat search with highlight and jump; global message search; chat-list search; pin/mute/archive chats;
delivery ticks (pending/sent/delivered/read) and failed-send retry; typing indicator; online/last-seen (respects the "last seen" privacy setting);
drafts (persist per chat across refresh); polls (create, single/multiple choice, vote, results); location sharing (browser geolocation or preset
places, permission-denied handling); contact sharing; context menu with quick reactions.

**Groups** — create (members + name + description), edit info, add/remove members, make/remove admin, owner protection, permissions
(who can send / edit info / add members) enforced in the mock service and reflected in the UI, leave group, group info page.

**Calls** — voice and video, group call tiles, outgoing/incoming, accept/decline, call waiting (decline or end-and-accept), mute, camera on/off,
front/rear switching, speaker/output selection, screen-share local preview, duration timer, minimize to a pill, history with filters
(all/missed), missed calls (30 s ring timeout) with notification, reconnecting and poor-network states, failure screen with retry,
end-call confirmation, call-back from history. Always labelled **simulated**.

**Social** — Updates tab with story rail, story viewer (auto-advance, pause on hold, tap/keys, reactions, replies, view counts),
story composer (photo/video/text, background colours, privacy: everyone/contacts/selected), delete own story; profiles with avatar, cover,
about, presence, account type; contact discovery and directory; add/remove contact; block/unblock; blocked-users list; report user or message.

**People and privacy** — directory + discover + search; public vs private accounts (private non-contacts show a limited profile and need a
message request); message requests (list, accept, reject — request text is never shown before accept); privacy settings (account type, who can
contact / see profile / see last seen, read receipts).

**Auth (mock)** — register with field validation and strength meter, login, 6-digit email OTP with resend cooldown, forgot/reset password,
change password, logout (confirm), sessions/devices with revoke and sign-out-others, account page, delete account (password confirm).

**Notifications** — message, group, call, missed call, request, story, system; category tabs; per-category preferences and preview toggle;
mark as read (bell press), dismiss one, clear all (confirm); browser permission + subscription UI (subscription is not faked).

**Settings** — edit profile (avatar/cover from local file), password, privacy, notifications, appearance (light/dark/system), language
(English/Bengali, 450+ keys, type-checked parity), storage and media preferences, devices, blocked users, account.

**Admin (demo, separate shell)** — overview with stats and weekly chart, users (search, details, restrict/suspend/restore), reports and review,
content moderation queue, feature flags, announcements, activity log.

**Platform** — responsive mobile + desktop layouts, skeletons, empty/error/offline states with retry, confirmation dialogs, toasts,
ErrorBoundary, PWA manifest + icons + offline app shell, SPA routing and headers for Cloudflare Pages.
