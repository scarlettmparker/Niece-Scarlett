export var AccountStatus;
(function (AccountStatus) {
    AccountStatus["Active"] = "ACTIVE";
    AccountStatus["Deactivated"] = "DEACTIVATED";
    AccountStatus["Pending"] = "PENDING";
    AccountStatus["Suspended"] = "SUSPENDED";
})(AccountStatus || (AccountStatus = {}));
export var CefrLevel;
(function (CefrLevel) {
    CefrLevel["A1"] = "A1";
    CefrLevel["A2"] = "A2";
    CefrLevel["B1"] = "B1";
    CefrLevel["B2"] = "B2";
    CefrLevel["C1"] = "C1";
    CefrLevel["C2"] = "C2";
})(CefrLevel || (CefrLevel = {}));
export var DeviceStatus;
(function (DeviceStatus) {
    DeviceStatus["Active"] = "ACTIVE";
    DeviceStatus["Expired"] = "EXPIRED";
    DeviceStatus["Suspended"] = "SUSPENDED";
})(DeviceStatus || (DeviceStatus = {}));
export var EntryStatus;
(function (EntryStatus) {
    EntryStatus["Active"] = "ACTIVE";
    EntryStatus["Archived"] = "ARCHIVED";
})(EntryStatus || (EntryStatus = {}));
export var ErrorDetail;
(function (ErrorDetail) {
    /**
     * The deadline expired before the operation could complete.
     *
     * For operations that change the state of the system, this error
     * may be returned even if the operation has completed successfully.
     * For example, a successful response from a server could have been
     * delayed long enough for the deadline to expire.
     *
     * HTTP Mapping: 504 Gateway Timeout
     * Error Type: UNAVAILABLE
     */
    ErrorDetail["DeadlineExceeded"] = "DEADLINE_EXCEEDED";
    /**
     * The server detected that the client is exhibiting a behavior that
     * might be generating excessive load.
     *
     * HTTP Mapping: 420 Enhance Your Calm
     * Error Type: UNAVAILABLE
     */
    ErrorDetail["EnhanceYourCalm"] = "ENHANCE_YOUR_CALM";
    /**
     * The requested field is not found in the schema.
     *
     * This differs from `NOT_FOUND` in that `NOT_FOUND` should be used when a
     * query is valid, but is unable to return a result (if, for example, a
     * specific video id doesn't exist). `FIELD_NOT_FOUND` is intended to be
     * returned by the server to signify that the requested field is not known to exist.
     * This may be returned in lieu of failing the entire query.
     * See also `PERMISSION_DENIED` for cases where the
     * requested field is invalid only for the given user or class of users.
     *
     * HTTP Mapping: 404 Not Found
     * Error Type: BAD_REQUEST
     */
    ErrorDetail["FieldNotFound"] = "FIELD_NOT_FOUND";
    /**
     * The client specified an invalid argument.
     *
     * Note that this differs from `FAILED_PRECONDITION`.
     * `INVALID_ARGUMENT` indicates arguments that are problematic
     * regardless of the state of the system (e.g., a malformed file name).
     *
     * HTTP Mapping: 400 Bad Request
     * Error Type: BAD_REQUEST
     */
    ErrorDetail["InvalidArgument"] = "INVALID_ARGUMENT";
    /**
     * The provided cursor is not valid.
     *
     * The most common usage for this error is when a client is paginating
     * through a list that uses stateful cursors. In that case, the provided
     * cursor may be expired.
     *
     * HTTP Mapping: 404 Not Found
     * Error Type: NOT_FOUND
     */
    ErrorDetail["InvalidCursor"] = "INVALID_CURSOR";
    /**
     * Unable to perform operation because a required resource is missing.
     *
     * Example: Client is attempting to refresh a list, but the specified
     * list is expired. This requires an action by the client to get a new list.
     *
     * If the user is simply trying GET a resource that is not found,
     * use the NOT_FOUND error type. FAILED_PRECONDITION.MISSING_RESOURCE
     * is to be used particularly when the user is performing an operation
     * that requires a particular resource to exist.
     *
     * HTTP Mapping: 400 Bad Request or 500 Internal Server Error
     * Error Type: FAILED_PRECONDITION
     */
    ErrorDetail["MissingResource"] = "MISSING_RESOURCE";
    /**
     * Service Error.
     *
     * There is a problem with an upstream service.
     *
     * This may be returned if a gateway receives an unknown error from a service
     * or if a service is unreachable.
     * If a request times out which waiting on a response from a service,
     * `DEADLINE_EXCEEDED` may be returned instead.
     * If a service returns a more specific error Type, the specific error Type may
     * be returned instead.
     *
     * HTTP Mapping: 502 Bad Gateway
     * Error Type: UNAVAILABLE
     */
    ErrorDetail["ServiceError"] = "SERVICE_ERROR";
    /**
     * Request failed due to network errors.
     *
     * HTTP Mapping: 503 Unavailable
     * Error Type: UNAVAILABLE
     */
    ErrorDetail["TcpFailure"] = "TCP_FAILURE";
    /**
     * Request throttled based on server concurrency limits.
     *
     * HTTP Mapping: 503 Unavailable
     * Error Type: UNAVAILABLE
     */
    ErrorDetail["ThrottledConcurrency"] = "THROTTLED_CONCURRENCY";
    /**
     * Request throttled based on server CPU limits
     *
     * HTTP Mapping: 503 Unavailable.
     * Error Type: UNAVAILABLE
     */
    ErrorDetail["ThrottledCpu"] = "THROTTLED_CPU";
    /**
     * The server detected that the client is exhibiting a behavior that
     * might be generating excessive load.
     *
     * HTTP Mapping: 429 Too Many Requests
     * Error Type: UNAVAILABLE
     */
    ErrorDetail["TooManyRequests"] = "TOO_MANY_REQUESTS";
    /**
     * The operation is not implemented or is not currently supported/enabled.
     *
     * HTTP Mapping: 501 Not Implemented
     * Error Type: BAD_REQUEST
     */
    ErrorDetail["Unimplemented"] = "UNIMPLEMENTED";
    /**
     * Unknown error.
     *
     * This error should only be returned when no other error detail applies.
     * If a client sees an unknown errorDetail, it will be interpreted as UNKNOWN.
     *
     * HTTP Mapping: 500 Internal Server Error
     */
    ErrorDetail["Unknown"] = "UNKNOWN";
})(ErrorDetail || (ErrorDetail = {}));
export var ErrorType;
(function (ErrorType) {
    /**
     * Bad Request.
     *
     * There is a problem with the request.
     * Retrying the same request is not likely to succeed.
     * An example would be a query or argument that cannot be deserialized.
     *
     * HTTP Mapping: 400 Bad Request
     */
    ErrorType["BadRequest"] = "BAD_REQUEST";
    /**
     * The operation was rejected because the system is not in a state
     * required for the operation's execution.  For example, the directory
     * to be deleted is non-empty, an rmdir operation is applied to
     * a non-directory, etc.
     *
     * Service implementers can use the following guidelines to decide
     * between `FAILED_PRECONDITION` and `UNAVAILABLE`:
     *
     * - Use `UNAVAILABLE` if the client can retry just the failing call.
     * - Use `FAILED_PRECONDITION` if the client should not retry until
     * the system state has been explicitly fixed.  E.g., if an "rmdir"
     *      fails because the directory is non-empty, `FAILED_PRECONDITION`
     * should be returned since the client should not retry unless
     * the files are deleted from the directory.
     *
     * HTTP Mapping: 400 Bad Request or 500 Internal Server Error
     */
    ErrorType["FailedPrecondition"] = "FAILED_PRECONDITION";
    /**
     * Internal error.
     *
     * An unexpected internal error was encountered. This means that some
     * invariants expected by the underlying system have been broken.
     * This error code is reserved for serious errors.
     *
     * HTTP Mapping: 500 Internal Server Error
     */
    ErrorType["Internal"] = "INTERNAL";
    /**
     * The requested entity was not found.
     *
     * This could apply to a resource that has never existed (e.g. bad resource id),
     * or a resource that no longer exists (e.g. cache expired.)
     *
     * Note to server developers: if a request is denied for an entire class
     * of users, such as gradual feature rollout or undocumented allowlist,
     * `NOT_FOUND` may be used. If a request is denied for some users within
     * a class of users, such as user-based access control, `PERMISSION_DENIED`
     * must be used.
     *
     * HTTP Mapping: 404 Not Found
     */
    ErrorType["NotFound"] = "NOT_FOUND";
    /**
     * The caller does not have permission to execute the specified
     * operation.
     *
     * `PERMISSION_DENIED` must not be used for rejections
     * caused by exhausting some resource or quota.
     * `PERMISSION_DENIED` must not be used if the caller
     * cannot be identified (use `UNAUTHENTICATED`
     * instead for those errors).
     *
     * This error Type does not imply the
     * request is valid or the requested entity exists or satisfies
     * other pre-conditions.
     *
     * HTTP Mapping: 403 Forbidden
     */
    ErrorType["PermissionDenied"] = "PERMISSION_DENIED";
    /**
     * The request does not have valid authentication credentials.
     *
     * This is intended to be returned only for routes that require
     * authentication.
     *
     * HTTP Mapping: 401 Unauthorized
     */
    ErrorType["Unauthenticated"] = "UNAUTHENTICATED";
    /**
     * Currently Unavailable.
     *
     * The service is currently unavailable.  This is most likely a
     * transient condition, which can be corrected by retrying with
     * a backoff.
     *
     * HTTP Mapping: 503 Unavailable
     */
    ErrorType["Unavailable"] = "UNAVAILABLE";
    /**
     * Unknown error.
     *
     * For example, this error may be returned when
     * an error code received from another address space belongs to
     * an error space that is not known in this address space.  Also
     * errors raised by APIs that do not return enough error information
     * may be converted to this error.
     *
     * If a client sees an unknown errorType, it will be interpreted as UNKNOWN.
     * Unknown errors MUST NOT trigger any special behavior. These MAY be treated
     * by an implementation as being equivalent to INTERNAL.
     *
     * When possible, a more specific error should be provided.
     *
     * HTTP Mapping: 520 Unknown Error
     */
    ErrorType["Unknown"] = "UNKNOWN";
})(ErrorType || (ErrorType = {}));
/** Operators for FilterInput. */
export var FilterOperator;
(function (FilterOperator) {
    FilterOperator["EndsWith"] = "ENDS_WITH";
    FilterOperator["Equals"] = "EQUALS";
    FilterOperator["GreaterThan"] = "GREATER_THAN";
    FilterOperator["GreaterThanOrEqual"] = "GREATER_THAN_OR_EQUAL";
    FilterOperator["In"] = "IN";
    FilterOperator["LessThan"] = "LESS_THAN";
    FilterOperator["LessThanOrEqual"] = "LESS_THAN_OR_EQUAL";
    FilterOperator["Matches"] = "MATCHES";
    FilterOperator["NotEquals"] = "NOT_EQUALS";
    FilterOperator["StartsWith"] = "STARTS_WITH";
})(FilterOperator || (FilterOperator = {}));
export var HubMode;
(function (HubMode) {
    HubMode["Dev"] = "dev";
    HubMode["Serve"] = "serve";
})(HubMode || (HubMode = {}));
/** Status of an item within a checklist entry. */
export var ItemStatus;
(function (ItemStatus) {
    ItemStatus["Complete"] = "COMPLETE";
    ItemStatus["Failed"] = "FAILED";
    ItemStatus["NotNeeded"] = "NOT_NEEDED";
    ItemStatus["NotStarted"] = "NOT_STARTED";
})(ItemStatus || (ItemStatus = {}));
export var PostStatus;
(function (PostStatus) {
    PostStatus["Active"] = "ACTIVE";
    PostStatus["Deleted"] = "DELETED";
    PostStatus["Hidden"] = "HIDDEN";
})(PostStatus || (PostStatus = {}));
export var PrivateNoteVisibility;
(function (PrivateNoteVisibility) {
    PrivateNoteVisibility["Private"] = "PRIVATE";
    PrivateNoteVisibility["Shared"] = "SHARED";
})(PrivateNoteVisibility || (PrivateNoteVisibility = {}));
export var ReaderStatus;
(function (ReaderStatus) {
    ReaderStatus["Active"] = "ACTIVE";
    ReaderStatus["Hidden"] = "HIDDEN";
})(ReaderStatus || (ReaderStatus = {}));
export var ReaderTextStatus;
(function (ReaderTextStatus) {
    ReaderTextStatus["Active"] = "ACTIVE";
    ReaderTextStatus["Archived"] = "ARCHIVED";
})(ReaderTextStatus || (ReaderTextStatus = {}));
export var ReaderVoteTarget;
(function (ReaderVoteTarget) {
    ReaderVoteTarget["Annotation"] = "ANNOTATION";
    ReaderVoteTarget["Comment"] = "COMMENT";
})(ReaderVoteTarget || (ReaderVoteTarget = {}));
/** The kind of checklist entity that owns a detail. */
export var RemoteObjectType;
(function (RemoteObjectType) {
    RemoteObjectType["Entry"] = "ENTRY";
    RemoteObjectType["Item"] = "ITEM";
    RemoteObjectType["Template"] = "TEMPLATE";
})(RemoteObjectType || (RemoteObjectType = {}));
export var RemoteUserType;
(function (RemoteUserType) {
    RemoteUserType["Discord"] = "DISCORD";
})(RemoteUserType || (RemoteUserType = {}));
export var SortDirection;
(function (SortDirection) {
    SortDirection["Asc"] = "ASC";
    SortDirection["Desc"] = "DESC";
})(SortDirection || (SortDirection = {}));
export var SourceKind;
(function (SourceKind) {
    SourceKind["Wikipedia"] = "WIKIPEDIA";
    SourceKind["Wiktionary"] = "WIKTIONARY";
})(SourceKind || (SourceKind = {}));
export var ThreadStatus;
(function (ThreadStatus) {
    ThreadStatus["Active"] = "ACTIVE";
    ThreadStatus["Archived"] = "ARCHIVED";
    ThreadStatus["Locked"] = "LOCKED";
})(ThreadStatus || (ThreadStatus = {}));
/**  Lifecycle state of a torrent download job. */
export var TorrentJobStatus;
(function (TorrentJobStatus) {
    TorrentJobStatus["Cancelled"] = "CANCELLED";
    TorrentJobStatus["Completed"] = "COMPLETED";
    TorrentJobStatus["Downloading"] = "DOWNLOADING";
    TorrentJobStatus["Failed"] = "FAILED";
    TorrentJobStatus["Metadata"] = "METADATA";
    TorrentJobStatus["Paused"] = "PAUSED";
    TorrentJobStatus["Queued"] = "QUEUED";
    TorrentJobStatus["Transcoding"] = "TRANSCODING";
    TorrentJobStatus["Uploading"] = "UPLOADING";
})(TorrentJobStatus || (TorrentJobStatus = {}));
export var VoteValue;
(function (VoteValue) {
    VoteValue["Down"] = "DOWN";
    VoteValue["Up"] = "UP";
})(VoteValue || (VoteValue = {}));
/** Which WordReference dictionary to query. */
export var WordDictionary;
(function (WordDictionary) {
    WordDictionary["English"] = "ENGLISH";
    WordDictionary["GreekEnglish"] = "GREEK_ENGLISH";
})(WordDictionary || (WordDictionary = {}));
/** Which parts of a WordReference word page to include. */
export var WordScope;
(function (WordScope) {
    WordScope["AllTranslations"] = "ALL_TRANSLATIONS";
    WordScope["Compounds"] = "COMPOUNDS";
    WordScope["Examples"] = "EXAMPLES";
    WordScope["RelatedWords"] = "RELATED_WORDS";
})(WordScope || (WordScope = {}));
export const ListBlogPostsPagedDocument = { "kind": "Document", "definitions": [{ "kind": "OperationDefinition", "operation": "query", "name": { "kind": "Name", "value": "listBlogPostsPaged" }, "variableDefinitions": [{ "kind": "VariableDefinition", "variable": { "kind": "Variable", "name": { "kind": "Name", "value": "pagination" } }, "type": { "kind": "NamedType", "name": { "kind": "Name", "value": "PaginationInput" } } }], "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "blogQueries" }, "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "listBlogPosts" }, "arguments": [{ "kind": "Argument", "name": { "kind": "Name", "value": "pagination" }, "value": { "kind": "Variable", "name": { "kind": "Name", "value": "pagination" } } }], "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "items" }, "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "id" } }, { "kind": "Field", "name": { "kind": "Name", "value": "title" } }, { "kind": "Field", "name": { "kind": "Name", "value": "content" } }, { "kind": "Field", "name": { "kind": "Name", "value": "language" } }, { "kind": "Field", "name": { "kind": "Name", "value": "type" }, "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "id" } }, { "kind": "Field", "name": { "kind": "Name", "value": "name" } }] } }] } }, { "kind": "Field", "name": { "kind": "Name", "value": "pageInfo" }, "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "page" } }, { "kind": "Field", "name": { "kind": "Name", "value": "size" } }, { "kind": "Field", "name": { "kind": "Name", "value": "totalPages" } }, { "kind": "Field", "name": { "kind": "Name", "value": "totalCount" } }, { "kind": "Field", "name": { "kind": "Name", "value": "hasNextPage" } }, { "kind": "Field", "name": { "kind": "Name", "value": "hasPreviousPage" } }] } }] } }] } }] } }] };
export const ListBlogPostsByRemoteObjectsDocument = { "kind": "Document", "definitions": [{ "kind": "OperationDefinition", "operation": "query", "name": { "kind": "Name", "value": "listBlogPostsByRemoteObjects" }, "variableDefinitions": [{ "kind": "VariableDefinition", "variable": { "kind": "Variable", "name": { "kind": "Name", "value": "ids" } }, "type": { "kind": "NonNullType", "type": { "kind": "ListType", "type": { "kind": "NonNullType", "type": { "kind": "NamedType", "name": { "kind": "Name", "value": "String" } } } } } }], "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "blogQueries" }, "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "listByRemoteObjects" }, "arguments": [{ "kind": "Argument", "name": { "kind": "Name", "value": "ids" }, "value": { "kind": "Variable", "name": { "kind": "Name", "value": "ids" } } }], "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "id" } }, { "kind": "Field", "name": { "kind": "Name", "value": "title" } }, { "kind": "Field", "name": { "kind": "Name", "value": "content" } }, { "kind": "Field", "name": { "kind": "Name", "value": "language" } }, { "kind": "Field", "name": { "kind": "Name", "value": "type" }, "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "id" } }, { "kind": "Field", "name": { "kind": "Name", "value": "name" } }] } }] } }] } }] } }] };
export const LocateBlogPostDocument = { "kind": "Document", "definitions": [{ "kind": "OperationDefinition", "operation": "query", "name": { "kind": "Name", "value": "locateBlogPost" }, "variableDefinitions": [{ "kind": "VariableDefinition", "variable": { "kind": "Variable", "name": { "kind": "Name", "value": "id" } }, "type": { "kind": "NonNullType", "type": { "kind": "NamedType", "name": { "kind": "Name", "value": "ID" } } } }], "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "blogQueries" }, "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "locateBlogPost" }, "arguments": [{ "kind": "Argument", "name": { "kind": "Name", "value": "id" }, "value": { "kind": "Variable", "name": { "kind": "Name", "value": "id" } } }], "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "id" } }, { "kind": "Field", "name": { "kind": "Name", "value": "title" } }, { "kind": "Field", "name": { "kind": "Name", "value": "content" } }, { "kind": "Field", "name": { "kind": "Name", "value": "language" } }, { "kind": "Field", "name": { "kind": "Name", "value": "type" }, "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "id" } }, { "kind": "Field", "name": { "kind": "Name", "value": "name" } }] } }] } }] } }] } }] };
export const AccessibleCommandIntentsDocument = { "kind": "Document", "definitions": [{ "kind": "OperationDefinition", "operation": "query", "name": { "kind": "Name", "value": "accessibleCommandIntents" }, "variableDefinitions": [{ "kind": "VariableDefinition", "variable": { "kind": "Variable", "name": { "kind": "Name", "value": "remoteUserType" } }, "type": { "kind": "NonNullType", "type": { "kind": "NamedType", "name": { "kind": "Name", "value": "RemoteUserType" } } } }, { "kind": "VariableDefinition", "variable": { "kind": "Variable", "name": { "kind": "Name", "value": "remoteUserId" } }, "type": { "kind": "NonNullType", "type": { "kind": "NamedType", "name": { "kind": "Name", "value": "String" } } } }, { "kind": "VariableDefinition", "variable": { "kind": "Variable", "name": { "kind": "Name", "value": "ownerKey" } }, "type": { "kind": "NonNullType", "type": { "kind": "NamedType", "name": { "kind": "Name", "value": "String" } } } }, { "kind": "VariableDefinition", "variable": { "kind": "Variable", "name": { "kind": "Name", "value": "propertySet" } }, "type": { "kind": "NonNullType", "type": { "kind": "NamedType", "name": { "kind": "Name", "value": "String" } } } }], "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "gaiaQueries" }, "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "accessibleCommandIntents" }, "arguments": [{ "kind": "Argument", "name": { "kind": "Name", "value": "remoteUserType" }, "value": { "kind": "Variable", "name": { "kind": "Name", "value": "remoteUserType" } } }, { "kind": "Argument", "name": { "kind": "Name", "value": "remoteUserId" }, "value": { "kind": "Variable", "name": { "kind": "Name", "value": "remoteUserId" } } }, { "kind": "Argument", "name": { "kind": "Name", "value": "ownerKey" }, "value": { "kind": "Variable", "name": { "kind": "Name", "value": "ownerKey" } } }, { "kind": "Argument", "name": { "kind": "Name", "value": "propertySet" }, "value": { "kind": "Variable", "name": { "kind": "Name", "value": "propertySet" } } }], "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "entryName" } }, { "kind": "Field", "name": { "kind": "Name", "value": "values" } }] } }] } }] } }] };
export const EffectivePermissionsDocument = { "kind": "Document", "definitions": [{ "kind": "OperationDefinition", "operation": "query", "name": { "kind": "Name", "value": "effectivePermissions" }, "variableDefinitions": [{ "kind": "VariableDefinition", "variable": { "kind": "Variable", "name": { "kind": "Name", "value": "remoteUserType" } }, "type": { "kind": "NonNullType", "type": { "kind": "NamedType", "name": { "kind": "Name", "value": "RemoteUserType" } } } }, { "kind": "VariableDefinition", "variable": { "kind": "Variable", "name": { "kind": "Name", "value": "remoteUserId" } }, "type": { "kind": "NonNullType", "type": { "kind": "NamedType", "name": { "kind": "Name", "value": "String" } } } }], "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "gaiaQueries" }, "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "effectivePermissions" }, "arguments": [{ "kind": "Argument", "name": { "kind": "Name", "value": "remoteUserType" }, "value": { "kind": "Variable", "name": { "kind": "Name", "value": "remoteUserType" } } }, { "kind": "Argument", "name": { "kind": "Name", "value": "remoteUserId" }, "value": { "kind": "Variable", "name": { "kind": "Name", "value": "remoteUserId" } } }] }] } }] } }] };
export const PropertySetDocument = { "kind": "Document", "definitions": [{ "kind": "OperationDefinition", "operation": "query", "name": { "kind": "Name", "value": "propertySet" }, "variableDefinitions": [{ "kind": "VariableDefinition", "variable": { "kind": "Variable", "name": { "kind": "Name", "value": "ownerKey" } }, "type": { "kind": "NonNullType", "type": { "kind": "NamedType", "name": { "kind": "Name", "value": "String" } } } }, { "kind": "VariableDefinition", "variable": { "kind": "Variable", "name": { "kind": "Name", "value": "name" } }, "type": { "kind": "NonNullType", "type": { "kind": "NamedType", "name": { "kind": "Name", "value": "String" } } } }, { "kind": "VariableDefinition", "variable": { "kind": "Variable", "name": { "kind": "Name", "value": "entry" } }, "type": { "kind": "NamedType", "name": { "kind": "Name", "value": "String" } } }], "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "gaiaQueries" }, "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "propertySet" }, "arguments": [{ "kind": "Argument", "name": { "kind": "Name", "value": "ownerKey" }, "value": { "kind": "Variable", "name": { "kind": "Name", "value": "ownerKey" } } }, { "kind": "Argument", "name": { "kind": "Name", "value": "name" }, "value": { "kind": "Variable", "name": { "kind": "Name", "value": "name" } } }, { "kind": "Argument", "name": { "kind": "Name", "value": "entry" }, "value": { "kind": "Variable", "name": { "kind": "Name", "value": "entry" } } }] }] } }] } }] };
export const ClassifyTextLevelDocument = { "kind": "Document", "definitions": [{ "kind": "OperationDefinition", "operation": "query", "name": { "kind": "Name", "value": "classifyTextLevel" }, "variableDefinitions": [{ "kind": "VariableDefinition", "variable": { "kind": "Variable", "name": { "kind": "Name", "value": "text" } }, "type": { "kind": "NonNullType", "type": { "kind": "NamedType", "name": { "kind": "Name", "value": "String" } } } }], "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "hadesQueries" }, "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "classifyTextLevel" }, "arguments": [{ "kind": "Argument", "name": { "kind": "Name", "value": "text" }, "value": { "kind": "Variable", "name": { "kind": "Name", "value": "text" } } }], "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "level" } }, { "kind": "Field", "name": { "kind": "Name", "value": "confidence" } }, { "kind": "Field", "name": { "kind": "Name", "value": "probabilities" }, "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "level" } }, { "kind": "Field", "name": { "kind": "Name", "value": "probability" } }] } }, { "kind": "Field", "name": { "kind": "Name", "value": "factors" }, "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "name" } }, { "kind": "Field", "name": { "kind": "Name", "value": "value" } }, { "kind": "Field", "name": { "kind": "Name", "value": "direction" } }, { "kind": "Field", "name": { "kind": "Name", "value": "weight" } }] } }] } }] } }] } }] };
export const DefineWordDocument = { "kind": "Document", "definitions": [{ "kind": "OperationDefinition", "operation": "query", "name": { "kind": "Name", "value": "defineWord" }, "variableDefinitions": [{ "kind": "VariableDefinition", "variable": { "kind": "Variable", "name": { "kind": "Name", "value": "word" } }, "type": { "kind": "NonNullType", "type": { "kind": "NamedType", "name": { "kind": "Name", "value": "String" } } } }, { "kind": "VariableDefinition", "variable": { "kind": "Variable", "name": { "kind": "Name", "value": "scope" } }, "type": { "kind": "ListType", "type": { "kind": "NonNullType", "type": { "kind": "NamedType", "name": { "kind": "Name", "value": "WordScope" } } } } }], "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "hadesQueries" }, "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "defineWord" }, "arguments": [{ "kind": "Argument", "name": { "kind": "Name", "value": "word" }, "value": { "kind": "Variable", "name": { "kind": "Name", "value": "word" } } }, { "kind": "Argument", "name": { "kind": "Name", "value": "scope" }, "value": { "kind": "Variable", "name": { "kind": "Name", "value": "scope" } } }], "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "id" } }, { "kind": "Field", "name": { "kind": "Name", "value": "term" } }, { "kind": "Field", "name": { "kind": "Name", "value": "wordType" } }, { "kind": "Field", "name": { "kind": "Name", "value": "entries" }, "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "id" } }, { "kind": "Field", "name": { "kind": "Name", "value": "term" } }, { "kind": "Field", "name": { "kind": "Name", "value": "wordType" } }, { "kind": "Field", "name": { "kind": "Name", "value": "sense" } }, { "kind": "Field", "name": { "kind": "Name", "value": "translations" }, "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "term" } }, { "kind": "Field", "name": { "kind": "Name", "value": "wordType" } }, { "kind": "Field", "name": { "kind": "Name", "value": "usageNotes" } }] } }, { "kind": "Field", "name": { "kind": "Name", "value": "examples" } }, { "kind": "Field", "name": { "kind": "Name", "value": "note" } }] } }, { "kind": "Field", "name": { "kind": "Name", "value": "compounds" }, "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "id" } }, { "kind": "Field", "name": { "kind": "Name", "value": "term" } }, { "kind": "Field", "name": { "kind": "Name", "value": "wordType" } }, { "kind": "Field", "name": { "kind": "Name", "value": "sense" } }, { "kind": "Field", "name": { "kind": "Name", "value": "translations" }, "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "term" } }, { "kind": "Field", "name": { "kind": "Name", "value": "wordType" } }, { "kind": "Field", "name": { "kind": "Name", "value": "usageNotes" } }] } }, { "kind": "Field", "name": { "kind": "Name", "value": "examples" } }, { "kind": "Field", "name": { "kind": "Name", "value": "note" } }] } }, { "kind": "Field", "name": { "kind": "Name", "value": "relatedWords" }, "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "id" } }, { "kind": "Field", "name": { "kind": "Name", "value": "term" } }, { "kind": "Field", "name": { "kind": "Name", "value": "sourceUrl" } }] } }, { "kind": "Field", "name": { "kind": "Name", "value": "sourceUrl" } }] } }] } }] } }] };
export const ListAnnotationsDocument = { "kind": "Document", "definitions": [{ "kind": "OperationDefinition", "operation": "query", "name": { "kind": "Name", "value": "listAnnotations" }, "variableDefinitions": [{ "kind": "VariableDefinition", "variable": { "kind": "Variable", "name": { "kind": "Name", "value": "textId" } }, "type": { "kind": "NonNullType", "type": { "kind": "NamedType", "name": { "kind": "Name", "value": "ID" } } } }, { "kind": "VariableDefinition", "variable": { "kind": "Variable", "name": { "kind": "Name", "value": "includeHidden" } }, "type": { "kind": "NamedType", "name": { "kind": "Name", "value": "Boolean" } } }, { "kind": "VariableDefinition", "variable": { "kind": "Variable", "name": { "kind": "Name", "value": "pagination" } }, "type": { "kind": "NamedType", "name": { "kind": "Name", "value": "PaginationInput" } } }], "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "hadesQueries" }, "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "annotations" }, "arguments": [{ "kind": "Argument", "name": { "kind": "Name", "value": "textId" }, "value": { "kind": "Variable", "name": { "kind": "Name", "value": "textId" } } }, { "kind": "Argument", "name": { "kind": "Name", "value": "includeHidden" }, "value": { "kind": "Variable", "name": { "kind": "Name", "value": "includeHidden" } } }, { "kind": "Argument", "name": { "kind": "Name", "value": "pagination" }, "value": { "kind": "Variable", "name": { "kind": "Name", "value": "pagination" } } }], "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "items" }, "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "id" } }, { "kind": "Field", "name": { "kind": "Name", "value": "body" } }, { "kind": "Field", "name": { "kind": "Name", "value": "upvotes" } }, { "kind": "Field", "name": { "kind": "Name", "value": "downvotes" } }, { "kind": "Field", "name": { "kind": "Name", "value": "netScore" } }, { "kind": "Field", "name": { "kind": "Name", "value": "replyCount" } }, { "kind": "Field", "name": { "kind": "Name", "value": "author" }, "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "type" } }, { "kind": "Field", "name": { "kind": "Name", "value": "id" } }] } }, { "kind": "Field", "name": { "kind": "Name", "value": "authorProfile" }, "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "discordUsername" } }, { "kind": "Field", "name": { "kind": "Name", "value": "globalName" } }] } }, { "kind": "Field", "name": { "kind": "Name", "value": "createdAt" } }, { "kind": "Field", "name": { "kind": "Name", "value": "updatedAt" } }] } }, { "kind": "Field", "name": { "kind": "Name", "value": "pageInfo" }, "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "page" } }, { "kind": "Field", "name": { "kind": "Name", "value": "size" } }, { "kind": "Field", "name": { "kind": "Name", "value": "totalPages" } }, { "kind": "Field", "name": { "kind": "Name", "value": "totalCount" } }, { "kind": "Field", "name": { "kind": "Name", "value": "hasNextPage" } }, { "kind": "Field", "name": { "kind": "Name", "value": "hasPreviousPage" } }] } }] } }] } }] } }] };
export const ListTextsDocument = { "kind": "Document", "definitions": [{ "kind": "OperationDefinition", "operation": "query", "name": { "kind": "Name", "value": "listTexts" }, "variableDefinitions": [{ "kind": "VariableDefinition", "variable": { "kind": "Variable", "name": { "kind": "Name", "value": "pagination" } }, "type": { "kind": "NamedType", "name": { "kind": "Name", "value": "PaginationInput" } } }], "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "hadesQueries" }, "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "texts" }, "arguments": [{ "kind": "Argument", "name": { "kind": "Name", "value": "pagination" }, "value": { "kind": "Variable", "name": { "kind": "Name", "value": "pagination" } } }], "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "items" }, "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "id" } }, { "kind": "Field", "name": { "kind": "Name", "value": "title" } }, { "kind": "Field", "name": { "kind": "Name", "value": "language" } }, { "kind": "Field", "name": { "kind": "Name", "value": "level" } }, { "kind": "Field", "name": { "kind": "Name", "value": "ownerId" } }, { "kind": "Field", "name": { "kind": "Name", "value": "sourceId" } }, { "kind": "Field", "name": { "kind": "Name", "value": "status" } }] } }, { "kind": "Field", "name": { "kind": "Name", "value": "pageInfo" }, "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "page" } }, { "kind": "Field", "name": { "kind": "Name", "value": "size" } }, { "kind": "Field", "name": { "kind": "Name", "value": "totalPages" } }, { "kind": "Field", "name": { "kind": "Name", "value": "totalCount" } }, { "kind": "Field", "name": { "kind": "Name", "value": "hasNextPage" } }, { "kind": "Field", "name": { "kind": "Name", "value": "hasPreviousPage" } }] } }] } }] } }] } }] };
export const LocateAnnotationDocument = { "kind": "Document", "definitions": [{ "kind": "OperationDefinition", "operation": "query", "name": { "kind": "Name", "value": "locateAnnotation" }, "variableDefinitions": [{ "kind": "VariableDefinition", "variable": { "kind": "Variable", "name": { "kind": "Name", "value": "id" } }, "type": { "kind": "NonNullType", "type": { "kind": "NamedType", "name": { "kind": "Name", "value": "ID" } } } }], "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "hadesQueries" }, "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "annotation" }, "arguments": [{ "kind": "Argument", "name": { "kind": "Name", "value": "id" }, "value": { "kind": "Variable", "name": { "kind": "Name", "value": "id" } } }], "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "id" } }, { "kind": "Field", "name": { "kind": "Name", "value": "body" } }, { "kind": "Field", "name": { "kind": "Name", "value": "upvotes" } }, { "kind": "Field", "name": { "kind": "Name", "value": "downvotes" } }, { "kind": "Field", "name": { "kind": "Name", "value": "netScore" } }, { "kind": "Field", "name": { "kind": "Name", "value": "replyCount" } }, { "kind": "Field", "name": { "kind": "Name", "value": "author" }, "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "type" } }, { "kind": "Field", "name": { "kind": "Name", "value": "id" } }] } }, { "kind": "Field", "name": { "kind": "Name", "value": "authorProfile" }, "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "discordUsername" } }, { "kind": "Field", "name": { "kind": "Name", "value": "globalName" } }] } }, { "kind": "Field", "name": { "kind": "Name", "value": "createdAt" } }, { "kind": "Field", "name": { "kind": "Name", "value": "updatedAt" } }] } }] } }] } }] };
export const LocateTextDocument = { "kind": "Document", "definitions": [{ "kind": "OperationDefinition", "operation": "query", "name": { "kind": "Name", "value": "locateText" }, "variableDefinitions": [{ "kind": "VariableDefinition", "variable": { "kind": "Variable", "name": { "kind": "Name", "value": "id" } }, "type": { "kind": "NonNullType", "type": { "kind": "NamedType", "name": { "kind": "Name", "value": "ID" } } } }], "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "hadesQueries" }, "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "text" }, "arguments": [{ "kind": "Argument", "name": { "kind": "Name", "value": "id" }, "value": { "kind": "Variable", "name": { "kind": "Name", "value": "id" } } }], "selectionSet": { "kind": "SelectionSet", "selections": [{ "kind": "Field", "name": { "kind": "Name", "value": "id" } }, { "kind": "Field", "name": { "kind": "Name", "value": "title" } }, { "kind": "Field", "name": { "kind": "Name", "value": "content" } }, { "kind": "Field", "name": { "kind": "Name", "value": "language" } }, { "kind": "Field", "name": { "kind": "Name", "value": "level" } }, { "kind": "Field", "name": { "kind": "Name", "value": "ownerId" } }, { "kind": "Field", "name": { "kind": "Name", "value": "sourceId" } }, { "kind": "Field", "name": { "kind": "Name", "value": "status" } }, { "kind": "Field", "name": { "kind": "Name", "value": "createdAt" } }, { "kind": "Field", "name": { "kind": "Name", "value": "updatedAt" } }] } }] } }] } }] };
