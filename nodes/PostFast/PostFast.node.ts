import {
	IExecuteFunctions,
	ILoadOptionsFunctions,
	INodeExecutionData,
	INodePropertyOptions,
	INodeType,
	INodeTypeDescription,
	NodeApiError,
	NodeConnectionTypes,
	NodeOperationError,
	IDataObject,
	IHttpRequestOptions,
	JsonObject,
} from 'n8n-workflow';

const BASE_URL = 'https://api.postfa.st';

const GENERIC_STATUS_TEXT = /^(Bad Request|Unauthorized|Forbidden|Not Found|Conflict|Unprocessable Entity|Too Many Requests|Internal Server Error)$/i;

// Comma-separated values (or an array from an expression) -> unique, trimmed, non-empty.
// The API answers 400 for an empty entry, e.g. from a trailing comma.
function splitList(value: unknown): string[] {
	const parts = Array.isArray(value) ? value : String(value ?? '').split(',');
	return [...new Set(parts.map((s) => String(s).trim()).filter((s) => s))];
}

// An expression can return a Date or a Luxon DateTime, which would not survive the query string.
// Strings (the date picker's value included) go out as they are.
function toIsoDate(value: unknown): string {
	if (value instanceof Date) {
		return value.toISOString();
	}
	if (value && typeof (value as { toISO?: unknown }).toISO === 'function') {
		return (value as { toISO: () => string }).toISO();
	}
	return String(value ?? '');
}

const PLATFORM_NAMES: Record<string, string> = {
	BLUESKY: 'Bluesky',
	FACEBOOK: 'Facebook',
	GOOGLE_BUSINESS_PROFILE: 'Google Business Profile',
	INSTAGRAM: 'Instagram',
	LINKEDIN: 'LinkedIn',
	PINTEREST: 'Pinterest',
	TELEGRAM: 'Telegram',
	THREADS: 'Threads',
	TIKTOK: 'TikTok',
	X: 'Twitter/X',
	YOUTUBE: 'YouTube',
};

// TikTokSoundGenre in the backend: the values are TikTok's own strings
const TIKTOK_SOUND_GENRES: INodePropertyOptions[] = [
	{ name: '8 Bit', value: '8_BIT' },
	{ name: 'A Cappella', value: 'A_CAPPELLA' },
	{ name: 'Afro-Pop', value: 'AFRO-POP' },
	{ name: 'All', value: 'ALL' },
	{ name: 'Alternative Hip Hop', value: 'ALTERNATIVE_HIP_HOP' },
	{ name: 'Alternative Rock', value: 'ALTERNATIVE_ROCK' },
	{ name: 'Alternative/Indie', value: 'ALTERNATIVE/INDIE' },
	{ name: 'Ambient', value: 'AMBIENT' },
	{ name: 'Arabic Pop', value: 'ARABIC_POP' },
	{ name: 'Bass House', value: 'BASS_HOUSE' },
	{ name: 'BGM', value: 'BGM' },
	{ name: 'Blues', value: 'BLUES' },
	{ name: 'Boombap', value: 'BOOMBAP' },
	{ name: 'Bossa Nova', value: 'BOSSA_NOVA' },
	{ name: 'Brazilian Funk Style', value: 'BRAZILIAN_FUNK_STYLE' },
	{ name: 'Buddhist Music', value: 'BUDDHIST_MUSIC' },
	{ name: 'Cantopop', value: 'CANTOPOP' },
	{ name: 'Celtic Pop', value: 'CELTIC_POP' },
	{ name: 'Chamber Music', value: 'CHAMBER_MUSIC' },
	{ name: 'Childhood', value: 'CHILDHOOD' },
	{ name: 'Chill Beats', value: 'CHILL_BEATS' },
	{ name: 'Chillout', value: 'CHILLOUT' },
	{ name: 'Chinese Folk', value: 'CHINESE_FOLK' },
	{ name: 'Chinese Opera', value: 'CHINESE_OPERA' },
	{ name: 'Chinese Pop', value: 'CHINESE_POP' },
	{ name: 'Chinese Style', value: 'CHINESE_STYLE' },
	{ name: 'Chinese Tradition', value: 'CHINESE_TRADITION' },
	{ name: 'Chinoiserie Electronic', value: 'CHINOISERIE_ELECTRONIC' },
	{ name: 'Chinoiserie Rap', value: 'CHINOISERIE_RAP' },
	{ name: 'Christian Music', value: 'CHRISTIAN_MUSIC' },
	{ name: 'Classical', value: 'CLASSICAL' },
	{ name: 'Contemporary R&B', value: 'CONTEMPORARY_R&B' },
	{ name: 'Country', value: 'COUNTRY' },
	{ name: 'Country Pop', value: 'COUNTRY_POP' },
	{ name: 'Dance Pop', value: 'DANCE_POP' },
	{ name: 'Devotional', value: 'DEVOTIONAL' },
	{ name: 'Disco', value: 'DISCO' },
	{ name: 'DJ', value: 'DJ' },
	{ name: 'Drum&Bass', value: 'DRUM&BASS' },
	{ name: 'Dubstep', value: 'DUBSTEP' },
	{ name: 'Easy Listening', value: 'EASY_LISTENING' },
	{ name: 'EDM', value: 'EDM' },
	{ name: 'EDM Trap', value: 'EDM_TRAP' },
	{ name: 'Electro Pop', value: 'ELECTRO_POP' },
	{ name: 'Electronic', value: 'ELECTRONIC' },
	{ name: 'Epic', value: 'EPIC' },
	{ name: 'Experimental', value: 'EXPERIMENTAL' },
	{ name: 'Folk', value: 'FOLK' },
	{ name: 'Folk Pop', value: 'FOLK_POP' },
	{ name: 'Funk', value: 'FUNK' },
	{ name: 'Future Bass', value: 'FUTURE_BASS' },
	{ name: 'Gospel', value: 'GOSPEL' },
	{ name: 'Gufeng Music', value: 'GUFENG_MUSIC' },
	{ name: 'Hard Rock', value: 'HARD_ROCK' },
	{ name: 'Hip Hop/Rap', value: 'HIP_HOP/RAP' },
	{ name: 'Hip House', value: 'HIP_HOUSE' },
	{ name: 'Holiday Music', value: 'HOLIDAY_MUSIC' },
	{ name: 'House', value: 'HOUSE' },
	{ name: 'Indian Pop', value: 'INDIAN_POP' },
	{ name: 'Indie Folk', value: 'INDIE_FOLK' },
	{ name: 'Indie Pop', value: 'INDIE_POP' },
	{ name: 'Indie Rock', value: 'INDIE_ROCK' },
	{ name: 'Instrumental Hip Hop', value: 'INSTRUMENTAL_HIP_HOP' },
	{ name: 'Instrumental Rock', value: 'INSTRUMENTAL_ROCK' },
	{ name: 'Irish Folk', value: 'IRISH_FOLK' },
	{ name: 'J-Pop', value: 'J-POP' },
	{ name: 'J-Rock', value: 'J_ROCK' },
	{ name: 'Japanese Traditional Music', value: 'JAPANESE_TRADITIONAL_MUSIC' },
	{ name: 'Jazz', value: 'JAZZ' },
	{ name: 'Jazz Fusion', value: 'JAZZ_FUSION' },
	{ name: 'Jazz Hip Hop', value: 'JAZZ_HIP_HOP' },
	{ name: 'Jazz Pop', value: 'JAZZ_POP' },
	{ name: 'K-Pop', value: 'K-POP' },
	{ name: 'Latin', value: 'LATIN' },
	{ name: 'Latin Pop', value: 'LATIN_POP' },
	{ name: 'Lo-Fi', value: 'LO-FI' },
	{ name: 'MC', value: 'MC' },
	{ name: 'Metal', value: 'METAL' },
	{ name: 'New Age', value: 'NEW_AGE' },
	{ name: 'Noise', value: 'NOISE' },
	{ name: 'Old School', value: 'OLD_SCHOOL' },
	{ name: 'Others', value: 'OTHERS' },
	{ name: 'Pop', value: 'POP' },
	{ name: 'Pop Rap', value: 'POP_RAP' },
	{ name: 'Pop Rock', value: 'POP_ROCK' },
	{ name: 'Pop Soul', value: 'POP_SOUL' },
	{ name: 'Psychedelic Rock', value: 'PSYCHEDELIC_ROCK' },
	{ name: 'Punk', value: 'PUNK' },
	{ name: 'R&B/Rap', value: 'R&B_RAP' },
	{ name: 'R&B/Soul', value: 'R&B/SOUL' },
	{ name: 'Reggae', value: 'REGGAE' },
	{ name: 'Reggaeton', value: 'REGGAETON' },
	{ name: 'Rock', value: 'ROCK' },
	{ name: 'Russian Pop', value: 'RUSSIAN_POP' },
	{ name: 'Sertanejo', value: 'SERTANEJO' },
	{ name: 'Son Cubano', value: 'SON_CUBANO' },
	{ name: 'Soul', value: 'SOUL' },
	{ name: 'Soundtrack', value: 'SOUNDTRACK' },
	{ name: 'Symphony', value: 'SYMPHONY' },
	{ name: 'Synth Pop', value: 'SYNTH_POP' },
	{ name: 'Tango', value: 'TANGO' },
	{ name: 'Techno', value: 'TECHNO' },
	{ name: 'Teen Pop', value: 'TEEN_POP' },
	{ name: 'Traditional Chinese Folk', value: 'TRADITIONAL_CHINESE_FOLK' },
	{ name: 'Trance', value: 'TRANCE' },
	{ name: 'Trap Rap', value: 'TRAP_RAP' },
	{ name: 'Trip Hop', value: 'TRIP_HOP' },
	{ name: 'Tropical House', value: 'TROPICAL_HOUSE' },
	{ name: 'Turkish Pop', value: 'TURKISH_POP' },
	{ name: 'World Music', value: 'WORLD_MUSIC' },
];

function accountName(account: IDataObject): string {
	return String(account.displayName || account.platformUsername || account.id);
}

async function getAccounts(this: ILoadOptionsFunctions): Promise<IDataObject[]> {
	return (await this.helpers.httpRequestWithAuthentication.call(this, 'postFastApi', {
		method: 'GET',
		url: `${BASE_URL}/social-media/my-social-accounts`,
		json: true,
	})) as IDataObject[];
}

// Controls apply to every post in the batch, so a board, playlist or location list can't follow one
// post's account: list the items of every account on the platform instead, labelled by account.
async function getItemsAcrossAccounts(
	this: ILoadOptionsFunctions,
	platform: string,
	path: string,
	toOption: (item: IDataObject) => INodePropertyOptions,
): Promise<INodePropertyOptions[]> {
	const accounts = (await getAccounts.call(this)).filter((account) => account.platform === platform);
	const lists = await Promise.all(
		accounts.map(async (account) => {
			const items = (await this.helpers.httpRequestWithAuthentication.call(this, 'postFastApi', {
				method: 'GET',
				url: `${BASE_URL}/social-media/${account.id}/${path}`,
				json: true,
			})) as IDataObject[];
			return items.map((item) => {
				const option = toOption(item);
				return { ...option, name: `${option.name} (${accountName(account)})` };
			});
		}),
	);
	return lists.flat().sort((a, b) => a.name.localeCompare(b.name));
}

