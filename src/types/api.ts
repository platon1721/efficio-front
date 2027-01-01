// ==================== Auth ====================

export interface LoginRequest {
    email: string;
    password: string;
}

export interface RegisterRequest {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
}

export interface JwtResponse {
    token: string;
    refreshToken: string;
    expiresAt: string;
}

export interface RefreshTokenRequest {
    token: string;
    refreshToken: string;
}

export interface LogoutRequest {
    refreshToken: string;
}

export interface UserInfo {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
    isPlatformAdmin: boolean;
    isGodAdmin: boolean;
}

// ==================== Tenants ====================

export interface Tenant {
    id: string;
    name: string;
    code: string;
    defaultTimeZone: string;
    defaultLocale: string;
    rootDepartmentId: string;
    /** "Active", or "Inactive" while suspended. */
    status: string;
    /** Codes of the modules the company has now. */
    modules: string[];
}

export interface CreateTenantRequest {
    name: string;
    code: string;
    defaultTimeZone?: string;
    defaultLocale?: string;
    /** Email of an existing account; this person becomes the owner. */
    ownerEmail: string;
    modules: string[];
}

export interface UpdateTenantRequest {
    name: string;
    defaultTimeZone?: string;
    defaultLocale?: string;
}

export interface TenantModule {
    id: string;
    tenantRootDepartmentId: string;
    moduleId: string;
    moduleName?: string;
    moduleCode?: string;
    expiresAt?: string;
}

export interface UserTenantMembership {
    id: string;
    tenantRootDepartmentId: string;
    userId: string;
    status: string;
}

// ==================== Warehouses ====================

/** A warehouse is a department of the Warehouse type; the id is the department's. */
export interface Warehouse {
    id: string;
    name: string;
    description?: string;
    /** The department, or the bigger warehouse, it belongs to. */
    parentId?: string;
    parentName?: string;
    /** How many products it keeps. */
    productCount: number;
    hasOpenInventory: boolean;
    canWriteOff: boolean;
    canManage: boolean;
}

/** Where a new warehouse can go. */
export interface WarehousePlace {
    id: string;
    name: string;
    isWarehouse: boolean;
}

/** A product as a warehouse shows it, with what is needed to count it. */
export interface WarehouseItem {
    id: string;
    name: string;
    productTypeId?: string | null;
    /** With the types it is in: "Drinks › Alcohol › Beer". */
    typeName?: string | null;
    barcode?: string | null;
    imageVersion?: string | null;
    isActive: boolean;
    /** Made of other products; counting it adds those. */
    isRecipe: boolean;
    parts?: string | null;
    unitSymbol: string;
    contentQuantity?: number | null;
    contentUnitSymbol?: string | null;
    /** Units an amount can be given in; the first is its own. */
    units: { id: string; symbol: string }[];
    packages: ProductPackage[];
}

export interface InventorySummary {
    id: string;
    number: string;
    name?: string | null;
    /** The shared inventory it is a part of, which completes it. */
    shared?: { id: string; name?: string | null; canOpen: boolean } | null;
    warehouseId: string;
    warehouseName: string;
    isCompleted: boolean;
    comment?: string | null;
    startedAt: string;
    startedBy?: string | null;
    completedAt?: string | null;
    completedBy?: string | null;
    participants: Option[];
    countedProducts: number;
}

export interface InventoryEntry {
    id: string;
    productId: string;
    enteredQuantity: number;
    enteredUnit: string;
    /** In the product's own unit. */
    quantity: number;
    /** Set when it came from counting something made by a recipe. */
    fromRecipe?: string | null;
    enteredBy?: string | null;
    enteredAt: string;
    canRemove: boolean;
}

export interface Inventory extends InventorySummary {
    canManage: boolean;
    /** What can be counted. Empty once completed. */
    items: WarehouseItem[];
    entries: InventoryEntry[];
    totals: {
        productId: string;
        name: string;
        quantity: number;
        unitSymbol: string;
        /** By what is in it, when a piece has a size: "445 cl". */
        content?: string | null;
        /** The number of pieces says little then. */
        mixedSizes: boolean;
        /** How it was entered, for a product with variants. */
        detail?: string | null;
    }[];
}

