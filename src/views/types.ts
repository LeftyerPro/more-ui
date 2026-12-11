/** types.ts 页面下沉所需的宿主契约 by:Leftyer dt:2024-08-06 */

import type { ExportApiResult, ExportRequest, TagItem, CategoryRecord, OrgRecord, RoleRecord, RolePermisRecord, UserRecord, Rec } from '../util';
import type { BizApprovalDto as KitBizApprovalDto, BizApprovalFlowDto as KitBizApprovalFlowDto, BizApprovalFlowNodeDto as KitBizApprovalFlowNodeDto, BizApprovalFlowQuery as KitBizApprovalFlowQuery, BizApprovalQuery as KitBizApprovalQuery, BizApprovalRecordDto as KitBizApprovalRecordDto, BizApprovalRecordQuery as KitBizApprovalRecordQuery, BizApprovalTaskDto as KitBizApprovalTaskDto, BizApprovalTaskQuery as KitBizApprovalTaskQuery, SysActionDto as KitSysActionDto, SysActionQuery as KitSysActionQuery, SysDictDto as KitSysDictDto, SysDictQuery as KitSysDictQuery, SysLogDto as KitSysLogDto, SysLogQuery as KitSysLogQuery, SysOrgQuery as KitSysOrgQuery, SysRoleQuery as KitSysRoleQuery, SysUserQuery as KitSysUserQuery } from '../kitTypes.generated';
import type { SaveFileBoxQuery } from '../components/ExportPlugin';
import type { APIResult, MenuQuery } from '../transport';

/** 按钮级授权判定 */
export type PermisCheck = (menuTag: string, actionCode: string) => boolean;

/** 服务端返回结构：与 transport 同源，不再重复定义 */
export type ViewApiResult<T = unknown> = APIResult<T>;

/** 列表页接口集 */
export interface ListPageApi<T, Q> {
    /** 分页查询，返回体由页面用 resData 解析 */
    getPage: (query: Q) => Promise<ViewApiResult>;
    /** 全量查询，供导出使用 */
    getList: (query: Q) => Promise<ViewApiResult<unknown>>;
    /** 单条删除 */
    remove: (id: string) => Promise<ViewApiResult>;
    /** 批量删除 */
    batchRemove: (ids: string[]) => Promise<ViewApiResult>;
    /** 新增 */
    add?: (dto: T) => Promise<ViewApiResult>;
    /** 编辑 */
    edit?: (dto: T) => Promise<ViewApiResult>;
}

/** 导出接口集 */
export interface ExportApiSet {
    /** 后端导出函数 */
    exportFn: (request: ExportRequest) => Promise<ExportApiResult>;
    /** 导出到指定路径 */
    exportAndSaveFn?: (request: ExportRequest, destPath: string) => Promise<ExportApiResult>;
    /** 另存为对话框 */
    saveFileBoxFn?: (query: SaveFileBoxQuery) => Promise<string>;
}

/** 日志记录 */
export type LogRecord = Rec<KitSysLogDto, 'id' | 'logTitle' | 'logDescription' | 'operatorInfo' | 'logLevel' | 'logType' | 'ctime' | 'remark'>;

/** 日志查询 */
export type LogQuery = Pick<KitSysLogQuery, 'keyword' | 'logLevel' | 'logType' | 'ctimeStart' | 'ctimeEnd' | 'pageIndex' | 'pageSize' | 'idIn'>;

/** 日志页参数 */
export interface LogInfoViewProps extends ListPageApi<LogRecord, LogQuery>, ExportApiSet {
    /** 按钮级授权判定 */
    can: PermisCheck;
}

/** 字典记录 */
export type DictRecord = Rec<KitSysDictDto, 'id' | 'dickey' | 'dicVal' | 'dicType' | 'sortOrder' | 'ctime' | 'remark'>;

/** 字典查询 */
export type DictQuery = Pick<KitSysDictQuery, 'dickeyLike' | 'dicValLike' | 'dicType' | 'pageIndex' | 'pageSize' | 'idIn'>;

/** 字典页参数 */
export interface DictInfoViewProps extends ListPageApi<DictRecord, DictQuery>, ExportApiSet {
    /** 按钮级授权判定 */
    can: PermisCheck;
    /** 新增 */
    add: (dto: DictRecord) => Promise<ViewApiResult>;
    /** 编辑 */
    edit: (dto: DictRecord) => Promise<ViewApiResult>;
}

/** 操作/权限位记录 */
export type ActionRecord = Rec<KitSysActionDto, 'id' | 'actCode' | 'actName' | 'resourceType' | 'bitFlag' | 'groupType' | 'sortOrder' | 'ctime' | 'remark'>;

