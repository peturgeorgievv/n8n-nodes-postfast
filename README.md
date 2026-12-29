# n8n-nodes-postfast

This is the official n8n node of PostFast, published by the company behind [postfa.st](https://postfa.st). PostFast is a comprehensive social media management and scheduling platform, and the node allows you to create, manage, and schedule posts across multiple social media channels directly from your n8n workflows.

**Node Name in n8n:** PostFast - Social Media Management

## Verified n8n Community Node

This is PostFast's official node and a [verified community node](https://docs.n8n.io/integrations/community-nodes/installation-and-management/install-verified-community-nodes): reviewed by n8n and installable directly from the nodes panel, including on n8n Cloud.

- **n8n Cloud**: search for "PostFast" in the nodes panel and install it from the **More from the community** section (instance owners can toggle verified community nodes in the Cloud Admin Panel)
- **Self-hosted**: **Settings** > **Community Nodes** > **Install** > `n8n-nodes-postfast`

Official workflow templates: [n8n.io/creators/peturgeorgievv](https://n8n.io/creators/peturgeorgievv)

## Features

- 🚀 **Multi-Platform Support**: 11 platforms — Facebook, Instagram, TikTok, Twitter/X, LinkedIn, YouTube, Threads, Pinterest, Bluesky, Telegram, Google Business Profile
- 💬 **Comments Inbox**: Read, reply, moderate (hide/unhide/delete), and triage comments from TikTok, Instagram, Facebook Pages, and Threads
- 📸 **Media Management**: Upload images and videos with pre-signed S3 URLs
- 📅 **Advanced Scheduling**: Schedule posts using UTC timestamps (ISO 8601 format)
- 🎯 **Platform-Specific Controls**: Reels, Stories, Shorts, Carousels, Drafts
- 🔍 **Smart Filtering**: Query posts by platform, status, account, post ID, and date range
- 📊 **Pagination Support**: Handle large datasets efficiently
- 🔐 **Secure Authentication**: API key-based authentication

## Installation

### In n8n (Recommended)

1. Go to **Settings** > **Community Nodes**
2. Search for `n8n-nodes-postfast`
3. Click **Install**

### Manual Installation

```bash
npm install n8n-nodes-postfast
```

## Authentication

To use this node, you'll need:

1. **PostFast API Key**:
   - Log in to your PostFast account
   - Navigate to Settings → API Keys
   - Create a new API key
   - Copy the key (you won't be able to see it again)

2. **Add Credentials in n8n**:
   - In n8n, go to Credentials
   - Create new "PostFast API" credentials
   - Enter your API key

## Resources & Operations

### 📁 File Resource

#### Get Upload URL
Generate pre-signed S3 URLs for uploading media files.

**Parameters:**
- **Content Type**: MIME type (image/jpeg, image/png, image/gif, image/webp, video/mp4, video/webm, video/mov, video/quicktime, application/pdf, application/msword, application/vnd.openxmlformats-officedocument.wordprocessingml.document, application/vnd.ms-powerpoint, application/vnd.openxmlformats-officedocument.presentationml.presentation, and caption files application/x-subrip (.srt) and text/vtt (.vtt))
- **Count**: Number of URLs to generate (1-8; video, document and caption types allow only 1 per request)

**Limits:**
- Max file size: 250 MB (video), 10 MB (image)
- Rate limit: 180 per minute, 180 per 5 minutes, 360 per hour, 1,260 per day

**Usage Example:**
1. Use this operation to get S3 upload URLs
2. Upload your files directly to S3 using the signed URLs
3. Use the returned `key` in your social posts: images and videos as media items, a caption file in YouTube Caption Key, a document in LinkedIn Attachment Key

---

### 💬 Inbox Resource

Comments on your posts across TikTok, Instagram, Facebook Pages, and Threads, in one inbox. Comments only (no DMs). An account's `inboxCapable` flag (from Social Account > Get Many) tells you whether comments can flow for it. Each conversation carries server-computed reply capability fields: `canReply`, `maxReplyLength`, `windowState`, `disabledReason`. Act on these instead of hardcoding platform rules.

#### Get Many Conversations
Query comment conversations with filters (platforms, accounts, statuses, unread only, assignee) and pagination.

**Rate limit:** 360 per minute, 900 per 5 minutes, 5,400 per hour, 54,000 per day

#### Get Conversation
Fetch one conversation by ID, including its reply capability fields.

**Rate limit:** 360 per minute, 900 per 5 minutes, 5,400 per hour, 54,000 per day

#### Get Many Items
List the comments and replies of a conversation (oldest first by default; set Order to Descending for newest first).

**Rate limit:** 360 per minute, 900 per 5 minutes, 5,400 per hour, 54,000 per day

#### Get Unread Count
Returns `{ "unreadCount": n }` for the workspace.

**Rate limit:** 360 per minute, 900 per 5 minutes, 5,400 per hour, 54,000 per day

#### Reply
Reply publicly to a comment. Per-platform length limits are enforced server-side — check the conversation's `maxReplyLength`. Supports an optional idempotency key for safe retries.

**Rate limit:** 180 per minute per workspace; per account 30 per minute, 360 per hour, 3,000 per day (HTTP 429 `inbox.accountReplyLimit` with Retry-After when an account is full). The account limit counts replies from every workspace the account is connected in. Other accounts keep working, so skip that account until then rather than stopping the run.

#### Send Private Reply
Instagram only: exactly one private reply per comment, within 7 days of the comment — it arrives as a direct message (may land in Message Requests).

**Rate limit:** 120 per minute, 180 per 5 minutes, 360 per hour, 1,800 per day

#### Set Item State
Hide, unhide, or delete a comment. **Delete removes the comment on the platform as well — it cannot be undone.**

**Rate limit:** 72 per minute, 180 per 5 minutes, 1,200 per hour, 12,000 per day

#### Mark Conversation Read
Mark a conversation as read (the web app does this automatically when a thread is opened).

**Rate limit:** 360 per minute, 900 per 5 minutes, 5,400 per hour, 54,000 per day

#### Set Conversation Status
Open, snooze, or close a conversation.

**Rate limit:** 360 per minute, 900 per 5 minutes, 3,600 per hour, 36,000 per day

#### Assign Conversation
Assign the conversation to a workspace user by ID.

**Rate limit:** 360 per minute, 900 per 5 minutes, 3,600 per hour, 36,000 per day

#### Unassign Conversation
Remove the assignee from a conversation.

**Rate limit:** shared with Assign Conversation

---

### 👥 Social Account Resource

#### Get Many
Retrieve all connected social media accounts for your workspace.

**Returns:**
- Account IDs (needed for posting)
- Platform types
- Account names and handles
- Connection status

**Rate limit:** 216 per minute, 540 per 5 minutes, 3,780 per hour, 37,800 per day

#### Get Pinterest Boards
Retrieve Pinterest boards for a connected Pinterest account. The Pinterest Board control lists these boards for you; to pass one by expression, use its `boardId`, not its `id`.

**Parameters:**
- **Social Media Account ID**: ID of the connected Pinterest account (from Get Many)

**Rate limit:** 72 per minute, 180 per 5 minutes, 990 per hour, 9,900 per day

#### Get YouTube Playlists
Retrieve YouTube playlists for a connected YouTube account. The YouTube Playlist control lists these playlists for you; to pass one by expression, use its `playlistId`, not its `id`.

**Parameters:**
- **Social Media Account ID**: ID of the connected YouTube account (from Get Many)

**Rate limit:** 72 per minute, 180 per 5 minutes, 990 per hour, 9,900 per day

#### Get GBP Locations
Retrieve the Google Business Profile locations of a connected GBP account. The GBP Location control lists them for you; to pass one by expression, use its `locationId` (`accounts/123/locations/456`), not its `id`.

**Parameters:**
- **Social Media Account ID**: ID of the connected Google Business Profile account (from Get Many)

**Rate limit:** 72 per minute, 180 per 5 minutes, 990 per hour, 9,900 per day

#### Get Follower History
Daily follower counts of a connected account.

**Parameters:**
- **Social Media Account ID**: ID of the account (from Get Many)
- **From Date / To Date** (optional): the range. It defaults to the 90 days before To Date (or now) and can span up to 365 days.

**Rate limit:** 72 per minute, 180 per 5 minutes, 2,160 per hour, 21,600 per day

#### Get TikTok Sounds
Trending sounds from TikTok's Commercial Music Library for a connected TikTok account. Use a sound's `musicSoundId` in the TikTok Music Sound ID control (and its name in TikTok Music Sound Name). If the API answers that the account needs a one-time reconnect, reconnect it in PostFast first.

**Parameters:**
- **Social Media Account ID**: ID of the connected TikTok account (from Get Many)
- **Filters** (optional): Country Code (two letters, default US), Date Range (1, 7, 30 or 90 days, default 7) and Genre

**Rate limit:** 72 per minute, 180 per 5 minutes, 110 per hour, 2,400 per day

#### Search Places
Search for a place to tag in a post. A returned `id` works as both Facebook Place ID and Instagram Location ID.

**Parameters:**
- **Query**: Place name or address (at least 2 characters)

**Rate limit:** 72 per minute, 180 per 5 minutes, 110 per hour, 2,400 per day

#### Generate Connect Link
Create a link that lets a client connect their own social accounts to your workspace, without a PostFast login. Returns `{ "connectUrl": "..." }`.

**Options:**
- **Expiry Days**: 1-30 (default 7)
- **Platforms**: Only offer these platforms; the link can't connect any other
- **Redirect URL**: Where the client goes when done, with `status`, `platform`, `accountId` and `externalId` on the query string (https, or http on localhost)
- **External ID**: Your own reference, passed back on the Redirect URL
- **Send Email** / **Email**: Also email the link to the client
- **Skip Connect Page**: Send the client straight to the platform's login (exactly one platform; not with Send Email)

**Rate limit:** 72 per minute, 180 per 5 minutes, 180 per hour, 2,400 per day

---

### 📝 Social Post Resource

#### Create Post
Create and schedule posts with platform-specific features.

**Core Parameters:**
- **Platform**: Facebook, Instagram, TikTok, Twitter/X, LinkedIn, YouTube, Threads, Pinterest, Bluesky, Telegram, Google Business Profile
- **Social Media Account**: Pick it from the list of connected accounts, or pass an ID from Social Account > Get Many by expression
- **Content**: Post text with emoji support
- **Scheduled At**: ISO 8601 datetime
- **Media Items**: Images and videos by their upload key, in UI fields or as a JSON array. A video can take a cover (Cover Image Key, or Cover Timestamp in milliseconds); Facebook link carousel cards take a caption, description and link
- **First Comment**: Automatic first comment posted ~10 seconds after publish. Supported on Instagram, Facebook, YouTube, Threads, X, and TikTok (a TikTok account may need a one-time reconnect); LinkedIn only for Community-Management-connected accounts.

**Platform-Specific Controls:**

Each platform's own text limit applies, and a post over it is refused with a message that says so. On X that is 280 characters, or 4,000 with X Premium.

**X (Twitter):**
- Retweet URL for retweeting without changes

**Facebook:**
- Content Types: Post, Reel, Story
- Reels collaborators
- Multi-image support
- Link carousels (Carousel Main Link, End Card; per-card caption, description and link)
- Place tag (an ID from Search Places) and target countries (up to 25), on feed posts
- AI content label (Reels and video Stories)

**Instagram:**
- Publish Types: Timeline, Story, Reel
- Grid posting option
- Collaborators
- Carousel support (up to 10 items)
- Trial reels (Manual or Performance Based)
- Location tag (an ID from Search Places)
- AI info label

**TikTok:**
- Privacy: Public, Mutual Friends, Follower of Creator, Only Me (deprecated: videos use the account-default privacy, photos default to public)
- Allow Comments/Duet/Stitch
- Draft mode
- Brand Organic / Brand Content flags
- Auto-add music, or a sound from Get TikTok Sounds (Music Sound ID)
- AI-generated content flag
- Title for photo posts (up to 90 characters)
- Carousel posts (2-35 images)

**YouTube:**
- Title, Privacy (Public, Private, Unlisted)
- Tags, Category ID
- Shorts support
- Made for Kids (COPPA) flag
- Altered or synthetic content flag
- Language (BCP-47) and captions (an uploaded .srt or .vtt file)
- Custom thumbnail (an uploaded image)
- Playlist (pick from the list, or a playlistId from Social Account > Get YouTube Playlists)

**LinkedIn:**
- Document attachments (PDF, DOC, DOCX, PPT, PPTX)
- Attachment title
- Mentions: write @Name in the content and give each Name its LinkedIn URN

**Pinterest:**
- Board (required to schedule; pick from the list, or a boardId from Social Account > Get Pinterest Boards)
- Destination link URL
- Content parsing: first line → title, remaining → description
- Carousel pins (2-5 static images)

**Threads:**
- Topic tag

**Google Business Profile:**
- Location (required to schedule; pick from the list, or a locationId from Social Account > Get GBP Locations)
- Post type: Standard, Event or Offer (Event and Offer need start and end dates)
- Call-to-action button (Book, Call, Learn More, Order, Shop, Sign Up) and its URL
- Event title, offer coupon code, redeem URL and terms

**Rate limit:** 180 per minute, 180 per 5 minutes, 360 per hour, 1,260 per day

#### Get Many Posts
Query and filter your scheduled posts with advanced options.

**Filter Options** (all filters combine):
- **Platforms**: Filter by one or more platforms
- **Statuses**: DRAFT, SCHEDULED, PUBLISHED, FAILED
- **Social Media Account IDs**: Comma-separated account UUIDs (max 100)
- **Post IDs**: Comma-separated post UUIDs (max 100)
- **Date Range**: From/To dates (ISO 8601)
- **Pagination**: Page-based navigation

**Return Options:**
- Return all results (auto-pagination)
- Limit results (1-50 per page)

**Response Includes:**
- Post content and media
- Scheduling information
- Publishing status
- Error messages (for failed posts)
- Platform-specific metadata

**Rate limit:** 216 per minute, 540 per 5 minutes, 2,160 per hour, 21,600 per day

#### Get Analytics
Fetch published posts with their latest performance metrics.

**Parameters:**
- **From Date / To Date**: Date range (ISO 8601), both required. Nodes added before 0.1.23 (node version 1) keep them under Filters.
- **Platforms**: Optional platform filter
- **Social Media Account IDs**: Optional comma-separated account UUIDs

One request returns at most 3,000 posts. Above that the API answers `400` ("More than 3000 published posts match these filters"). Narrow the date range or filter by platform or account.

**Rate limit:** 216 per minute, 540 per 5 minutes, 3,780 per hour, 37,800 per day

#### Delete Post
Delete a post in any status. This removes it from PostFast only; a published post stays live on the platform.

**Parameters:**
- **Post ID**: Unique identifier of the post

**Returns:** `{ "deleted": true }`, or `{ "deleted": false }` when no post with that ID exists in the workspace.

**Rate limit:** 72 per minute, 180 per 5 minutes, 600 per hour, 6,000 per day

#### Delete Many Posts
Delete up to 100 posts in one request, in any status. Like Delete, this removes them from PostFast only; published posts stay live on the platform.

**Parameters:**
- **Post IDs**: Comma-separated post UUIDs (1-100; blanks and duplicates are dropped)

**Returns:** `{ "deletedIds": [...], "notFoundIds": [...] }`. IDs that don't exist or belong to another workspace come back in `notFoundIds`.

**Rate limit:** 72 per minute, 180 per 5 minutes, 600 per hour, 6,000 per day. It has its own budget, separate from Delete, and one request covers up to 100 posts.

## Workflow Examples

### 1. Content Calendar Automation
```
Notion Database → PostFast (Create) → Multiple Platforms
```
Pull content from Notion and schedule across all platforms.

### 2. Media Processing Pipeline
```
Dropbox → Image Processing → PostFast (Get Upload URL) → S3 Upload → PostFast (Create)
```
Process images and videos before posting.

### 3. Failed Post Recovery
```
Schedule Trigger → PostFast (Get Many: status=FAILED) → Error Handler → Retry/Notify
```
Monitor and handle failed posts automatically.

### 4. Cross-Platform Campaign
```
RSS Feed → AI Content Generator → PostFast (Create: Multiple Platforms)
```
Generate and distribute content across all channels.

## Rate Limits

Limits are per endpoint and per workspace API key: every endpoint keeps its own counters, and there is no combined total across endpoints. Each endpoint is limited over four rolling windows: 1 minute, 5 minutes, 1 hour, and 24 hours.

**Defaults** (used for any window an endpoint doesn't set itself):
- 72 requests per minute
- 180 requests per 5 minutes
- 360 requests per hour
- 2,400 requests per day

**Per endpoint:**

| Operation | Endpoint | 1 min | 5 min | 1 hour | 24 hours |
|---|---|--:|--:|--:|--:|
| File: Get Upload URL | `POST /file/get-signed-upload-urls` | 180 | 180 | 360 | 1,260 |
| Inbox: Get Many Conversations, Get Conversation, Get Many Items, Get Unread Count, Mark Conversation Read | `GET /social-inbox/*`, `POST /social-inbox/conversations/:id/read` | 360 | 900 | 5,400 | 54,000 |
| Inbox: Reply | `POST /social-inbox/items/:id/reply` | 180 | none | none | none |
| Inbox: Reply, per connected account (across workspaces) | | 30 | none | 360 | 3,000 |
| Inbox: Send Private Reply | `POST /social-inbox/items/:id/private-reply` | 120 | 180 | 360 | 1,800 |
| Inbox: Set Item State | `POST /social-inbox/items/:id/state` | 72 | 180 | 1,200 | 12,000 |
| Inbox: Set Conversation Status, Assign Conversation, Unassign Conversation | `POST /social-inbox/conversations/:id/status`, `/assign` | 360 | 900 | 3,600 | 36,000 |
| Social Account: Get Many | `GET /social-media/my-social-accounts` | 216 | 540 | 3,780 | 37,800 |
| Social Account: Get Pinterest Boards, Get YouTube Playlists, Get GBP Locations | `GET /social-media/:id/pinterest-boards`, `/youtube-playlists`, `/gbp-locations` | 72 | 180 | 990 | 9,900 |
| Social Account: Get Follower History | `GET /social-media/:id/follower-history` | 72 | 180 | 2,160 | 21,600 |
| Social Account: Get TikTok Sounds | `GET /social-media/:id/tiktok-sounds` | 72 | 180 | 110 | 2,400 |
| Social Account: Search Places | `GET /social-media/search-places` | 72 | 180 | 110 | 2,400 |
| Social Account: Generate Connect Link | `POST /social-media/connect-link` | 72 | 180 | 180 | 2,400 |
| Social Post: Create | `POST /social-posts` | 180 | 180 | 360 | 1,260 |
| Social Post: Delete | `DELETE /social-posts/:id` | 72 | 180 | 600 | 6,000 |
| Social Post: Delete Many | `POST /social-posts/bulk-delete` | 72 | 180 | 600 | 6,000 |
| Social Post: Get Analytics | `GET /social-posts/analytics` | 216 | 540 | 3,780 | 37,800 |
| Social Post: Get Many | `GET /social-posts` | 216 | 540 | 2,160 | 21,600 |

When a limit is hit, the API answers `429 Too Many Requests` with a `Retry-After` header (seconds until you can retry). Requests sent while blocked still count against the limit, so wait out `Retry-After` instead of retrying in a loop.

## Error Handling

The node provides detailed error messages for common scenarios:

- `400`: Invalid parameters. The message carries the API's explanation (a validation error, a daily posting limit, the analytics cap)
- `401`: Invalid API key
- `404`: Resource not found (check IDs)
- `429`: Rate limit exceeded for that endpoint, or for one account's inbox replies (the message names the limit and when it frees up). See [Rate Limits](#rate-limits).

## Platform Requirements

- **Node.js**: v18.0.0 or higher
- **n8n**: v1.0.0 or higher
- **API Key**: PostFast workspace API key

## Advanced Features

### Batch Operations
Process multiple items in a single workflow execution for efficiency.

### Error Recovery
Built-in error handling with detailed messages for debugging.

### Pagination Handling
Automatic pagination when fetching all results.

### Media Validation
Automatic MIME type detection and size validation.

## Development

### Setup
```bash
git clone https://github.com/peturgeorgievv/n8n-nodes-postfast.git
cd n8n-nodes-postfast
npm install
```

### Testing
```bash
npm run dev     # Start development server
npm run build   # Build for production
npm run lint    # Check code quality
```

### Publishing
Releases are published by GitHub Actions on tag push (`.github/workflows/publish.yml`, npm trusted publishing with provenance). Never `npm publish` locally.

```bash
git tag 0.1.20
git push origin 0.1.20
```

## Support

- **Documentation**: [PostFast API Docs](https://api.postfa.st/docs)
- **Issues**: [GitHub Issues](https://github.com/peturgeorgievv/n8n-nodes-postfast/issues)
- **Community**: [n8n Community Forum](https://community.n8n.io)
- **Developer Support**: [me@peturgeorgievv.com](mailto:me@peturgeorgievv.com)

## License

[MIT](LICENSE)

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## Changelog

### v0.1.0
- Initial release with full PostFast API support
- Multi-platform posting capabilities
- Advanced filtering and pagination
- Media upload management
- Platform-specific controls for all major social networks