/** An inventory in the company's list: of one warehouse, or shared by several. */
export interface InventoryListItem {
    id: string;
    number: string;
    name?: string | null;
    comment?: string | null;
    isShared: boolean;
    isCompleted: boolean;
    startedAt: string;
    completedAt?: string | null;
    warehouses: Option[];
}

/** One warehouse of a shared inventory. */
export interface SharedInventoryPart {
    /** The inventory of this warehouse; what is counted goes there. */
    inventoryId: string;
    number: string;
    warehouseId: string;
    warehouseName: string;
    departmentName?: string | null;
    /** Both only while it is open. */
    productCount: number;
    countedProducts: number;
    hasEntries: boolean;
}

export interface SharedInventoryProduct {
    productId: string;
    name: string;
    typeName?: string | null;
    unitSymbol: string;
    /** What is needed to count it and to show its amounts. */
    item: WarehouseItem;
    /** How it was entered, for a product with variants. */
    detail?: string | null;
    total: number;
    /** A warehouse that doesn't keep the product is left out. "counted": entered by itself, not only as a part of a mix. */
    quantities: { inventoryId: string; quantity?: number | null; counted: boolean }[];
}

export interface SharedInventory {
    id: string;
    number: string;
    name: string;
    comment?: string | null;
    isCompleted: boolean;
    startedAt: string;
    completedAt?: string | null;
    completedBy?: string | null;
    participants: Option[];
    canManage: boolean;
    parts: SharedInventoryPart[];
    products: SharedInventoryProduct[];
    /** What can be counted as made. */
    recipes: SharedInventoryProduct[];
}

/** So many of a unit, or of a package of the product. */
export interface CountEntry {
    quantity: number;
    unitId?: string;
    package?: string;
}

// ==================== Products ====================

export type UnitDimension = 'Count' | 'Mass' | 'Volume';

export interface Unit {
    id: string;
    name: string;
    symbol: string;
    dimension: UnitDimension;
    /** How many pieces, grams or milliliters one is. */
    factor: number;
}

export type SaveUnitRequest = Omit<Unit, 'id'>;

export interface ProductType {
    id: string;
    name: string;
    parentTypeId?: string | null;
}

export type SaveProductTypeRequest = Omit<ProductType, 'id'>;

export interface ProductComponent {
    productId: string;
    quantity: number;
    unitId: string;
}

/** What a product also comes in, e.g. a case of 24, or a variant of it, e.g. a flavour. */
export interface ProductPackage {
    name: string;
    /** In the unit the product is counted in. */
    quantity: number;
    /** One piece with a name of its own, not several together. */
    isVariant: boolean;
    /** In an inventory the variant has a field of its own. Otherwise it is counted as the product. */
    countSeparately: boolean;
    /** How much one of the variant holds, when not the same as the product. */
    contentQuantity?: number | null;
    imageVersion?: string | null;
    barcode?: string | null;
}

export interface Product {
    id: string;
    name: string;
    description?: string | null;
    instructions?: string | null;
    productTypeId?: string | null;
    /** The unit it is counted in. */
    unitId: string;
    /** How much one piece holds, e.g. 70 cl. */
    contentQuantity?: number | null;
    contentUnitId?: string | null;
    barcode?: string | null;
    /** Changes with the picture; none without one. */
    imageVersion?: string | null;
    isActive: boolean;
    /** The recipe for one piece. Empty for something bought. */
    components: ProductComponent[];
    packages: ProductPackage[];
}

export type SaveProductRequest = Omit<Product, 'id' | 'imageVersion'>;

// ==================== Departments ====================

export interface Department {
    id: string;
    tenantRootDepartmentId: string;
    name: string;
    description?: string;
    departmentTypeId: string;
    departmentTypeName?: string;
    isWarehouse: boolean;
}

export interface CreateDepartmentRequest {
    name: string;
    description?: string;
    departmentTypeId: string;
    parentDepartmentId: string;
}

export interface UpdateDepartmentRequest {
    name: string;
    description?: string;
    departmentTypeId?: string;
}

export interface DepartmentType {
    id: string;
    tenantRootDepartmentId: string;
    name: string;
    description?: string;
    /** "Warehouse" for the type that comes with the Warehouse module. */
    kind: 'Standard' | 'Warehouse';
}