export class PostFast implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'PostFast - Social Media Management',
		name: 'postFast',
		icon: {
			light: 'file:postfast.svg',
			dark: 'file:postfast.dark.svg',
		},
		group: ['transform'],
		// 1.1: Get Analytics asks for From Date and To Date as required fields (1 keeps them in Filters)
		version: [1, 1.1],
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description: 'Schedule and manage social media posts across Facebook, Instagram, TikTok, Twitter/X, LinkedIn, YouTube, Threads, Pinterest, Bluesky, Telegram, and Google Business Profile',
		defaults: {
			name: 'PostFast - Social Media',
		},
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'postFastApi',
				required: true,
			},
		],
		properties: [
			// Resource
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'File',
						value: 'file',
						description: 'Manage file uploads',
					},
					{
						name: 'Inbox',
						value: 'inbox',
						description: 'Manage the social comments inbox (comments on your posts across TikTok, Instagram, Facebook Pages, and Threads)',
					},
					{
						name: 'Social Account',
						value: 'socialAccount',
						description: 'Manage social media accounts',
					},
					{
						name: 'Social Post',
						value: 'socialPost',
						description: 'Create and manage social media posts',
					},
				],
				default: 'socialPost',
			},

			// File Operations
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: {
					show: {
						resource: ['file'],
					},
				},
				options: [
					{
						name: 'Get Upload URL',
						value: 'getUploadUrl',
						description: 'Generate pre-signed URLs for uploading media files',
						action: 'Get upload URL',
					},
				],
				default: 'getUploadUrl',
			},

			// Inbox Operations
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: {
					show: {
						resource: ['inbox'],
					},
				},
				options: [
					{
						name: 'Assign Conversation',
						value: 'assignConversation',
						description: 'Assign a conversation to a workspace member',
						action: 'Assign a conversation',
					},
					{
						name: 'Get Conversation',
						value: 'getConversation',
						description: 'Get one conversation including its reply capability (canReply, maxReplyLength, windowState, disabledReason)',
						action: 'Get a conversation',
					},
					{
						name: 'Get Many Conversations',
						value: 'getManyConversations',
						description: 'Get many comment conversations across connected accounts',
						action: 'Get many conversations',
					},
					{
						name: 'Get Many Items',
						value: 'getManyItems',
						description: 'Get the comments and replies of a conversation',
						action: 'Get many conversation items',
					},
					{
						name: 'Get Unread Count',
						value: 'getUnreadCount',
						description: 'Get the workspace unread conversation count',
						action: 'Get unread count',
					},
					{
						name: 'Mark Conversation Read',
						value: 'markConversationRead',
						description: 'Mark a conversation as read',
						action: 'Mark a conversation read',
					},
					{
						name: 'Reply',
						value: 'reply',
						description: 'Reply publicly to a comment',
						action: 'Reply to a comment',
					},
					{
						name: 'Send Private Reply',
						value: 'sendPrivateReply',
						description: 'Send an Instagram private reply to a comment (arrives as a direct message)',
						action: 'Send a private reply',
					},
					{
						name: 'Set Conversation Status',
						value: 'setConversationStatus',
						description: 'Open, snooze, or close a conversation',
						action: 'Set conversation status',
					},
					{
						name: 'Set Item State',
						value: 'setItemState',
						description: 'Hide, unhide, or delete a comment. Delete removes it on the platform — irreversible.',
						action: 'Set item state',
					},
					{
						name: 'Unassign Conversation',
						value: 'unassignConversation',
						description: 'Remove the assignee from a conversation',
						action: 'Unassign a conversation',
					},
				],
				default: 'getManyConversations',
			},

			// Social Account Operations
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: {
					show: {
						resource: ['socialAccount'],
					},
				},
				options: [
					{
						name: 'Generate Connect Link',
						value: 'generateConnectLink',
						description: 'Generate a link that lets a client connect their social accounts to this workspace',
						action: 'Generate a connect link',
					},
					{
						name: 'Get Follower History',
						value: 'getFollowerHistory',
						description: 'Get daily follower counts for a connected account',
						action: 'Get follower history',
					},
					{
						name: 'Get GBP Locations',
						value: 'getGbpLocations',
						description: "Get Google Business Profile locations for a connected account (GBP Location takes a location's locationId, not its ID)",
						action: 'Get many locations',
					},
					{
						name: 'Get Many',
						value: 'getAll',
						description: 'Get many connected social media accounts',
						action: 'Get many social accounts',
					},
					{
						name: 'Get Pinterest Boards',
						value: 'getPinterestBoards',
						description: "Get Pinterest boards for a connected account (Pinterest Board takes a board's boardId, not its ID)",
						action: 'Get many boards',
					},
					{
						name: 'Get TikTok Sounds',
						value: 'getTiktokSounds',
						description: 'Get trending Commercial Music Library sounds for a connected TikTok account',
						action: 'Get many sounds',
					},
					{
						name: 'Get YouTube Playlists',
						value: 'getYoutubePlaylists',
						description: "Get YouTube playlists for a connected account (YouTube Playlist takes a playlist's playlistId, not its ID)",
						action: 'Get many playlists',
					},
					{
						name: 'Search Places',
						value: 'searchPlaces',
						description: 'Search for a place to tag in Facebook and Instagram posts',
						action: 'Search places',
					},
				],
				default: 'getAll',
			},

			// Social Post Operations
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: {
					show: {
						resource: ['socialPost'],
					},
				},
				options: [
					{
						name: 'Create',
						value: 'create',
						description: 'Create and schedule one or more social media posts',
						action: 'Create social posts',
					},
					{
						name: 'Delete',
						value: 'delete',
						description: 'Delete a post (any status). Removes it from PostFast only; a published post stays live on the platform.',
						action: 'Delete social post',
					},
					{
						name: 'Delete Many',
						value: 'deleteMany',
						description: 'Delete up to 100 posts in one request (any status). Removes them from PostFast only; published posts stay live on the platform.',
						action: 'Delete many social posts',
					},
					{
						name: 'Get Analytics',
						value: 'getAnalytics',
						description: 'Fetch published posts with their latest performance metrics',
						action: 'Get analytics',
					},
					{
						name: 'Get Many',
						value: 'getMany',
						description: 'Query and paginate social posts',
						action: 'Get many social posts',
					},
				],
				default: 'create',
			},

			// ===========================
			// File: Get Upload URL
			// ===========================
			{
				displayName: 'Content Type',
				name: 'contentType',
				type: 'options',
				required: true,
				displayOptions: {
					show: {
						resource: ['file'],
						operation: ['getUploadUrl'],
					},
				},
				options: [
					{
						name: 'Caption (SRT)',
						value: 'application/x-subrip',
					},
					{
						name: 'Caption (WebVTT)',
						value: 'text/vtt',
					},
					{
						name: 'Document (PDF)',
						value: 'application/pdf',
					},
					{
						name: 'Document (PowerPoint PPTX)',
						value: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
					},
					{
						name: 'Document (PowerPoint)',
						value: 'application/vnd.ms-powerpoint',
					},
					{
						name: 'Document (Word DOCX)',
						value: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
					},
					{
						name: 'Document (Word)',
						value: 'application/msword',
					},
					{
						name: 'Image (GIF)',
						value: 'image/gif',
					},
					{
						name: 'Image (JPEG)',
						value: 'image/jpeg',
					},
					{
						name: 'Image (PNG)',
						value: 'image/png',
					},
					{
						name: 'Image (WebP)',
						value: 'image/webp',
					},
					{
						name: 'Video (MOV)',
						value: 'video/mov',
					},
					{
						name: 'Video (MP4)',
						value: 'video/mp4',
					},
					{
						name: 'Video (QuickTime)',
						value: 'video/quicktime',
					},
					{
						name: 'Video (WebM)',
						value: 'video/webm',
					},
				],
				default: 'image/jpeg',
				description: "MIME type of the file to upload. A caption file's key goes in YouTube Caption Key and a document's in LinkedIn Attachment Key, never in media items.",
			},
			{
				displayName: 'Count',
				name: 'count',
				type: 'number',
				required: true,
				default: 1,
				typeOptions: {
					minValue: 1,
					maxValue: 8,
				},
				displayOptions: {
					show: {
						resource: ['file'],
						operation: ['getUploadUrl'],
					},
				},
				description: 'Number of upload URLs to generate (max 8). Video, document and caption files take a count of 1; otherwise the API answers 400 file.singleUrlOnly.',
			},

			// ===========================
			// Inbox: shared IDs
			// ===========================
			{
				displayName: 'Conversation ID',
				name: 'conversationId',
				type: 'string',
				required: true,
				displayOptions: {
					show: {
						resource: ['inbox'],
						operation: [
							'assignConversation',
							'getConversation',
							'getManyItems',
							'markConversationRead',
							'setConversationStatus',
							'unassignConversation',
						],
					},
				},
				default: '',
				description: 'ID of the inbox conversation (get from Inbox > Get Many Conversations)',
				placeholder: '550e8400-e29b-41d4-a716-446655440001',
			},
			{
				displayName: 'Item ID',
				name: 'itemId',
				type: 'string',
				required: true,
				displayOptions: {
					show: {
						resource: ['inbox'],
						operation: ['reply', 'sendPrivateReply', 'setItemState'],
					},
				},
				default: '',
				description: 'ID of the inbox item (comment) — get from Inbox > Get Many Items',
				placeholder: '550e8400-e29b-41d4-a716-446655440001',
			},

			// ===========================
			// Inbox: Get Many Conversations
			// ===========================
			{
				displayName: 'Return All',
				name: 'returnAll',
				type: 'boolean',
				displayOptions: {
					show: {
						resource: ['inbox'],
						operation: ['getManyConversations'],
					},
				},
				default: false,
				description: 'Whether to return all results or only up to a given limit',
			},
			{
				displayName: 'Limit',
				name: 'limit',
				type: 'number',
				displayOptions: {
					show: {
						resource: ['inbox'],
						operation: ['getManyConversations'],
						returnAll: [false],
					},
				},
				typeOptions: {
					minValue: 1,
					maxValue: 50,
				},
				default: 50,
				description: 'Max number of results to return',
			},
			{
				displayName: 'Filters',
				name: 'conversationFilters',
				type: 'collection',
				placeholder: 'Add Filter',
				default: {},
				displayOptions: {
					show: {
						resource: ['inbox'],
						operation: ['getManyConversations'],
					},
				},
				options: [
					{
						displayName: 'Assigned To User ID',
						name: 'assignedToUserId',
						type: 'string',
						default: '',
						description: 'Only conversations assigned to this workspace user ID',
					},
					{
						displayName: 'Page',
						name: 'page',
						type: 'number',
						default: 0,
						description: 'Page number for pagination (0-based)',
					},
					{
						displayName: 'Platforms',
						name: 'platforms',
						type: 'multiOptions',
						options: [
							{
								name: 'Facebook',
								value: 'FACEBOOK',
							},
							{
								name: 'Instagram',
								value: 'INSTAGRAM',
							},
							{
								name: 'Threads',
								value: 'THREADS',
							},
							{
								name: 'TikTok',
								value: 'TIKTOK',
							},
						],
						default: [],
						description: 'Filter by platform. The inbox covers comments on TikTok, Instagram, Facebook Pages, and Threads.',
					},
					{
						displayName: 'Social Media Account IDs',
						name: 'socialMediaIds',
						type: 'string',
						default: '',
						description: 'Comma-separated UUIDs to filter by specific connected accounts',
						placeholder: '550e8400-e29b-41d4-a716-446655440001,550e8400-e29b-41d4-a716-446655440002',
					},
					{
						displayName: 'Statuses',
						name: 'statuses',
						type: 'multiOptions',
						options: [
							{
								name: 'Closed',
								value: 'CLOSED',
							},
							{
								name: 'Open',
								value: 'OPEN',
							},
							{
								name: 'Snoozed',
								value: 'SNOOZED',
							},
						],
						default: [],
						description: 'Filter by conversation status',
					},
					{
						displayName: 'Unread Only',
						name: 'unreadOnly',
						type: 'boolean',
						default: false,
						description: 'Whether to return only conversations with unread items',
					},
				],
			},

			// ===========================
			// Inbox: Get Many Items
			// ===========================
			{
				displayName: 'Return All',
				name: 'returnAll',
				type: 'boolean',
				displayOptions: {
					show: {
						resource: ['inbox'],
						operation: ['getManyItems'],
					},
				},
				default: false,
				description: 'Whether to return all results or only up to a given limit',
			},
			{
				displayName: 'Limit',
				name: 'limit',
				type: 'number',
				displayOptions: {
					show: {
						resource: ['inbox'],
						operation: ['getManyItems'],
						returnAll: [false],
					},
				},
				typeOptions: {
					minValue: 1,
					maxValue: 50,
				},
				default: 50,
				description: 'Max number of results to return',
			},
			{
				displayName: 'Options',
				name: 'itemOptions',
				type: 'collection',
				placeholder: 'Add Option',
				default: {},
				displayOptions: {
					show: {
						resource: ['inbox'],
						operation: ['getManyItems'],
					},
				},
				options: [
					{
						displayName: 'Order',
						name: 'order',
						type: 'options',
						options: [
							{
								name: 'Ascending',
								value: 'ASC',
								description: 'Oldest first (server default)',
							},
							{
								name: 'Descending',
								value: 'DESC',
								description: 'Newest first',
							},
						],
						default: 'ASC',
						description: 'Sort order by the time the comment was created on the platform',
					},
					{
						displayName: 'Page',
						name: 'page',
						type: 'number',
						default: 0,
						description: 'Page number for pagination (0-based)',
					},
				],
			},

			// ===========================
			// Inbox: Reply / Send Private Reply
			// ===========================
			{
				displayName: 'Text',
				name: 'text',
				type: 'string',
				required: true,
				typeOptions: {
					rows: 3,
				},
				displayOptions: {
					show: {
						resource: ['inbox'],
						operation: ['reply', 'sendPrivateReply'],
					},
				},
				default: '',
				description: 'The reply text. Check the conversation first: reply only when canReply is true and keep within its maxReplyLength — the per-platform limit is computed and enforced server-side (disabledReason says why replying is unavailable).',
			},
			{
				displayName: 'Options',
				name: 'replyOptions',
				type: 'collection',
				placeholder: 'Add Option',
				default: {},
				displayOptions: {
					show: {
						resource: ['inbox'],
						operation: ['reply', 'sendPrivateReply'],
					},
				},
				options: [
					{
						displayName: 'Idempotency Key',
						name: 'idempotencyKey',
						type: 'string',
						default: '',
						description: 'Client-supplied key that makes retries safe — resending with the same key returns the original reply instead of posting twice',
					},
				],
			},

			// ===========================
			// Inbox: Set Item State
			// ===========================
			{
				displayName: 'Action',
				name: 'stateAction',
				type: 'options',
				required: true,
				displayOptions: {
					show: {
						resource: ['inbox'],
						operation: ['setItemState'],
					},
				},
				options: [
					{
						name: 'Delete',
						value: 'DELETE',
						description: 'Removes the comment on the platform as well — this cannot be undone',
					},
					{
						name: 'Hide',
						value: 'HIDE',
						description: 'Hide the comment on the platform',
					},
					{
						name: 'Unhide',
						value: 'UNHIDE',
						description: 'Make a hidden comment visible again',
					},
				],
				default: 'HIDE',
				description: 'Moderation action to apply to the comment',
			},

			// ===========================
			// Inbox: Set Conversation Status
			// ===========================
			{
				displayName: 'Status',
				name: 'status',
				type: 'options',
				required: true,
				displayOptions: {
					show: {
						resource: ['inbox'],
						operation: ['setConversationStatus'],
					},
				},
				options: [
					{
						name: 'Closed',
						value: 'CLOSED',
					},
					{
						name: 'Open',
						value: 'OPEN',
					},
					{
						name: 'Snoozed',
						value: 'SNOOZED',
					},
				],
				default: 'CLOSED',
				description: 'New status for the conversation (Open reopens it)',
			},

			// ===========================
			// Inbox: Assign Conversation
			// ===========================
			{
				displayName: 'Assignee User ID',
				name: 'assigneeUserId',
				type: 'string',
				required: true,
				displayOptions: {
					show: {
						resource: ['inbox'],
						operation: ['assignConversation'],
					},
				},
				default: '',
				description: 'ID of the workspace user to assign the conversation to. To remove the assignee, use Unassign Conversation.',
			},

			// ===========================
			// Social Account: Get Pinterest Boards
			// ===========================
			{
				displayName: 'Social Media Account ID',
				name: 'socialMediaId',
				type: 'string',
				required: true,
				displayOptions: {
					show: {
						resource: ['socialAccount'],
						operation: ['getPinterestBoards'],
					},
				},
				default: '',
				description: 'ID of the connected Pinterest account (get from Social Account > Get Many)',
				placeholder: '550e8400-e29b-41d4-a716-446655440001',
			},

			// ===========================
			// Social Account: Get YouTube Playlists
			// ===========================
			{
				displayName: 'Social Media Account ID',
				name: 'socialMediaId',
				type: 'string',
				required: true,
				displayOptions: {
					show: {
						resource: ['socialAccount'],
						operation: ['getYoutubePlaylists'],
					},
				},
				default: '',
				description: 'ID of the connected YouTube account (get from Social Account > Get Many)',
				placeholder: '550e8400-e29b-41d4-a716-446655440001',
			},

			// ===========================
			// Social Account: Get GBP Locations
			// ===========================
			{
				displayName: 'Social Media Account ID',
				name: 'socialMediaId',
				type: 'string',
				required: true,
				displayOptions: {
					show: {
						resource: ['socialAccount'],
						operation: ['getGbpLocations'],
					},
				},
				default: '',
				description: 'ID of the connected Google Business Profile account (get from Social Account > Get Many)',
				placeholder: '550e8400-e29b-41d4-a716-446655440001',
			},

			// ===========================
			// Social Account: Get Follower History
			// ===========================
			{
				displayName: 'Social Media Account ID',
				name: 'socialMediaId',
				type: 'string',
				required: true,
				displayOptions: {
					show: {
						resource: ['socialAccount'],
						operation: ['getFollowerHistory'],
					},
				},
				default: '',
				description: 'ID of the connected account (get from Social Account > Get Many)',
				placeholder: '550e8400-e29b-41d4-a716-446655440001',
			},
			{
				displayName: 'Filters',
				name: 'followerHistoryFilters',
				type: 'collection',
				placeholder: 'Add Filter',
				default: {},
				displayOptions: {
					show: {
						resource: ['socialAccount'],
						operation: ['getFollowerHistory'],
					},
				},
				options: [
					{
						displayName: 'From Date',
						name: 'from',
						type: 'dateTime',
						default: '',
						description: 'Start of the range (ISO 8601). Defaults to 90 days before the end; the range is capped at 365 days.',
					},
					{
						displayName: 'To Date',
						name: 'to',
						type: 'dateTime',
						default: '',
						description: 'End of the range (ISO 8601). Defaults to now.',
					},
				],
			},

			// ===========================
			// Social Account: Get TikTok Sounds
			// ===========================
			{
				displayName: 'Social Media Account ID',
				name: 'socialMediaId',
				type: 'string',
				required: true,
				displayOptions: {
					show: {
						resource: ['socialAccount'],
						operation: ['getTiktokSounds'],
					},
				},
				default: '',
				description: 'ID of the connected TikTok account (get from Social Account > Get Many). If the API answers that the account needs a one-time reconnect, reconnect it in PostFast first.',
				placeholder: '550e8400-e29b-41d4-a716-446655440001',
			},
			{
				displayName: 'Filters',
				name: 'tiktokSoundFilters',
				type: 'collection',
				placeholder: 'Add Filter',
				default: {},
				displayOptions: {
					show: {
						resource: ['socialAccount'],
						operation: ['getTiktokSounds'],
					},
				},
				options: [
					{
						displayName: 'Country Code',
						name: 'countryCode',
						type: 'string',
						default: 'US',
						description: 'Two-letter country code to list trending sounds for. An unknown code returns an empty list.',
						placeholder: 'US',
					},
					{
						displayName: 'Date Range',
						name: 'dateRange',
						type: 'options',
						options: [
							{
								name: '1 Day',
								value: '1DAY',
							},
							{
								name: '7 Days',
								value: '7DAY',
							},
							{
								name: '30 Days',
								value: '30DAY',
							},
							{
								name: '90 Days',
								value: '90DAY',
							},
						],
						default: '7DAY',
						description: 'How far back trending is measured',
					},
					{
						displayName: 'Genre',
						name: 'genre',
						type: 'options',
						options: TIKTOK_SOUND_GENRES,
						default: 'ALL',
						description: 'Only list sounds of this genre',
					},
				],
			},

			// ===========================
			// Social Account: Search Places
			// ===========================
			{
				displayName: 'Query',
				name: 'query',
				type: 'string',
				required: true,
				displayOptions: {
					show: {
						resource: ['socialAccount'],
						operation: ['searchPlaces'],
					},
				},
				default: '',
				description: 'Place name or address to search for (at least 2 characters). A returned ID works as both Facebook Place ID and Instagram Location ID.',
				placeholder: 'Eiffel Tower',
			},

			// ===========================
			// Social Account: Generate Connect Link
			// ===========================
			{
				displayName: 'Options',
				name: 'connectLinkOptions',
				type: 'collection',
				placeholder: 'Add Option',
				default: {},
				displayOptions: {
					show: {
						resource: ['socialAccount'],
						operation: ['generateConnectLink'],
					},
				},
				options: [
					{
						displayName: 'Email',
						name: 'email',
						type: 'string',
						placeholder: 'name@email.com',
						default: '',
						displayOptions: {
							show: {
								sendEmail: [true],
							},
						},
						description: 'Who to email the link to. Required when Send Email is on.',
					},
					{
						displayName: 'Expiry Days',
						name: 'expiryDays',
						type: 'number',
						typeOptions: {
							minValue: 1,
							maxValue: 30,
						},
						default: 7,
						description: 'Days until the link expires (1-30)',
					},
					{
						displayName: 'External ID',
						name: 'externalId',
						type: 'string',
						default: '',
						description: 'Your own reference for this link, passed back unchanged on the Redirect URL. Up to 128 characters: letters, digits and - . _ ~ : @.',
					},
					{
						displayName: 'Platforms',
						name: 'platforms',
						type: 'multiOptions',
						options: [
							{
								name: 'Bluesky',
								value: 'BLUESKY',
							},
							{
								name: 'Facebook',
								value: 'FACEBOOK',
							},
							{
								name: 'Google Business Profile',
								value: 'GOOGLE_BUSINESS_PROFILE',
							},
							{
								name: 'Instagram',
								value: 'INSTAGRAM',
							},
							{
								name: 'LinkedIn',
								value: 'LINKEDIN',
							},
							{
								name: 'Pinterest',
								value: 'PINTEREST',
							},
							{
								name: 'Telegram',
								value: 'TELEGRAM',
							},
							{
								name: 'Threads',
								value: 'THREADS',
							},
							{
								name: 'TikTok',
								value: 'TIKTOK',
							},
							{
								name: 'Twitter/X',
								value: 'X',
							},
							{
								name: 'YouTube',
								value: 'YOUTUBE',
							},
						],
						default: [],
						description: 'Only let the link connect these platforms. Leave empty to offer all of them. The API enforces it, so the link cannot connect any other platform.',
					},
					{
						displayName: 'Redirect URL',
						name: 'redirectUrl',
						type: 'string',
						default: '',
						description: 'Where the connect page offers to send the client once they finish, with status, platform, accountId and externalId on the query string, plus accountIds (every account connected, comma-separated) after a Facebook or LinkedIn page step. For Facebook, accountId is the first chosen Page. Must be https (http only on localhost).',
						placeholder: 'https://example.com/connected',
					},
					{
						displayName: 'Send Email',
						name: 'sendEmail',
						type: 'boolean',
						default: false,
						description: 'Whether to also email the link to the address in Email',
					},
					{
						displayName: 'Skip Connect Page',
						name: 'skipConnectPage',
						type: 'boolean',
						default: false,
						description: "Whether to send the client straight to the platform's login, and to Redirect URL when done, without the connect page. Needs exactly one platform in Platforms and can't be combined with Send Email. LinkedIn, Bluesky and Telegram links show the connect page anyway.",
					},
				],
			},

			// ===========================
			// Social Post: Create
			// ===========================
			{
				displayName: 'Status',
				name: 'status',
				type: 'options',
				required: true,
				displayOptions: {
					show: {
						resource: ['socialPost'],
						operation: ['create'],
					},
				},
				options: [
					{
						name: 'Draft',
						value: 'DRAFT',
					},
					{
						name: 'Scheduled',
						value: 'SCHEDULED',
					},
				],
				default: 'SCHEDULED',
				description: 'Status for all posts in this batch',
			},
			{
				displayName: 'Approval Status',
				name: 'approvalStatus',
				type: 'options',
				required: true,
				displayOptions: {
					show: {
						resource: ['socialPost'],
						operation: ['create'],
					},
				},
				options: [
					{
						name: 'Approved',
						value: 'APPROVED',
					},
					{
						name: 'Pending Approval',
						value: 'PENDING_APPROVAL',
					},
				],
				default: 'APPROVED',
				description: 'Approval status for all posts in this batch',
			},
			{
				displayName: 'Posts',
				name: 'posts',
				type: 'fixedCollection',
				typeOptions: {
					multipleValues: true,
				},
				displayOptions: {
					show: {
						resource: ['socialPost'],
						operation: ['create'],
					},
				},
				default: {},
				placeholder: 'Add Post',
				options: [
					{
						name: 'post',
						displayName: 'Post',
						values: [
							{
								displayName: 'Content',
								name: 'content',
								type: 'string',
								default: '',
								required: true,
								typeOptions: {
									rows: 4,
								},
								description: 'The text content of the post',
							},
							{
								displayName: 'First Comment',
								name: 'firstComment',
								type: 'string',
								default: '',
								description: 'Text for an automatic first comment, posted ~10 seconds after the post publishes. Supported on Instagram, Facebook, YouTube, Threads, X, and TikTok (a TikTok account may need a one-time reconnect). LinkedIn: only accounts connected with the Community Management grant. Not supported on Pinterest, Bluesky, Telegram, or Google Business Profile.',
							},
							{
								displayName: 'Media Input Mode',
								name: 'mediaInputMode',
								type: 'options',
								options: [
									{
										name: 'JSON (Dynamic)',
										value: 'json',
										description: 'Pass a JSON array, useful for dynamic carousel posts',
									},
									{
										name: 'UI (Manual)',
										value: 'ui',
										description: 'Add media items one by one using the form',
									},
								],
								default: 'ui',
								description: 'How to provide media items',
							},
							{
								displayName: 'Media Items',
								name: 'mediaItems',
								type: 'fixedCollection',
								typeOptions: {
									multipleValues: true,
								},
								default: {},
								displayOptions: {
									show: {
										mediaInputMode: ['ui'],
									},
								},
								options: [
									{
										name: 'media',
										displayName: 'Media',
										values: [
											{
												displayName: 'Cover Image Key',
												name: 'coverImageKey',
												type: 'string',
												default: '',
												description: 'Key of an uploaded image to use as the video cover (from File > Get Upload URL). Used by Instagram Reels, Facebook Reels, Pinterest video pins and TikTok videos.',
												placeholder: 'image/a1b2c3d4-e5f6-7890-1234-567890abcdef.jpg',
												displayOptions: {
													show: {
														type: ['VIDEO'],
													},
												},
											},
											{
												displayName: 'Cover Timestamp',
												name: 'coverTimestamp',
												type: 'string',
												default: '',
												description: 'Frame to use as the video cover, in milliseconds from the start (5000 = 5 seconds). Cover Image Key takes precedence when both are set.',
												placeholder: '5000',
												displayOptions: {
													show: {
														type: ['VIDEO'],
													},
												},
											},
											{
												displayName: 'Key',
												name: 'key',
												type: 'string',
												default: '',
												required: true,
												description: 'S3 key of the uploaded media file (from File > Get Upload URL)',
												placeholder: 'image/a1b2c3d4-e5f6-7890-1234-567890abcdef.jpg',
											},
											{
												displayName: 'Media Caption',
												name: 'mediaCaption',
												type: 'string',
												default: '',
												description: 'Card title in a Facebook link carousel (see Facebook Carousel Main Link). Bluesky uses it as the image alt text.',
											},
											{
												displayName: 'Media Description',
												name: 'mediaDescription',
												type: 'string',
												default: '',
												description: 'Card description in a Facebook link carousel (see Facebook Carousel Main Link)',
											},
											{
												displayName: 'Media Link',
												name: 'mediaLink',
												type: 'string',
												default: '',
												description: 'URL this card opens in a Facebook link carousel. Defaults to Facebook Carousel Main Link.',
												placeholder: 'https://example.com/product',
											},
											{
												displayName: 'Sort Order',
												name: 'sortOrder',
												type: 'number',
												default: 0,
												required: true,
												description: 'Order of media in carousel posts',
											},
											{
												displayName: 'Type',
												name: 'type',
												type: 'options',
												options: [
													{
														name: 'Image',
														value: 'IMAGE',
													},
													{
														name: 'Video',
														value: 'VIDEO',
													},
												],
												default: 'IMAGE',
												required: true,
											},
										],
									},
								],
							},
							{
								displayName: 'Media Items (JSON)',
								name: 'mediaItemsJson',
								type: 'json',
								default: '[]',
								displayOptions: {
									show: {
										mediaInputMode: ['json'],
									},
								},
								description: 'JSON array of media objects. Each object: { "key": "image/uuid.jpg", "type": "IMAGE", "sortOrder": 0 }, plus optionally "coverImageKey" and "coverTimestamp" (milliseconds) for a video cover, and "mediaCaption", "mediaDescription" and "mediaLink" for Facebook carousel cards. Use an expression to pass the array dynamically.',
								placeholder: '[{ "key": "image/abc.jpg", "type": "IMAGE", "sortOrder": 0 }]',
							},
							{
								displayName: 'Scheduled At',
								name: 'scheduledAt',
								type: 'dateTime',
								default: '',
								description: 'When to publish the post (ISO 8601 format). Required unless status is DRAFT.',
							},
							{
								displayName: 'Social Media Account Name or ID',
								name: 'socialMediaId',
								type: 'options',
								typeOptions: {
									loadOptionsMethod: 'getSocialAccounts',
								},
								default: '',
								required: true,
								description: 'The connected account to post to. An ID comes from Social Account > Get Many. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
							},
						],
					},
				],
			},

			// Platform-Specific Controls (applies to all posts in the batch)
			{
				displayName: 'Platform Controls (Applies to All Posts)',
				name: 'controls',
				type: 'collection',
				placeholder: 'Add Control',
				default: {},
				displayOptions: {
					show: {
						resource: ['socialPost'],
						operation: ['create'],
					},
				},
				description: 'Platform-specific controls that apply to ALL posts in this batch',
				options: [
					{
						displayName: 'Facebook Carousel Main Link',
						name: 'facebookCarouselMainLink',
						type: 'string',
						default: '',
						description: 'Turns a Facebook feed post with 2 to 10 images into a link carousel. Each card opens this URL unless its media item sets a Media Link. Not for videos, Reels or Stories.',
						placeholder: 'https://example.com/collection',
					},
					{
						displayName: 'Facebook Carousel Show End Card',
						name: 'facebookCarouselShowEndCard',
						type: 'boolean',
						default: false,
						description: "Whether a Facebook link carousel ends with a card showing your Page's profile picture",
					},
					{
						displayName: 'Facebook Content Type',
						name: 'facebookContentType',
						type: 'options',
						options: [
							{
								name: 'Post',
								value: 'POST',
								description: 'Up to 10 photos or 1 video',
							},
							{
								name: 'Reel',
								value: 'REEL',
								description: '1 video only',
							},
							{
								name: 'Story',
								value: 'STORY',
								description: '1 image or 1 video',
							},
						],
						default: 'POST',
						description: 'Type of Facebook content to create',
					},
					{
						displayName: 'Facebook Is AI Generated',
						name: 'facebookIsAiGenerated',
						type: 'boolean',
						default: false,
						description: 'Whether to add Facebook\'s "AI content" label, for AI-generated videos. Facebook Reels and video Stories only: on any other Facebook post the API answers 400 and the whole batch fails, so send feed posts and photo Stories in a separate batch. It can only be set when the post is created.',
					},
					{
						displayName: 'Facebook Place ID',
						name: 'facebookPlaceId',
						type: 'string',
						default: '',
						description: 'Tags a place on Facebook feed posts: an ID from Social Account > Search Places (the same ID works as Instagram Location ID). Feed posts only, not Reels, Stories or videos.',
						placeholder: '1234567890',
					},
					{
						displayName: 'Facebook Place Name',
						name: 'facebookPlaceName',
						type: 'string',
						default: '',
						description: 'Name of the tagged place, shown in PostFast only (never sent to Facebook)',
					},
					{
						displayName: 'Facebook Reels Collaborators',
						name: 'facebookReelsCollaborators',
						type: 'string',
						default: '',
						description: 'Comma-separated Facebook usernames for Reel collaboration',
						placeholder: 'username1,username2',
					},
					{
						displayName: 'Facebook Target Countries',
						name: 'facebookTargetCountries',
						type: 'string',
						default: '',
						description: 'Comma-separated ISO 3166-1 alpha-2 country codes, up to 25. Only people in these countries see the Facebook post. Feed posts only, not Reels or Stories.',
						placeholder: 'US,GB,DE',
					},
					{
						displayName: 'GBP Call to Action Type',
						name: 'gbpCallToActionType',
						type: 'options',
						options: [
							{
								name: 'Book',
								value: 'BOOK',
							},
							{
								name: 'Call',
								value: 'CALL',
							},
							{
								name: 'Learn More',
								value: 'LEARN_MORE',
							},
							{
								name: 'Order',
								value: 'ORDER',
							},
							{
								name: 'Shop',
								value: 'SHOP',
							},
							{
								name: 'Sign Up',
								value: 'SIGN_UP',
							},
						],
						default: 'LEARN_MORE',
						description: 'Button on Google Business Profile posts. Offer posts show no button.',
					},
					{
						displayName: 'GBP Call to Action URL',
						name: 'gbpCallToActionUrl',
						type: 'string',
						default: '',
						description: 'URL the Google Business Profile button opens. Not needed for Call.',
						placeholder: 'https://example.com/book',
					},
					{
						displayName: 'GBP Event End Date',
						name: 'gbpEventEndDate',
						type: 'dateTime',
						default: '',
						description: 'End of the event or offer (ISO 8601). Required for Event and Offer posts.',
					},
					{
						displayName: 'GBP Event Start Date',
						name: 'gbpEventStartDate',
						type: 'dateTime',
						default: '',
						description: 'Start of the event or offer (ISO 8601). Required for Event and Offer posts.',
					},
					{
						displayName: 'GBP Event Title',
						name: 'gbpEventTitle',
						type: 'string',
						default: '',
						description: 'Title of Event and Offer posts (up to 58 characters). Defaults to the first line of the content.',
					},
					{
						displayName: 'GBP Location Name or ID',
						name: 'gbpLocationId',
						type: 'options',
						typeOptions: {
							loadOptionsMethod: 'getGbpLocations',
						},
						default: '',
						description: "The location Google Business Profile posts go to, listed across the workspace's GBP accounts. Required to schedule (a draft can go without it). An ID is a location's locationId from Social Account > Get GBP Locations (accounts/123/locations/456), not its ID. Choose from the list, or specify an ID using an <a href=\"https://docs.n8n.io/code/expressions/\">expression</a>.",
					},
					{
						displayName: 'GBP Offer Coupon Code',
						name: 'gbpOfferCouponCode',
						type: 'string',
						default: '',
						description: 'Coupon code of Offer posts (up to 58 characters)',
					},
					{
						displayName: 'GBP Offer Redeem URL',
						name: 'gbpOfferRedeemUrl',
						type: 'string',
						default: '',
						description: 'URL where the offer is redeemed online',
						placeholder: 'https://example.com/offer',
					},
					{
						displayName: 'GBP Offer Terms',
						name: 'gbpOfferTerms',
						type: 'string',
						default: '',
						description: 'Terms and conditions of Offer posts (up to 500 characters)',
					},
					{
						displayName: 'GBP Topic Type',
						name: 'gbpTopicType',
						type: 'options',
						options: [
							{
								name: 'Event',
								value: 'EVENT',
							},
							{
								name: 'Offer',
								value: 'OFFER',
							},
							{
								name: 'Standard',
								value: 'STANDARD',
							},
						],
						default: 'STANDARD',
						description: 'Type of Google Business Profile post. Event and Offer need GBP Event Start Date and GBP Event End Date.',
					},
					{
						displayName: 'Instagram Collaborators',
						name: 'instagramCollaborators',
						type: 'string',
						default: '',
						description: 'Comma-separated Instagram usernames for collaboration',
						placeholder: 'username1,username2',
					},
					{
						displayName: 'Instagram Is AI Generated',
						name: 'instagramIsAiGenerated',
						type: 'boolean',
						default: false,
						description: 'Whether to add Instagram\'s "AI info" label, for AI-generated images and videos. It can only be set when the post is created.',
					},
					{
						displayName: 'Instagram Location ID',
						name: 'instagramLocationId',
						type: 'string',
						default: '',
						description: 'Tags a place on Instagram posts with a single image or video: an ID from Social Account > Search Places (the same ID works as Facebook Place ID). Not for carousels.',
						placeholder: '1234567890',
					},
					{
						displayName: 'Instagram Location Name',
						name: 'instagramLocationName',
						type: 'string',
						default: '',
						description: 'Name of the tagged place, shown in PostFast only (never sent to Instagram)',
					},
					{
						displayName: 'Instagram Post to Grid',
						name: 'instagramPostToGrid',
						type: 'boolean',
						default: true,
						description: 'Whether to post to Instagram profile grid',
					},
					{
						displayName: 'Instagram Publish Type',
						name: 'instagramPublishType',
						type: 'options',
						options: [
							{
								name: 'Timeline',
								value: 'TIMELINE',
							},
							{
								name: 'Story',
								value: 'STORY',
							},
							{
								name: 'Reel',
								value: 'REEL',
							},
						],
						default: 'TIMELINE',
						description: 'Type of Instagram content to create',
					},
					{
						displayName: 'Instagram Trial Reel Strategy',
						name: 'instagramTrialReelStrategy',
						type: 'options',
						options: [
							{
								name: 'Manual',
								value: 'MANUAL',
								description: 'You share it with your followers yourself, in the Instagram app',
							},
							{
								name: 'Performance Based',
								value: 'SS_PERFORMANCE',
								description: 'Instagram shares it with your followers if it performs well',
							},
						],
						default: 'MANUAL',
						description: "Publishes Instagram Reels as trial reels, shown only to non-followers at first. Needs Instagram Publish Type Reel and can't be combined with Instagram Collaborators.",
					},
					{
						displayName: 'LinkedIn Attachment Key',
						name: 'linkedinAttachmentKey',
						type: 'string',
						default: '',
						description: 'S3 key of the uploaded document file (from File > Get Upload URL). Cannot be used together with mediaItems.',
						placeholder: 'file/abc123-uuid.pdf',
					},
					{
						displayName: 'LinkedIn Attachment Title',
						name: 'linkedinAttachmentTitle',
						type: 'string',
						default: '',
						description: 'Display title for the document attachment (default: "Document")',
						placeholder: 'Q4 2025 Report',
					},
					{
						displayName: 'LinkedIn Mentions',
						name: 'linkedinMentions',
						type: 'fixedCollection',
						typeOptions: {
							multipleValues: true,
						},
						placeholder: 'Add Mention',
						default: {},
						description: "People or organizations to mention in LinkedIn posts. Write @Name in the content; each @Name that matches a mention's Name becomes a mention of its URN.",
						options: [
							{
								name: 'mention',
								displayName: 'Mention',
								values: [
									{
										displayName: 'Name',
										name: 'name',
										type: 'string',
										default: '',
										description: 'The name exactly as it follows @ in the content',
										placeholder: 'Acme Corp',
									},
									{
										displayName: 'URN',
										name: 'urn',
										type: 'string',
										default: '',
										description: 'LinkedIn URN of the person or organization',
										placeholder: 'urn:li:organization:123456',
									},
								],
							},
						],
					},
					{
						displayName: 'Pinterest Board Name or ID',
						name: 'pinterestBoardId',
						type: 'options',
						typeOptions: {
							loadOptionsMethod: 'getPinterestBoards',
						},
						default: '',
						description: "The board Pinterest posts go to, listed across the workspace's Pinterest accounts. Required to schedule (a draft can go without it). An ID is a board's numeric boardId from Social Account > Get Pinterest Boards, not its ID. Choose from the list, or specify an ID using an <a href=\"https://docs.n8n.io/code/expressions/\">expression</a>.",
					},
					{
						displayName: 'Pinterest Link',
						name: 'pinterestLink',
						type: 'string',
						default: '',
						description: 'Destination URL when users click the pin',
						placeholder: 'https://example.com/my-article',
					},
					{
						displayName: 'Threads Topic Tag',
						name: 'threadsTopicTag',
						type: 'string',
						default: '',
						description: 'Topic of Threads posts: one topic, 1-50 characters, without "." or "&". Takes precedence over a #hashtag in the content, which then stays plain text.',
					},
					{
						displayName: 'TikTok Allow Comments',
						name: 'tiktokAllowComments',
						type: 'boolean',
						default: true,
						description: 'Whether to allow comments on TikTok',
					},
					{
						displayName: 'TikTok Allow Duet',
						name: 'tiktokAllowDuet',
						type: 'boolean',
						default: true,
						description: 'Whether to allow duets on TikTok',
					},
					{
						displayName: 'TikTok Allow Stitch',
						name: 'tiktokAllowStitch',
						type: 'boolean',
						default: true,
						description: 'Whether to allow stitch on TikTok',
					},
					{
						displayName: 'TikTok Auto Add Music',
						name: 'tiktokAutoAddMusic',
						type: 'boolean',
						default: false,
						description: "Whether TikTok adds a recommended sound to photo posts (ignored on videos). Can't be combined with TikTok Music Sound ID.",
					},
					{
						displayName: 'TikTok Brand Content',
						name: 'tiktokBrandContent',
						type: 'boolean',
						default: false,
						description: 'Whether this is branded content',
					},
					{
						displayName: 'TikTok Brand Organic',
						name: 'tiktokBrandOrganic',
						type: 'boolean',
						default: false,
						description: 'Whether this is brand organic content',
					},
					{
						displayName: 'TikTok Is AIGC',
						name: 'tiktokIsAigc',
						type: 'boolean',
						default: false,
						description: 'Whether this content is AI-generated (AIGC disclosure)',
					},
					{
						displayName: 'TikTok Is Draft',
						name: 'tiktokIsDraft',
						type: 'boolean',
						default: false,
						description: 'Whether to save as draft on TikTok',
					},
					{
						displayName: 'TikTok Music Sound ID',
						name: 'tiktokMusicSoundId',
						type: 'string',
						default: '',
						description: "Sound for TikTok photo, carousel and video posts: a musicSoundId from Social Account > Get TikTok Sounds. On videos it plays at half volume over the original audio. Can't be combined with TikTok Auto Add Music, and isn't applied when TikTok Is Draft is on. A TikTok account may need a one-time reconnect first.",
					},
					{
						displayName: 'TikTok Music Sound Name',
						name: 'tiktokMusicSoundName',
						type: 'string',
						default: '',
						description: 'Label of the chosen sound, shown in PostFast only. Set it whenever TikTok Music Sound ID is set.',
						placeholder: 'Ok I Like It - Milky Chance',
					},
					{
						displayName: 'TikTok Privacy',
						name: 'tiktokPrivacy',
						type: 'options',
						options: [
							{
								name: 'Public',
								value: 'PUBLIC',
							},
							{
								name: 'Mutual Friends',
								value: 'MUTUAL_FRIENDS',
							},
							{
								name: 'Follower of Creator',
								value: 'FOLLOWER_OF_CREATOR',
							},
							{
								name: 'Only Me',
								value: 'ONLY_ME',
							},
						],
						default: 'PUBLIC',
						description: 'Privacy setting for TikTok post. Deprecated: TikTok videos use the account-default privacy (no per-post control) and photos default to public.',
					},
					{
						displayName: 'TikTok Title',
						name: 'tiktokTitle',
						type: 'string',
						default: '',
						description: 'Title of TikTok photo posts (up to 90 characters). When set, the whole content becomes the description; without it, the content splits at its first line break into title and description.',
					},
					{
						displayName: 'X Retweet URL',
						name: 'xRetweetUrl',
						type: 'string',
						default: '',
						description: 'URL of tweet to retweet without changes. Content and media are ignored when this is provided.',
						placeholder: 'https://x.com/username/status/1234567890',
					},
					{
						displayName: 'YouTube Caption Key',
						name: 'youtubeCaptionKey',
						type: 'string',
						default: '',
						description: 'Captions for YouTube videos: the key of an uploaded .srt or .vtt file (File > Get Upload URL with a Caption content type), never a media item. Needs YouTube Language. The file must be timed SRT or WebVTT in plain UTF-8, up to 10 MB. If YouTube refuses the captions, the video still publishes without them.',
						placeholder: 'file/a1b2c3d4-e5f6-7890-1234-567890abcdef.srt',
					},
					{
						displayName: 'YouTube Category ID',
						name: 'youtubeCategoryId',
						type: 'string',
						default: '',
					},
					{
						displayName: 'YouTube Contains Synthetic Media',
						name: 'youtubeContainsSyntheticMedia',
						type: 'boolean',
						default: false,
						description: 'Whether the video contains realistic altered or synthetic (AI) content. It can only be set when the post is created.',
					},
					{
						displayName: 'YouTube Is Short',
						name: 'youtubeIsShort',
						type: 'boolean',
						default: true,
						description: 'Whether this is a YouTube Short',
					},
					{
						displayName: 'YouTube Language',
						name: 'youtubeLanguage',
						type: 'string',
						default: '',
						description: 'Language of YouTube videos as a BCP-47 code, such as en, en-GB, es, es-419 or pt-BR. Sets both the video language and the title and description language, and is the language of YouTube Caption Key.',
						placeholder: 'en',
					},
					{
						displayName: 'YouTube Made for Kids',
						name: 'youtubeMadeForKids',
						type: 'boolean',
						default: false,
						description: 'Whether the video is designated as made for kids (COPPA compliance)',
					},
					{
						displayName: 'YouTube Playlist Name or ID',
						name: 'youtubePlaylistId',
						type: 'options',
						typeOptions: {
							loadOptionsMethod: 'getYoutubePlaylists',
						},
						default: '',
						description: "Playlist to add YouTube videos to after they publish, listed across the workspace's YouTube accounts. An ID is a playlist's playlistId from Social Account > Get YouTube Playlists, not its ID. Choose from the list, or specify an ID using an <a href=\"https://docs.n8n.io/code/expressions/\">expression</a>.",
					},
					{
						displayName: 'YouTube Privacy',
						name: 'youtubePrivacy',
						type: 'options',
						options: [
							{
								name: 'Public',
								value: 'PUBLIC',
							},
							{
								name: 'Private',
								value: 'PRIVATE',
							},
							{
								name: 'Unlisted',
								value: 'UNLISTED',
							},
						],
						default: 'PUBLIC',
						description: 'YouTube video privacy setting',
					},
					{
						displayName: 'YouTube Tags',
						name: 'youtubeTags',
						type: 'string',
						default: '',
						description: 'Comma-separated tags for the video',
						placeholder: 'tag1,tag2,tag3',
					},
					{
						displayName: 'YouTube Thumbnail Key',
						name: 'youtubeThumbnailKey',
						type: 'string',
						default: '',
						description: 'Media key for a custom YouTube thumbnail image (uploaded via File > Get Upload URL). Formats: JPEG, PNG, GIF, BMP, WebP. Max 2 MB, recommended 1280x720 (16:9). Requires phone-verified YouTube channel.',
						placeholder: 'image/abc123-uuid.jpg',
					},
					{
						displayName: 'YouTube Title',
						name: 'youtubeTitle',
						type: 'string',
						default: '',
						description: 'Video title. If not provided, first 100 chars of content will be used.',
					},
				],
			},

			// ===========================
			// Social Post: Get Analytics
			// ===========================
			{
				displayName: 'From Date',
				name: 'startDate',
				type: 'dateTime',
				required: true,
				displayOptions: {
					show: {
						resource: ['socialPost'],
						operation: ['getAnalytics'],
						'@version': [{ _cnd: { gte: 1.1 } }],
					},
				},
				default: '',
				description: 'Start of the range: posts published from this date (ISO 8601)',
			},
			{
				displayName: 'To Date',
				name: 'endDate',
				type: 'dateTime',
				required: true,
				displayOptions: {
					show: {
						resource: ['socialPost'],
						operation: ['getAnalytics'],
						'@version': [{ _cnd: { gte: 1.1 } }],
					},
				},
				default: '',
				description: 'End of the range: posts published until this date (ISO 8601)',
			},
			{
				displayName: 'Filters',
				name: 'analyticsFilters',
				type: 'collection',
				placeholder: 'Add Filter',
				default: {},
				displayOptions: {
					show: {
						resource: ['socialPost'],
						operation: ['getAnalytics'],
					},
				},
				options: [
					{
						displayName: 'Platforms',
						name: 'platforms',
						type: 'multiOptions',
						options: [
							{
								name: 'Bluesky',
								value: 'BLUESKY',
							},
							{
								name: 'Facebook',
								value: 'FACEBOOK',
							},
							{
								name: 'Google Business Profile',
								value: 'GOOGLE_BUSINESS_PROFILE',
							},
							{
								name: 'Instagram',
								value: 'INSTAGRAM',
							},
							{
								name: 'LinkedIn',
								value: 'LINKEDIN',
							},
							{
								name: 'Pinterest',
								value: 'PINTEREST',
							},
							{
								name: 'Telegram',
								value: 'TELEGRAM',
							},
							{
								name: 'Threads',
								value: 'THREADS',
							},
							{
								name: 'TikTok',
								value: 'TIKTOK',
							},
							{
								name: 'Twitter/X',
								value: 'X',
							},
							{
								name: 'YouTube',
								value: 'YOUTUBE',
							},
						],
						default: [],
						description: 'Filter by platform',
					},
					{
						displayName: 'Social Media Account IDs',
						name: 'socialMediaIds',
						type: 'string',
						default: '',
						description: 'Comma-separated UUIDs to filter by specific social media accounts',
						placeholder: '550e8400-e29b-41d4-a716-446655440001,550e8400-e29b-41d4-a716-446655440002',
					},
					// Node version 1 only: saved workflows keep their dates here
					{
						displayName: 'From Date',
						name: 'from',
						type: 'dateTime',
						default: '',
						description: 'Posts published from this date (ISO 8601). Required by the API.',
						displayOptions: {
							show: {
								'@version': [1],
							},
						},
					},
					{
						displayName: 'To Date',
						name: 'to',
						type: 'dateTime',
						default: '',
						description: 'Posts published until this date (ISO 8601). Required by the API.',
						displayOptions: {
							show: {
								'@version': [1],
							},
						},
					},
				],
			},

			// ===========================
			// Social Post: Get Many
			// ===========================
			{
				displayName: 'Return All',
				name: 'returnAll',
				type: 'boolean',
				displayOptions: {
					show: {
						resource: ['socialPost'],
						operation: ['getMany'],
					},
				},
				default: false,
				description: 'Whether to return all results or only up to a given limit',
			},
			{
				displayName: 'Limit',
				name: 'limit',
				type: 'number',
				displayOptions: {
					show: {
						resource: ['socialPost'],
						operation: ['getMany'],
						returnAll: [false],
					},
				},
				typeOptions: {
					minValue: 1,
					maxValue: 50,
				},
				default: 50,
				description: 'Max number of results to return',
			},
			{
				displayName: 'Filters',
				name: 'filters',
				type: 'collection',
				placeholder: 'Add Filter',
				default: {},
				displayOptions: {
					show: {
						resource: ['socialPost'],
						operation: ['getMany'],
					},
				},
				options: [
					{
						displayName: 'From Date',
						name: 'from',
						type: 'dateTime',
						default: '',
						description: 'Filter posts scheduled from this date (ISO 8601)',
					},
					{
						displayName: 'Page',
						name: 'page',
						type: 'number',
						default: 0,
						description: 'Page number for pagination (0-based)',
					},
					{
						displayName: 'Platforms',
						name: 'platforms',
						type: 'multiOptions',
						options: [
							{
								name: 'Bluesky',
								value: 'BLUESKY',
							},
							{
								name: 'Facebook',
								value: 'FACEBOOK',
							},
							{
								name: 'Google Business Profile',
								value: 'GOOGLE_BUSINESS_PROFILE',
							},
							{
								name: 'Instagram',
								value: 'INSTAGRAM',
							},
							{
								name: 'LinkedIn',
								value: 'LINKEDIN',
							},
							{
								name: 'Pinterest',
								value: 'PINTEREST',
							},
							{
								name: 'Telegram',
								value: 'TELEGRAM',
							},
							{
								name: 'Threads',
								value: 'THREADS',
							},
							{
								name: 'TikTok',
								value: 'TIKTOK',
							},
							{
								name: 'Twitter/X',
								value: 'X',
							},
							{
								name: 'YouTube',
								value: 'YOUTUBE',
							},
						],
						default: [],
						description: 'Filter posts by platform',
					},
					{
						displayName: 'Post IDs',
						name: 'ids',
						type: 'string',
						default: '',
						description: 'Comma-separated IDs of the posts to fetch (max 100). Every listed post that matches the other filters comes back, whatever the Limit.',
						placeholder: '550e8400-e29b-41d4-a716-446655440001,550e8400-e29b-41d4-a716-446655440002',
					},
					{
						displayName: 'Social Media Account IDs',
						name: 'socialMediaIds',
						type: 'string',
						default: '',
						description: 'Comma-separated account IDs to filter by (max 100, get from Social Account > Get Many)',
						placeholder: '550e8400-e29b-41d4-a716-446655440001,550e8400-e29b-41d4-a716-446655440002',
					},
					{
						displayName: 'Statuses',
						name: 'statuses',
						type: 'multiOptions',
						options: [
							{
								name: 'Draft',
								value: 'DRAFT',
							},
							{
								name: 'Failed',
								value: 'FAILED',
							},
							{
								name: 'Published',
								value: 'PUBLISHED',
							},
							{
								name: 'Scheduled',
								value: 'SCHEDULED',
							},
						],
						default: [],
						description: 'Filter posts by status',
					},
					{
						displayName: 'To Date',
						name: 'to',
						type: 'dateTime',
						default: '',
						description: 'Filter posts scheduled until this date (ISO 8601)',
					},
				],
			},

			// ===========================
			// Social Post: Delete
			// ===========================
			{
				displayName: 'Post ID',
				name: 'postId',
				type: 'string',
				required: true,
				displayOptions: {
					show: {
						resource: ['socialPost'],
						operation: ['delete'],
					},
				},
				default: '',
				description: 'ID of the post to delete',
			},

			// ===========================
			// Social Post: Delete Many
			// ===========================
			{
				displayName: 'Post IDs',
				name: 'postIds',
				type: 'string',
				required: true,
				displayOptions: {
					show: {
						resource: ['socialPost'],
						operation: ['deleteMany'],
					},
				},
				default: '',
				description: 'Comma-separated IDs of the posts to delete (1-100). IDs that do not exist in this workspace come back in notFoundIds.',
				placeholder: '550e8400-e29b-41d4-a716-446655440001,550e8400-e29b-41d4-a716-446655440002',
			},
		],
	};

	methods = {
		loadOptions: {
			async getSocialAccounts(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
				const accounts = await getAccounts.call(this);
				return accounts
					.map((account) => ({
						name: `${accountName(account)} (${PLATFORM_NAMES[account.platform as string] ?? account.platform})`,
						value: account.id as string,
						description:
							account.connectionStatus === 'DISABLED' ? 'Disconnected: reconnect it in PostFast before scheduling' : undefined,
					}))
					.sort((a, b) => a.name.localeCompare(b.name));
			},

			async getPinterestBoards(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
				return getItemsAcrossAccounts.call(this, 'PINTEREST', 'pinterest-boards', (board) => ({
					name: String(board.name),
					value: String(board.boardId),
				}));
			},

			async getYoutubePlaylists(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
				return getItemsAcrossAccounts.call(this, 'YOUTUBE', 'youtube-playlists', (playlist) => ({
					name: String(playlist.title),
					value: String(playlist.playlistId),
				}));
			},

			async getGbpLocations(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
				return getItemsAcrossAccounts.call(this, 'GOOGLE_BUSINESS_PROFILE', 'gbp-locations', (location) => ({
					name: String(location.title),
					value: String(location.locationId),
					description: location.address ? String(location.address) : undefined,
				}));
			},
		},
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];
		const baseUrl = BASE_URL;

		const resource = this.getNodeParameter('resource', 0) as string;
		const operation = this.getNodeParameter('operation', 0) as string;

		for (let i = 0; i < items.length; i++) {
			try {
				let responseData;
				const options: IHttpRequestOptions = {
					headers: {
						'Content-Type': 'application/json',
					},
					method: 'GET',
					url: '',
					json: true,
				};

				// ===========================
				// File Resource
				// ===========================
				if (resource === 'file') {
					if (operation === 'getUploadUrl') {
						const contentType = this.getNodeParameter('contentType', i) as string;
						const count = this.getNodeParameter('count', i) as number;

						options.method = 'POST';
						options.url = `${baseUrl}/file/get-signed-upload-urls`;
						options.body = {
							contentType,
							count,
						};

						responseData = await this.helpers.httpRequestWithAuthentication.call(this, 'postFastApi', options);
					}
				}

				// ===========================
				// Inbox Resource
				// ===========================
				else if (resource === 'inbox') {
					if (operation === 'getManyConversations') {
						const returnAll = this.getNodeParameter('returnAll', i) as boolean;
						const filters = this.getNodeParameter('conversationFilters', i) as IDataObject;

						const qs: IDataObject = {};
						qs.limit = returnAll ? 50 : (this.getNodeParameter('limit', i) as number);
						qs.page = filters.page !== undefined ? filters.page : 0;

						if (filters.platforms && Array.isArray(filters.platforms) && filters.platforms.length > 0) {
							qs.platforms = filters.platforms.join(',');
						}
						const socialMediaIds = splitList(filters.socialMediaIds);
						if (socialMediaIds.length > 0) {
							qs.socialMediaIds = socialMediaIds.join(',');
						}
						if (filters.statuses && Array.isArray(filters.statuses) && filters.statuses.length > 0) {
							qs.statuses = filters.statuses.join(',');
						}
						if (filters.unreadOnly) {
							qs.unreadOnly = true;
						}
						if (filters.assignedToUserId) {
							qs.assignedToUserId = filters.assignedToUserId;
						}

						options.url = `${baseUrl}/social-inbox/conversations`;
						options.qs = qs;

						if (returnAll) {
							const allData: IDataObject[] = [];
							let hasNextPage = true;
							let currentPage = 0;

							while (hasNextPage) {
								(options.qs as IDataObject).page = currentPage;
								const response = await this.helpers.httpRequestWithAuthentication.call(this, 'postFastApi', options);

								if (response.data && Array.isArray(response.data)) {
									allData.push(...response.data);
								}

								hasNextPage = response.pageInfo?.hasNextPage || false;
								currentPage++;

								// Safety limit to prevent infinite loops
								if (currentPage > 100) break;
							}

							responseData = allData;
						} else {
							responseData = await this.helpers.httpRequestWithAuthentication.call(this, 'postFastApi', options);
							if (responseData.data) {
								responseData = responseData.data;
							}
						}
					} else if (operation === 'getConversation') {
						const conversationId = this.getNodeParameter('conversationId', i) as string;
						options.url = `${baseUrl}/social-inbox/conversations/${conversationId}`;
						responseData = await this.helpers.httpRequestWithAuthentication.call(this, 'postFastApi', options);
					} else if (operation === 'getManyItems') {
						const conversationId = this.getNodeParameter('conversationId', i) as string;
						const returnAll = this.getNodeParameter('returnAll', i) as boolean;
						const itemOptions = this.getNodeParameter('itemOptions', i) as IDataObject;

						const qs: IDataObject = {};
						qs.limit = returnAll ? 50 : (this.getNodeParameter('limit', i) as number);
						qs.page = itemOptions.page !== undefined ? itemOptions.page : 0;
						if (itemOptions.order) {
							qs.order = itemOptions.order;
						}

						options.url = `${baseUrl}/social-inbox/conversations/${conversationId}/items`;
						options.qs = qs;

						if (returnAll) {
							const allData: IDataObject[] = [];
							let hasNextPage = true;
							let currentPage = 0;

							while (hasNextPage) {
								(options.qs as IDataObject).page = currentPage;
								const response = await this.helpers.httpRequestWithAuthentication.call(this, 'postFastApi', options);

								if (response.data && Array.isArray(response.data)) {
									allData.push(...response.data);
								}

								hasNextPage = response.pageInfo?.hasNextPage || false;
								currentPage++;

								// Safety limit to prevent infinite loops
								if (currentPage > 100) break;
							}

							responseData = allData;
						} else {
							responseData = await this.helpers.httpRequestWithAuthentication.call(this, 'postFastApi', options);
							if (responseData.data) {
								responseData = responseData.data;
							}
						}
					} else if (operation === 'getUnreadCount') {
						options.url = `${baseUrl}/social-inbox/unread-count`;
						responseData = await this.helpers.httpRequestWithAuthentication.call(this, 'postFastApi', options);
					} else if (operation === 'reply' || operation === 'sendPrivateReply') {
						const itemId = this.getNodeParameter('itemId', i) as string;
						const text = this.getNodeParameter('text', i) as string;
						const replyOptions = this.getNodeParameter('replyOptions', i) as IDataObject;

						options.method = 'POST';
						options.url = `${baseUrl}/social-inbox/items/${itemId}/${operation === 'reply' ? 'reply' : 'private-reply'}`;
						options.body = { text };
						if (replyOptions.idempotencyKey) {
							(options.body as IDataObject).idempotencyKey = replyOptions.idempotencyKey;
						}

						responseData = await this.helpers.httpRequestWithAuthentication.call(this, 'postFastApi', options);
					} else if (operation === 'setItemState') {
						const itemId = this.getNodeParameter('itemId', i) as string;
						const action = this.getNodeParameter('stateAction', i) as string;

						options.method = 'POST';
						options.url = `${baseUrl}/social-inbox/items/${itemId}/state`;
						options.body = { action };

						responseData = await this.helpers.httpRequestWithAuthentication.call(this, 'postFastApi', options);
					} else if (operation === 'markConversationRead') {
						const conversationId = this.getNodeParameter('conversationId', i) as string;

						options.method = 'POST';
						options.url = `${baseUrl}/social-inbox/conversations/${conversationId}/read`;
						options.body = {};

						responseData = await this.helpers.httpRequestWithAuthentication.call(this, 'postFastApi', options);
					} else if (operation === 'setConversationStatus') {
						const conversationId = this.getNodeParameter('conversationId', i) as string;
						const status = this.getNodeParameter('status', i) as string;

						options.method = 'POST';
						options.url = `${baseUrl}/social-inbox/conversations/${conversationId}/status`;
						options.body = { status };

						responseData = await this.helpers.httpRequestWithAuthentication.call(this, 'postFastApi', options);
					} else if (operation === 'assignConversation') {
						const conversationId = this.getNodeParameter('conversationId', i) as string;
						const assigneeUserId = String(this.getNodeParameter('assigneeUserId', i) ?? '').trim();
						// An empty assignee would unassign: that is Unassign Conversation's job
						if (!assigneeUserId) {
							throw new NodeOperationError(
								this.getNode(),
								'Assignee User ID is empty. To remove the assignee, use Unassign Conversation.',
								{ itemIndex: i },
							);
						}

						options.method = 'POST';
						options.url = `${baseUrl}/social-inbox/conversations/${conversationId}/assign`;
						options.body = { assigneeUserId };

						responseData = await this.helpers.httpRequestWithAuthentication.call(this, 'postFastApi', options);
					} else if (operation === 'unassignConversation') {
						const conversationId = this.getNodeParameter('conversationId', i) as string;

						// The API unassigns when no assignee is sent
						options.method = 'POST';
						options.url = `${baseUrl}/social-inbox/conversations/${conversationId}/assign`;
						options.body = {};

						responseData = await this.helpers.httpRequestWithAuthentication.call(this, 'postFastApi', options);
					}
				}

				// ===========================
				// Social Account Resource
				// ===========================
				else if (resource === 'socialAccount') {
					if (operation === 'getAll') {
						options.url = `${baseUrl}/social-media/my-social-accounts`;
						responseData = await this.helpers.httpRequestWithAuthentication.call(this, 'postFastApi', options);
					} else if (operation === 'getPinterestBoards') {
						const socialMediaId = this.getNodeParameter('socialMediaId', i) as string;
						options.url = `${baseUrl}/social-media/${socialMediaId}/pinterest-boards`;
						responseData = await this.helpers.httpRequestWithAuthentication.call(this, 'postFastApi', options);
					} else if (operation === 'getYoutubePlaylists') {
						const socialMediaId = this.getNodeParameter('socialMediaId', i) as string;
						options.url = `${baseUrl}/social-media/${socialMediaId}/youtube-playlists`;
						responseData = await this.helpers.httpRequestWithAuthentication.call(this, 'postFastApi', options);
					} else if (operation === 'getGbpLocations') {
						const socialMediaId = this.getNodeParameter('socialMediaId', i) as string;
						options.url = `${baseUrl}/social-media/${socialMediaId}/gbp-locations`;
						responseData = await this.helpers.httpRequestWithAuthentication.call(this, 'postFastApi', options);
					} else if (operation === 'getFollowerHistory') {
						const socialMediaId = this.getNodeParameter('socialMediaId', i) as string;
						const filters = this.getNodeParameter('followerHistoryFilters', i) as IDataObject;

						const qs: IDataObject = {};
						if (filters.from) {
							qs.from = toIsoDate(filters.from);
						}
						if (filters.to) {
							qs.to = toIsoDate(filters.to);
						}

						options.url = `${baseUrl}/social-media/${socialMediaId}/follower-history`;
						options.qs = qs;
						responseData = await this.helpers.httpRequestWithAuthentication.call(this, 'postFastApi', options);
					} else if (operation === 'getTiktokSounds') {
						const socialMediaId = this.getNodeParameter('socialMediaId', i) as string;
						const filters = this.getNodeParameter('tiktokSoundFilters', i) as IDataObject;

						const qs: IDataObject = {};
						if (filters.countryCode) {
							qs.countryCode = String(filters.countryCode).trim().toUpperCase();
						}
						if (filters.dateRange) {
							qs.dateRange = filters.dateRange;
						}
						// The API lists every genre when none is given
						if (filters.genre && filters.genre !== 'ALL') {
							qs.genre = filters.genre;
						}

						options.url = `${baseUrl}/social-media/${socialMediaId}/tiktok-sounds`;
						options.qs = qs;
						responseData = await this.helpers.httpRequestWithAuthentication.call(this, 'postFastApi', options);
					} else if (operation === 'searchPlaces') {
						const query = String(this.getNodeParameter('query', i)).trim();
						if (query.length < 2) {
							throw new NodeOperationError(this.getNode(), 'Query must be at least 2 characters', { itemIndex: i });
						}

						options.url = `${baseUrl}/social-media/search-places`;
						options.qs = { q: query };
						responseData = await this.helpers.httpRequestWithAuthentication.call(this, 'postFastApi', options);
					} else if (operation === 'generateConnectLink') {
						const linkOptions = this.getNodeParameter('connectLinkOptions', i) as IDataObject;

						const body: IDataObject = {};
						if (linkOptions.expiryDays !== undefined) {
							body.expiryDays = linkOptions.expiryDays;
						}
						if (linkOptions.sendEmail) {
							body.sendEmail = true;
							body.email = linkOptions.email;
						}
						if (Array.isArray(linkOptions.platforms) && linkOptions.platforms.length > 0) {
							body.platforms = linkOptions.platforms;
						}
						if (linkOptions.redirectUrl) {
							body.redirectUrl = linkOptions.redirectUrl;
						}
						if (linkOptions.externalId) {
							body.externalId = linkOptions.externalId;
						}
						if (linkOptions.skipConnectPage) {
							body.skipConnectPage = true;
						}

						options.method = 'POST';
						options.url = `${baseUrl}/social-media/connect-link`;
						options.body = body;
						responseData = await this.helpers.httpRequestWithAuthentication.call(this, 'postFastApi', options);
					}
				}

				// ===========================
				// Social Post Resource
				// ===========================
				else if (resource === 'socialPost') {
					if (operation === 'create') {
						const postsInput = this.getNodeParameter('posts', i) as IDataObject;
						const controlsInput = this.getNodeParameter('controls', i) as IDataObject;
						const status = this.getNodeParameter('status', i) as string;
						const approvalStatus = this.getNodeParameter('approvalStatus', i) as string;

						// Build posts array
						const posts: IDataObject[] = [];
						if (postsInput.post && Array.isArray(postsInput.post)) {
							for (const postItem of postsInput.post) {
								const post: IDataObject = {
									socialMediaId: postItem.socialMediaId,
									content: postItem.content,
								};

								// Add scheduledAt if provided (this is per-post)
								if (postItem.scheduledAt) {
									post.scheduledAt = postItem.scheduledAt;
								}

								// Add media items if provided (supports both UI and JSON modes)
								const mediaMode = postItem.mediaInputMode as string || 'ui';
								if (mediaMode === 'json' && postItem.mediaItemsJson) {
									let mediaArray: IDataObject[];
									if (typeof postItem.mediaItemsJson === 'string') {
										mediaArray = JSON.parse(postItem.mediaItemsJson as string) as IDataObject[];
									} else {
										mediaArray = postItem.mediaItemsJson as IDataObject[];
									}
									if (Array.isArray(mediaArray) && mediaArray.length > 0) {
										post.mediaItems = mediaArray;
									}
								} else if (postItem.mediaItems && (postItem.mediaItems as IDataObject).media) {
									const mediaArray = (postItem.mediaItems as IDataObject).media as IDataObject[];
									if (Array.isArray(mediaArray) && mediaArray.length > 0) {
										// The UI sends every field of a media item; the API refuses an empty key (a cover image's, too)
										post.mediaItems = mediaArray.map((media) =>
											Object.fromEntries(Object.entries(media).filter(([, value]) => value !== '' && value !== undefined)),
										);
									}
								}

								// Add firstComment if provided
								if (postItem.firstComment) {
									post.firstComment = postItem.firstComment;
								}

								posts.push(post);
							}
						}

						// Build controls object
						const controls: IDataObject = {};

						// Handle string arrays that come as comma-separated strings
						if (controlsInput.facebookReelsCollaborators) {
							const collabs = controlsInput.facebookReelsCollaborators as string;
							controls.facebookReelsCollaborators = collabs.split(',').map(s => s.trim()).filter(s => s);
						}
						if (controlsInput.instagramCollaborators) {
							const collabs = controlsInput.instagramCollaborators as string;
							controls.instagramCollaborators = collabs.split(',').map(s => s.trim()).filter(s => s);
						}
						if (controlsInput.youtubeTags) {
							const tags = controlsInput.youtubeTags as string;
							controls.youtubeTags = tags.split(',').map(s => s.trim()).filter(s => s);
						}
						if (controlsInput.facebookTargetCountries) {
							controls.facebookTargetCountries = splitList(controlsInput.facebookTargetCountries);
						}
						// A fixedCollection holds its rows under the option name; the API takes the bare list
						const mentions = (controlsInput.linkedinMentions as IDataObject | undefined)?.mention;
						if (Array.isArray(mentions) && mentions.length > 0) {
							controls.linkedinMentions = mentions;
						}

						// Add other controls
						const convertedControls = [
							'facebookReelsCollaborators',
							'facebookTargetCountries',
							'instagramCollaborators',
							'linkedinMentions',
							'youtubeTags',
						];
						Object.keys(controlsInput).forEach((key) => {
							if (!convertedControls.includes(key) &&
								controlsInput[key] !== undefined && controlsInput[key] !== '') {
								controls[key] = controlsInput[key];
							}
						});

						options.method = 'POST';
						options.url = `${baseUrl}/social-posts`;
						options.body = {
							posts,
							status,
							approvalStatus,
						};

						// Add controls if any were set
						if (Object.keys(controls).length > 0) {
							(options.body as IDataObject).controls = controls;
						}

						responseData = await this.helpers.httpRequestWithAuthentication.call(this, 'postFastApi', options);
					} else if (operation === 'getAnalytics') {
						const filters = this.getNodeParameter('analyticsFilters', i) as IDataObject;

						const qs: IDataObject = {};

						if (filters.platforms && Array.isArray(filters.platforms) && filters.platforms.length > 0) {
							qs.platforms = filters.platforms.join(',');
						}

						const socialMediaIds = splitList(filters.socialMediaIds);
						if (socialMediaIds.length > 0) {
							qs.socialMediaIds = socialMediaIds.join(',');
						}

						if (this.getNode().typeVersion >= 1.1) {
							qs.startDate = toIsoDate(this.getNodeParameter('startDate', i));
							qs.endDate = toIsoDate(this.getNodeParameter('endDate', i));
						} else {
							// Version 1 keeps the dates in Filters as from/to, so saved workflows keep working
							if (filters.from) {
								qs.startDate = toIsoDate(filters.from);
							}
							if (filters.to) {
								qs.endDate = toIsoDate(filters.to);
							}
						}

						options.url = `${baseUrl}/social-posts/analytics`;
						options.qs = qs;

						responseData = await this.helpers.httpRequestWithAuthentication.call(this, 'postFastApi', options);
						if (responseData.data) {
							responseData = responseData.data;
						}
					} else if (operation === 'getMany') {
						const returnAll = this.getNodeParameter('returnAll', i) as boolean;
						const filters = this.getNodeParameter('filters', i) as IDataObject;

						const qs: IDataObject = {};

						// Handle pagination
						if (returnAll) {
							qs.limit = 50; // Maximum allowed
						} else {
							qs.limit = this.getNodeParameter('limit', i) as number;
						}

						// Add page parameter
						if (filters.page !== undefined) {
							qs.page = filters.page;
						} else {
							qs.page = 0;
						}

						// Add platform filter
						if (filters.platforms && Array.isArray(filters.platforms) && filters.platforms.length > 0) {
							qs.platforms = filters.platforms.join(',');
						}

						// Add status filter
						if (filters.statuses && Array.isArray(filters.statuses) && filters.statuses.length > 0) {
							qs.statuses = filters.statuses.join(',');
						}

						// Add account and post ID filters
						const socialMediaIds = splitList(filters.socialMediaIds);
						if (socialMediaIds.length > 0) {
							qs.socialMediaIds = socialMediaIds.join(',');
						}
						const ids = splitList(filters.ids);
						if (ids.length > 0) {
							qs.ids = ids.join(',');
						}

						// Add date filters
						if (filters.from) {
							qs.from = toIsoDate(filters.from);
						}
						if (filters.to) {
							qs.to = toIsoDate(filters.to);
						}

						options.url = `${baseUrl}/social-posts`;
						options.qs = qs;

						if (returnAll) {
							// Handle pagination to get all results
							const allData: IDataObject[] = [];
							let hasNextPage = true;
							let currentPage = 0;

							while (hasNextPage) {
								(options.qs as IDataObject).page = currentPage;
								const response = await this.helpers.httpRequestWithAuthentication.call(this, 'postFastApi', options);

								if (response.data && Array.isArray(response.data)) {
									allData.push(...response.data);
								}

								hasNextPage = response.pageInfo?.hasNextPage || false;
								currentPage++;

								// Safety limit to prevent infinite loops
								if (currentPage > 100) break;
							}

							responseData = allData;
						} else {
							responseData = await this.helpers.httpRequestWithAuthentication.call(this, 'postFastApi', options);
							// Extract just the data array if it exists
							if (responseData.data) {
								responseData = responseData.data;
							}
						}
					} else if (operation === 'delete') {
						const postId = this.getNodeParameter('postId', i) as string;

						options.method = 'DELETE';
						options.url = `${baseUrl}/social-posts/${postId}`;

						responseData = await this.helpers.httpRequestWithAuthentication.call(this, 'postFastApi', options);
					} else if (operation === 'deleteMany') {
						const ids = splitList(this.getNodeParameter('postIds', i));
						if (ids.length === 0 || ids.length > 100) {
							throw new NodeOperationError(this.getNode(), `Post IDs must list 1 to 100 posts (got ${ids.length})`, {
								itemIndex: i,
							});
						}

						options.method = 'POST';
						options.url = `${baseUrl}/social-posts/bulk-delete`;
						options.body = { ids };

						responseData = await this.helpers.httpRequestWithAuthentication.call(this, 'postFastApi', options);
					}
				}

				// Handle response data
				if (Array.isArray(responseData)) {
					for (const item of responseData) {
						returnData.push({ json: item, pairedItem: { item: i } });
					}
				} else if (responseData && typeof responseData === 'object') {
					returnData.push({ json: responseData, pairedItem: { item: i } });
				} else {
					returnData.push({ json: { response: responseData }, pairedItem: { item: i } });
				}
			} catch (error) {
				// Input checks above already say what is wrong (new NodeOperationError() returns the same instance)
				if (error instanceof NodeOperationError) {
					if (this.continueOnFail()) {
						returnData.push({ json: { error: error.message }, pairedItem: { item: i } });
						continue;
					}
					throw new NodeOperationError(this.getNode(), error, { itemIndex: i });
				}

				// httpRequestWithAuthentication throws NodeApiError: there is no .response, the status is a
				// string in httpCode ('429', or a network code like 'ECONNREFUSED'), the response body is in context.data
				const err = error as NodeApiError;
				const httpCode = String(err.httpCode ?? '');
				const isHttpError = /^\d{3}$/.test(httpCode);

				// Build error message
				let errorMessage: string;
				const errorDescription: string = `Operation: ${resource}.${operation}`;

				if (isHttpError) {
					const body = (err.context?.data ?? {}) as IDataObject;
					const bodyMessage = Array.isArray(body.message) ? body.message.join('; ') : (body.message as string | undefined);
					// An error without text of its own gets only the status name ("Bad Request") as description
					const bodyDescription =
						typeof body.description === 'string' && !GENERIC_STATUS_TEXT.test(body.description) ? body.description : undefined;
					// PostFast's own errors send a code in message (contentLength.x) and the readable text in description;
					// other refusals, validation included, send the text in message
					const isCode = typeof bodyMessage === 'string' && /^[\w-]+(\.[\w-]+)+$/.test(bodyMessage);
					const apiMessage = (isCode ? bodyDescription ?? bodyMessage : bodyMessage ?? bodyDescription) ?? err.message;

					if (httpCode === '401') {
						errorMessage = 'Authentication failed. Please check your API key in the PostFast credentials.';
					} else if (httpCode === '404') {
						errorMessage = 'Resource not found. Please check the endpoint or ID.';
					} else if (httpCode === '429') {
						// A limit of one connected account (inbox replies) says which limit and when it frees up
						errorMessage =
							isCode && bodyDescription
								? `Rate limit exceeded: ${bodyDescription}`
								: 'Rate limit exceeded for this endpoint. Wait before retrying (see the limits in the README).';
					} else if (httpCode === '400') {
						errorMessage = `Invalid request: ${apiMessage}`;
					} else {
						errorMessage = `PostFast API Error (${httpCode}): ${apiMessage}`;
					}
				} else if (httpCode === 'ECONNREFUSED' || httpCode === 'ENOTFOUND') {
					errorMessage = 'Cannot connect to PostFast API. Please check your API key and network connection.';
				} else {
					errorMessage = `Unexpected error during ${operation}: ${err.message || 'Unknown error'}`;
				}

				// Handle continueOnFail
				if (this.continueOnFail()) {
					returnData.push({
						json: { error: errorMessage },
						pairedItem: { item: i },
					});
					continue;
				}

				// Throw appropriate error type
				if (isHttpError) {
					// new NodeApiError() hands an existing NodeApiError back unchanged and ignores the options, so set them on it too
					err.message = errorMessage;
					err.description = errorDescription;
					err.context = { ...err.context, itemIndex: i };
					throw new NodeApiError(this.getNode(), error as JsonObject, {
						message: errorMessage,
						description: errorDescription,
						httpCode,
						itemIndex: i,
					});
				} else {
					throw new NodeOperationError(this.getNode(), errorMessage, {
						description: errorDescription,
						itemIndex: i,
					});
				}
			}
		}

		return [returnData];
	}
}