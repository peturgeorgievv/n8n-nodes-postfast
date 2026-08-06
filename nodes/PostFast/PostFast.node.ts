import {
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	NodeApiError,
	NodeConnectionTypes,
	NodeOperationError,
	IDataObject,
	IHttpRequestOptions,
	JsonObject,
} from 'n8n-workflow';

export class PostFast implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'PostFast - Social Media Management',
		name: 'postFast',
		icon: {
			light: 'file:postfast.svg',
			dark: 'file:postfast.dark.svg',
		},
		group: ['transform'],
		version: 1,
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
						description: 'Assign a conversation to a workspace member, or unassign it',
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
						name: 'Get Many',
						value: 'getAll',
						description: 'Get many connected social media accounts',
						action: 'Get many social accounts',
					},
					{
						name: 'Get Pinterest Boards',
						value: 'getPinterestBoards',
						description: 'Get Pinterest boards for a connected account',
						action: 'Get many boards',
					},
					{
						name: 'Get YouTube Playlists',
						value: 'getYoutubePlaylists',
						description: 'Get YouTube playlists for a connected account',
						action: 'Get many playlists',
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
						description: 'Delete a scheduled or failed post',
						action: 'Delete social post',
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
				description: 'MIME type of the file to upload',
			},
			{
				displayName: 'Count',
				name: 'count',
				type: 'number',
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
				description: 'Number of upload URLs to generate (max 8). Video and document content types only allow a count of 1 per request.',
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
						description: 'Filter by platform. The inbox covers comments on TikTok (Business connections), Instagram, Facebook Pages, and Threads.',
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
				displayOptions: {
					show: {
						resource: ['inbox'],
						operation: ['assignConversation'],
					},
				},
				default: '',
				description: 'Workspace user ID to assign the conversation to. Leave empty to unassign.',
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
			// Social Post: Create
			// ===========================
			{
				displayName: 'Status',
				name: 'status',
				type: 'options',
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
								description: 'Text for an automatic first comment, posted ~10 seconds after the post publishes. Supported on Instagram, Facebook, YouTube, Threads, and X. TikTok: only accounts connected via the TikTok Business API. LinkedIn: only accounts connected with the Community Management grant. Not supported on Pinterest, Bluesky, Telegram, or Google Business Profile.',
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
												displayName: 'Key',
												name: 'key',
												type: 'string',
												default: '',
												required: true,
												description: 'S3 key of the uploaded media file (from File > Get Upload URL)',
												placeholder: 'image/a1b2c3d4-e5f6-7890-1234-567890abcdef.jpg',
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
											{
												displayName: 'Sort Order',
												name: 'sortOrder',
												type: 'number',
												default: 0,
												required: true,
												description: 'Order of media in carousel posts',
											},
											{
												displayName: 'Cover Timestamp',
												name: 'coverTimestamp',
												type: 'string',
												default: '',
												description: 'Timestamp in seconds for video thumbnail',
												displayOptions: {
													show: {
														type: ['VIDEO'],
													},
												},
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
								description: 'JSON array of media objects. Each object: { "key": "image/uuid.jpg", "type": "IMAGE", "sortOrder": 0, "coverTimestamp": "" }. Use an expression to pass the array dynamically.',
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
								displayName: 'Social Media Account ID',
								name: 'socialMediaId',
								type: 'string',
								default: '',
								required: true,
								description: 'ID of the connected social media account (get from Social Account > Get Many)',
								placeholder: '550e8400-e29b-41d4-a716-446655440001',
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
						displayName: 'Facebook Reels Collaborators',
						name: 'facebookReelsCollaborators',
						type: 'string',
						default: '',
						description: 'Comma-separated Facebook usernames for Reel collaboration',
						placeholder: 'username1,username2',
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
						displayName: 'Pinterest Board ID',
						name: 'pinterestBoardId',
						type: 'string',
						default: '',
						description: 'Required for Pinterest posts. Get available boards from Social Account > Get Pinterest Boards.',
						placeholder: '1234567890123456789',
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
						description: 'Whether to auto-add music',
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
						description: 'Privacy setting for TikTok post. Deprecated: accounts connected via the TikTok Business API ignore this — videos use the account-default privacy and photos default to public.',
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
						displayName: 'YouTube Category ID',
						name: 'youtubeCategoryId',
						type: 'string',
						default: '',
					},
					{
						displayName: 'YouTube Is Short',
						name: 'youtubeIsShort',
						type: 'boolean',
						default: true,
						description: 'Whether this is a YouTube Short',
					},
					{
						displayName: 'YouTube Made for Kids',
						name: 'youtubeMadeForKids',
						type: 'boolean',
						default: false,
						description: 'Whether the video is designated as made for kids (COPPA compliance)',
					},
					{
						displayName: 'YouTube Playlist ID',
						name: 'youtubePlaylistId',
						type: 'string',
						default: '',
						description: 'YouTube playlist ID to add the video to after publishing. Get available playlists from Social Account > Get YouTube Playlists.',
						placeholder: 'PLrAXtmErZgOeiKm4sgNOknGvNjby9efdf',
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
					{
						displayName: 'From Date',
						name: 'from',
						type: 'dateTime',
						default: '',
						description: 'Filter posts published from this date (ISO 8601)',
					},
					{
						displayName: 'To Date',
						name: 'to',
						type: 'dateTime',
						default: '',
						description: 'Filter posts published until this date (ISO 8601)',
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
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];
		const baseUrl = 'https://api.postfa.st';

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
						if (filters.socialMediaIds) {
							qs.socialMediaIds = filters.socialMediaIds;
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
						const assigneeUserId = this.getNodeParameter('assigneeUserId', i) as string;

						options.method = 'POST';
						options.url = `${baseUrl}/social-inbox/conversations/${conversationId}/assign`;
						// Empty body = unassign (assigneeUserId omitted).
						options.body = assigneeUserId ? { assigneeUserId } : {};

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
										post.mediaItems = mediaArray;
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

						// Add other controls
						Object.keys(controlsInput).forEach((key) => {
							if (!['facebookReelsCollaborators', 'instagramCollaborators', 'youtubeTags'].includes(key) &&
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

						if (filters.socialMediaIds) {
							qs.socialMediaIds = filters.socialMediaIds;
						}

						// BE expects startDate/endDate (node params stay from/to so saved workflows keep working)
						if (filters.from) {
							qs.startDate = filters.from;
						}
						if (filters.to) {
							qs.endDate = filters.to;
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

						// Add date filters
						if (filters.from) {
							qs.from = filters.from;
						}
						if (filters.to) {
							qs.to = filters.to;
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
				const err = error as IDataObject & { response?: IDataObject; code?: string; message?: string };

				// Build error message
				let errorMessage: string;
				const errorDescription: string = `Operation: ${resource}.${operation}`;

				if (err.response) {
					const statusCode = (err.response as IDataObject).statusCode;
					const apiMessage = (err.response as IDataObject & { body?: IDataObject }).body?.message ||
										(err.response as IDataObject & { body?: IDataObject }).body?.error ||
										err.message;

					if (statusCode === 401) {
						errorMessage = 'Authentication failed. Please check your API key in the PostFast credentials.';
					} else if (statusCode === 404) {
						errorMessage = 'Resource not found. Please check the endpoint or ID.';
					} else if (statusCode === 429) {
						errorMessage = 'Rate limit exceeded. Please wait before making more requests. Note: X (Twitter) has a limit of 5 posts per account per day.';
					} else if (statusCode === 400) {
						errorMessage = `Invalid request: ${apiMessage}. Please check your input parameters.`;
					} else {
						errorMessage = `PostFast API Error (${statusCode}): ${apiMessage}`;
					}
				} else if (err.code === 'ECONNREFUSED' || err.code === 'ENOTFOUND') {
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
				if (err.response) {
					throw new NodeApiError(this.getNode(), error as JsonObject, {
						message: errorMessage,
						description: errorDescription,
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