export interface CreateDepartmentTypeRequest {
    name: string;
    description?: string;
}

export type UpdateDepartmentTypeRequest = CreateDepartmentTypeRequest;

export interface DepartmentLink {
    id: string;
    tenantRootDepartmentId: string;
    parentDepartmentId: string;
    childDepartmentId: string;
    parentDepartmentName?: string;
    childDepartmentName?: string;
    childIsWarehouse: boolean;
    canOpenChild: boolean;
}

export interface CreateDepartmentLinkRequest {
    parentDepartmentId: string;
    childDepartmentId: string;
}

// ==================== Security ====================

export interface Module {
    id: string;
    code: string;
    name: string;
    description?: string;
    isMain: boolean;
    isActive: boolean;
}

export interface Permission {
    id: string;
    moduleId: string;
    moduleName?: string;
    moduleCode?: string;
    key: string;
    name?: string;
    isActive: boolean;
    /** Ordinary work: can be given by someone who doesn't have it. */
    isEveryday: boolean;
    /** Running the company itself: only an administrator gives or takes it. */
    isAdministrative: boolean;
}

// ==================== Errors ====================

export interface ApiError {
    type: string;
    title: string;
    status: number;
    detail?: string;
    errors?: Record<string, string[]>;
}

// ==================== My Context ====================

export interface MyUser {
    id: string;
    email: string;
    isPlatformAdmin: boolean;
    isGodAdmin: boolean;
}

export interface MyWorkDepartment {
    departmentId: string;
    name: string;
    departmentTypeName?: string;
    roleName: string;
    /** What the user may do here (see access/permissions.ts). */
    permissions: string[];
}

export interface MyManagedSubtree {
    rootDepartmentId: string;
    rootDepartmentName: string;
    canManageAll: boolean;
}

export interface MyTenant {
    tenantId: string;
    name: string;
    code: string;
    rootDepartmentId: string;
    modules: string[];
    workDepartments: MyWorkDepartment[];
    managedSubtree: MyManagedSubtree | null;
    access: CompanyAccess;
}

/** Which parts of a company's management the user may open. */
export interface CompanyAccess {
    departments: boolean;
    members: boolean;
    departmentTypes: boolean;
}

/** A person or a department to pick in a form. */
export interface Option {
    id: string;
    name: string;
}

/** An active company member who doesn't work in the department yet. */
export interface MemberCandidate {
    userId: string;
    email: string;
    firstName?: string;
    lastName?: string;
}

export interface AssignableRole {
    id: string;
    name: string;
    canAssign: boolean;
}

export interface MyContext {
    user: MyUser;
    tenants: MyTenant[];
}

export interface MyPermissions {
    departmentId: string;
    isOwner: boolean;
    /** May give and take administration permissions here. */
    isAdministrator: boolean;
    permissions: string[];
}

export interface MyInvitation {
    tenantId: string;
    tenantName: string;
    tenantCode: string;
    tenantRootDepartmentId: string;
    invitedByName?: string;
    invitedAt: string;
}

// ==================== Members ====================

export interface MemberRole {
    departmentId: string;
    departmentName: string;
    roleName: string;
}

export interface TenantMember {
    userId: string;
    email: string;
    firstName?: string;
    lastName?: string;
    status: string;
    roles: MemberRole[];
}

export interface DepartmentMember {
    userId: string;
    email: string;
    firstName?: string;
    lastName?: string;
    roleId: string;
    roleName: string;
    /** Why the user may not change this person's role; null when they may. */
    whyNotChange?: string | null;
}

// ==================== Roles ====================
export interface Role {
    id: string;
    tenantRootDepartmentId: string;
    departmentId: string;
    name: string;
    description?: string;
    departmentName?: string;
    appliesToSubtree: boolean;
    fullAccess: boolean;
    /** The user may change this role, or give it to someone; the reasons when not. */
    canEdit: boolean;
    canAssign: boolean;
    whyNotEdit?: string | null;
    whyNotAssign?: string | null;
}

export interface RoleWithPermissions extends Role {
    permissions: Permission[];
}

export interface CreateRoleRequest {
    departmentId: string;
    name: string;
    description?: string;
    appliesToSubtree: boolean;
}