/** 操作/权限位查询 */
export type ActionQuery = Pick<KitSysActionQuery, 'actNameLike' | 'actCodeLike' | 'resourceType' | 'groupType' | 'pageIndex' | 'pageSize' | 'idIn'>;

/** 操作/权限位页参数 */
export interface ActionInfoViewProps extends ListPageApi<ActionRecord, ActionQuery>, ExportApiSet {
    /** 按钮级授权判定 */
    can: PermisCheck;
    /** 新增 */
    add: (dto: ActionRecord) => Promise<ViewApiResult>;
    /** 编辑 */
    edit: (dto: ActionRecord) => Promise<ViewApiResult>;
}
/** 审批记录 */
export type ApprovalRecord = Rec<KitBizApprovalRecordDto, 'id' | 'bizId' | 'approver' | 'approvalAction' | 'approvalStatus' | 'approvalComment' | 'ctime'>;

/** 审批记录查询 */
export type ApprovalRecordQuery = Pick<KitBizApprovalRecordQuery, 'bizIdLike' | 'approvalAction' | 'pageIndex' | 'pageSize'>;

/** 审批记录页参数 */
export interface ApprovalRecordViewProps {
    /** 分页查询 */
    getPage: (query: ApprovalRecordQuery) => Promise<ViewApiResult>;
    /** 用户下拉，用于把审批人 ID 显示成账号 */
    getUserList: () => Promise<ViewApiResult>;
}

/** 审批链 */
export type ApprovalFlow = Rec<KitBizApprovalFlowDto, 'id' | 'flowName' | 'bizType' | 'orgId' | 'ctime'>;

/** 审批节点 */
export type ApprovalFlowNode = Partial<Pick<KitBizApprovalFlowNodeDto, 'id' | 'flowId' | 'nodeName' | 'nodeType' | 'approverType' | 'orgIds' | 'userIds'>>;

/** 审批链查询 */
export type ApprovalFlowQuery = Pick<KitBizApprovalFlowQuery, 'flowNameLike' | 'bizType' | 'pageIndex' | 'pageSize'>;

/** 下拉项 */
export interface SelectOption { value: string; label: string; }

/** 审批链页参数 */
export interface ApprovalFlowViewProps {
    /** 按钮级授权判定 */
    can: PermisCheck;
    /** 分页查询 */
    getPage: (query: ApprovalFlowQuery) => Promise<ViewApiResult>;
    /** 节点列表 */
    getNodeList: (flowId: string) => Promise<ViewApiResult>;
    /** 保存审批链与节点 */
    save: (flow: ApprovalFlow, nodes: ApprovalFlowNode[]) => Promise<ViewApiResult>;
    /** 删除审批链 */
    remove: (id: string) => Promise<ViewApiResult>;
    /** 组织下拉 */
    getOrgList: () => Promise<ViewApiResult>;
    /** 人员下拉 */
    getUserList: () => Promise<ViewApiResult>;
}

/** 待办任务 */
export type ApprovalTask = Rec<KitBizApprovalTaskDto, 'id' | 'bizId' | 'approvalStatus' | 'taskStatus' | 'ctime' | 'taskDoneTime'>;

/** 待办查询 */
export type ApprovalTaskQuery = Pick<KitBizApprovalTaskQuery, 'bizIdLike' | 'taskStatus' | 'pageIndex' | 'pageSize'>;

/** 审批实例 */
export type ApprovalBiz = Rec<KitBizApprovalDto, 'id' | 'bizId' | 'approvalType' | 'approvalStatus' | 'ctime'>;

/** 审批实例查询 */
export type ApprovalBizQuery = Pick<KitBizApprovalQuery, 'operator' | 'pageIndex' | 'pageSize'>;

/** 待办页参数 */
export interface ApprovalTaskViewProps {
    /** 按钮级授权判定 */
    can: PermisCheck;
    /** 当前用户 ID，用于「我发起的」 */
    currentUserId?: string;
    /** 我的待办/已办 */
    getTaskPage: (query: ApprovalTaskQuery) => Promise<ViewApiResult>;
    /** 我发起的审批实例 */
    getBizPage: (query: ApprovalBizQuery) => Promise<ViewApiResult>;
    /** 提交申请 */
    submit: (bizId: string, bizType: number) => Promise<ViewApiResult>;
    /** 同意或驳回 */
    approve: (taskId: string, agree: boolean, comment: string) => Promise<ViewApiResult>;
    /** 撤回 */
    withdraw: (bizId: string, comment: string) => Promise<ViewApiResult>;
}
/** 组织查询 */
export type OrgQuery = Pick<KitSysOrgQuery, 'idIn'>;