export interface UpdateRoleRequest {
    name: string;
    description?: string;
    appliesToSubtree: boolean;
}


// ==================== Notifications ====================

export interface Notification {
    id: string;
    type: string;
    title: string;
    message?: string;
    link?: string;
    relatedEntityId?: string;
    isRead: boolean;
    createdAt: string;
}

// ==================== UserLookup ====================

export interface UserLookup {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
}

// ==================== Comments ====================

// Shared comment shape — any comment (feedback, announcement, task) fits this.
export interface Comment {
    id: string;
    body: string;
    authorId: string;
    authorName?: string;
    createdAt: string;
}

// ==================== Feedbacks ====================

export type FeedbackStatus = 'New' | 'Reviewed' | 'InProgress' | 'Closed';

export interface FeedbackDepartmentRef {
    departmentId: string;
    name: string;
}

export interface Feedback {
    id: string;
    title: string;
    body: string;
    tags: string[];
    status: FeedbackStatus;
    authorName?: string;
    authorDepartmentId: string;
    authorDepartmentName?: string;
    createdAt: string;
    reviewedByName?: string;
    reviewedAt?: string;
    closedByName?: string;
    closedAt?: string;
    departments: FeedbackDepartmentRef[];
    /** The task created from this feedback, if any. */
    /** Only the status is set when the user may not see the task. */
    linkedTaskId?: string;
    linkedTaskTitle?: string;
    linkedTaskStatus?: TaskStatus;
    /** The user may close and delete it. */
    canManage: boolean;
    /** The user may give or change the official response. */
    canRespond: boolean;
    /** The user handles it, so they may make a task from it (with the right to create tasks). */
    canMakeTask: boolean;
    /** The user wrote it and nobody has reviewed it yet. */
    canEdit: boolean;
    /** The department's official answer. */
    response?: string;
    respondedByName?: string;
    respondedAt?: string;
}

export interface UpdateFeedbackRequest {
    title: string;
    body: string;
    tags: string[];
}

export interface CreateFeedbackRequest {
    title: string;
    body: string;
    authorDepartmentId: string;
    tags: string[];
    departmentIds: string[];
}

// Feedback uses the shared shape; alias keeps the feedback-api naming.
export type FeedbackComment = Comment;


// ==================== Tasks ====================

export type TaskPriority = 'Low' | 'Medium' | 'High';

/** Stored state. */
export type TaskStatus = 'Open' | 'WaitingForReview' | 'Rejected' | 'Completed' | 'Cancelled' | 'Draft';

/** What users see: Open is split into Scheduled / Active by the start time. */
export type TaskDisplayStatus =
    | 'Scheduled'
    | 'Active'
    | 'WaitingForReview'
    | 'Rejected'
    | 'Completed'
    | 'Cancelled'
    | 'Draft';

export interface TaskPerson {
    userId: string;
    name?: string;
    /** Assignees only: how they got the task. */
    source?: 'Direct' | 'Claimed' | null;
}

export type TaskSubmissionDecision = 'NotRequired' | 'Pending' | 'Approved' | 'Rejected';

export interface TaskSubmission {
    id: string;
    notes?: string;
    decision: TaskSubmissionDecision;
    submittedById: string;
    submittedByName?: string;
    submittedAt: string;
    decidedByName?: string;
    decidedAt?: string;
    decisionComment?: string;
}

export type RecurrenceFrequency = 'Daily' | 'Weekly' | 'Monthly';
export type RecurrenceMonthlyMode = 'DayOfMonth' | 'LastDay' | 'NthWeekday';
export type WeekDay = 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday';

/** How a task repeats. Times of day repeat in timeZoneId. */
export interface Recurrence {
    frequency: RecurrenceFrequency;
    interval: number;
    weekDays: WeekDay[];
    monthlyMode?: RecurrenceMonthlyMode | null;
    monthDay?: number | null;
    /** 1–4 = first…fourth, 5 = last. */
    monthWeek?: number | null;
    monthWeekDay?: WeekDay | null;
    endsOn?: string | null;
    maxOccurrences?: number | null;
    timeZoneId: string;
    // Response only
    id?: string;
    isActive?: boolean;
    anchorDate?: string | null;
}

/** For a repeating task: change only this repeat, or later ones too. */
export type RepeatScope = 'this' | 'following';

export interface Task {
    id: string;
    parentTaskId?: string;
    parentTitle?: string;
    departmentId: string;
    departmentName?: string;

    title: string;
    description?: string;
    /** Effective schedule: a subtask shows its parent's. */
    startAt?: string;
    deadline?: string;

    priority: TaskPriority;
    status: TaskStatus;
    displayStatus: TaskDisplayStatus;
    isOverdue: boolean;
    isContainer: boolean;
    isInPool: boolean;

    assignees: TaskPerson[];
    reviewer?: TaskPerson | null;

    authorId: string;
    authorName?: string;
    createdAt: string;
    completedAt?: string;
    completedByName?: string;
    cancelledAt?: string;
    lastRejectionReason?: string;

    subTaskCount: number;
    subTaskCompletedCount: number;
    subTasks: Task[];
    submissions: TaskSubmission[];

    /** Detail only: requests for more time and the deadline's history. */
    extensionRequests: TaskExtensionRequest[];
    pendingExtension?: TaskExtensionRequest | null;
    deadlineChanges: TaskDeadlineChange[];

    relatedFeedbackId?: string;
    relatedFeedbackTitle?: string;

    /** Top-level repeat: its rule. isRecurring is also set on its subtasks. */
    recurrence?: Recurrence | null;
    occurrenceDate?: string | null;
    isRecurring: boolean;

    canEdit: boolean;
    canAddSubTask: boolean;
    canClaim: boolean;
    canSubmit: boolean;
    canReview: boolean;
    canCancel: boolean;
    canRestore: boolean;
    canDelete: boolean;
    canChangeDeadline: boolean;
    canRequestExtension: boolean;
    canDecideExtension: boolean;
    canPublish: boolean;
    updatedAt?: string;
}

/** The whole draft as the composer holds it; subtasks make it a task with subtasks. */
export interface SaveDraftRequest {
    title: string;
    description?: string;
    departmentId: string;
    startAt?: string;
    deadline?: string;
    priority: TaskPriority;
    assigneeIds: string[];
    reviewerId?: string;
    relatedFeedbackId?: string;
    subTasks: {
        id?: string;
        clientKey: string;
        title: string;
        startAt?: string;
        deadline?: string;
        priority: TaskPriority;
        assigneeIds: string[];
        reviewerId?: string;
    }[];
    recurrence?: Recurrence | null;
}

export interface SaveDraftResponse {
    id: string;
    subTaskIds: Record<string, string>;
    savedAt: string;
}

export interface TaskExtensionRequest {
    id: string;
    proposedDeadline: string;
    reason: string;
    status: 'Pending' | 'Approved' | 'Declined';
    requestedById: string;
    requestedByName?: string;
    requestedAt: string;
    decidedByName?: string;
    decidedAt?: string;
    approvedDeadline?: string;
    decisionComment?: string;
}

export interface TaskDeadlineChange {
    id: string;
    oldDeadline?: string;
    newDeadline: string;
    kind: 'Edited' | 'Extended' | 'RequestApproved';
    reason?: string;
    changedByName?: string;
    changedAt: string;
}

export interface TaskComment {
    id: string;
    parentCommentId?: string;
    body: string;
    isQuestion: boolean;
    isAnswered: boolean;
    authorId: string;
    authorName?: string;
    createdAt: string;
    editedAt?: string;
    canEdit: boolean;
    canDelete: boolean;
    replies: TaskComment[];
}

export interface CreateTaskRequest {
    parentTaskId?: string;
    departmentIds: string[];
    title: string;
    description?: string;
    startAt?: string;
    deadline?: string;
    priority: TaskPriority;
    assigneeIds: string[];
    reviewerId?: string;
    relatedFeedbackId?: string;
    scope?: RepeatScope;
}

export interface CreateTaskResponse {
    ids: string[];
}

export interface UpdateTaskRequest {
    title: string;
    description?: string;
    startAt?: string;
    deadline?: string;
    priority: TaskPriority;
    assigneeIds: string[];
    reviewerId?: string;
    scope?: RepeatScope;
}