/** 组织页参数 */
export interface OrgInfoViewProps extends ExportApiSet {
    /** 按钮级授权判定 */
    can: PermisCheck;
    /** 全量组织列表 */
    getList: (query: OrgQuery) => Promise<ViewApiResult>;
    /** 新增 */
    add: (dto: OrgRecord) => Promise<ViewApiResult>;
    /** 编辑 */
    edit: (dto: OrgRecord) => Promise<ViewApiResult>;
    /** 单条删除 */
    remove: (id: string) => Promise<ViewApiResult>;
    /** 批量删除 */
    batchRemove: (ids: string[]) => Promise<ViewApiResult>;
}

/** 菜单查询，已在传输层定义，此处再导出保持既有引用 */
export type { MenuQuery };

/** 菜单页参数 */
export interface MenuInfoViewProps extends ExportApiSet {
    /** 按钮级授权判定 */
    can: PermisCheck;
    /** 菜单类型文案，各端不同 */
    categoryTypeMap: Record<number, TagItem>;
    /** 全量菜单列表 */
    getList: (query: MenuQuery) => Promise<ViewApiResult>;
    /** 新增 */
    add: (dto: CategoryRecord) => Promise<ViewApiResult>;
    /** 编辑 */
    edit: (dto: CategoryRecord) => Promise<ViewApiResult>;
    /** 单条删除 */
    remove: (id: string) => Promise<ViewApiResult>;
    /** 批量删除 */
    batchRemove: (ids: string[]) => Promise<ViewApiResult>;
}

/** 用户查询，keyword 为视图侧全字段模糊检索，后端 Dto 无此字段故单独补 */
export type UserQuery = Pick<KitSysUserQuery, 'accountLike' | 'phoneLike' | 'wkNoLike' | 'isActive' | 'accountType' | 'pageIndex' | 'pageSize' | 'idIn'> & { keyword?: string };

/** 用户页参数 */
export interface UserInfoViewProps extends ExportApiSet {
    /** 按钮级授权判定 */
    can: PermisCheck;
    /** 当前登录用户 ID，仅本人可改头像 */
    currentUserId?: string;
    /** 分页查询 */
    getPage: (query: UserQuery) => Promise<ViewApiResult>;
    /** 新增 */
    add: (dto: UserRecord) => Promise<ViewApiResult>;
    /** 编辑 */
    edit: (dto: UserRecord) => Promise<ViewApiResult>;
    /** 单条删除 */
    remove: (id: string) => Promise<ViewApiResult>;
    /** 批量删除 */
    batchRemove: (ids: string[]) => Promise<ViewApiResult>;
    /** 用户已绑定的组织与角色 */
    getOrgRole: (userId: string) => Promise<ViewApiResult>;
    /** 全部组织 */
    getOrgList: () => Promise<ViewApiResult>;
    /** 全部角色 */
    getRoleList: () => Promise<ViewApiResult>;
    /** 绑定组织与角色 */
    bindOrgRoles: (userId: string, orgIds: string[], roleIds: string[]) => Promise<ViewApiResult>;
    /** 上传头像，返回新路径 */
    upAvatar: (userId: string, base64: string, ext: string) => Promise<ViewApiResult>;
}

/** 角色查询 */
export type RoleQuery = Pick<KitSysRoleQuery, 'roleNameLike' | 'roleCodeLike' | 'pageIndex' | 'pageSize' | 'idIn'>;

/** 角色页参数 */
export interface RoleInfoViewProps extends ExportApiSet {
    /** 按钮级授权判定 */
    can: PermisCheck;
    /** 当前账号类型，1 为 root */
    accountType?: number;
    /** 分页查询 */
    getPage: (query: RoleQuery) => Promise<ViewApiResult>;
    /** 全量查询，供导出使用 */
    getList: (query: RoleQuery) => Promise<ViewApiResult>;
    /** 新增 */
    add: (dto: RoleRecord) => Promise<ViewApiResult>;
    /** 编辑 */
    edit: (dto: RoleRecord) => Promise<ViewApiResult>;
    /** 单条删除 */
    remove: (id: string) => Promise<ViewApiResult>;
    /** 批量删除 */
    batchRemove: (ids: string[]) => Promise<ViewApiResult>;
    /** 菜单分类，用于构建权限树，需支持按类型过滤 */
    getCategoryList: (query?: Record<string, unknown>) => Promise<ViewApiResult>;
    /** 全部权限位 */
    getActionList: () => Promise<ViewApiResult>;
    /** 角色已有权限 */
    getPermisList: (roleId: string) => Promise<ViewApiResult>;
    /** 单事务整体替换角色权限，保存矩阵的唯一入口 */
    replacePermis: (roleId: string, items: RolePermisRecord[]) => Promise<ViewApiResult>;
    /** 全部组织，用于自定义数据范围 */
    getOrgList: () => Promise<ViewApiResult>;
    /** 权限保存后的回调，用于刷新当前用户权限 */
    onPermisSaved?: () => void;
}