/** types.ts 页面下沉所需的宿主契约 by:Leftyer dt:2024-08-06 */

import type { ExportApiResult, ExportRequest } from '../util';
import type { SaveFileBoxQuery } from '../components/ExportPlugin';

/** 按钮级授权判定 */
export type PermisCheck = (menuTag: string, actionCode: string) => boolean;

/** 服务端返回结构 */
export interface ViewApiResult<T = unknown> { code?: number; message?: string; data?: T; }

/** 分页数据 */
export interface PageResult<T> { list?: T[]; total?: number; }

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
export interface LogRecord { id: string; logTitle?: string; logDescription?: string; operatorInfo?: { accountNo?: string } | null; logLevel?: number; logType?: number; ctime?: string; remark?: string; }

/** 日志查询 */
export interface LogQuery { keyword?: string; logLevel?: number; logType?: number; ctimeStart?: string; ctimeEnd?: string; pageIndex?: number; pageSize?: number; idIn?: string[]; }

/** 日志页参数 */
export interface LogInfoViewProps extends ListPageApi<LogRecord, LogQuery>, ExportApiSet {
    /** 按钮级授权判定 */
    can: PermisCheck;
}

/** 字典记录 */
export interface DictRecord { id: string; dickey?: string; dicVal?: string; dicType?: number; sortOrder?: number; ctime?: string; remark?: string; }

/** 字典查询 */
export interface DictQuery { dickeyLike?: string; dicValLike?: string; dicType?: number; pageIndex?: number; pageSize?: number; idIn?: string[]; }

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
export interface ActionRecord { id: string; actCode?: string; actName?: string; resourceType?: number; bitFlag?: number; groupType?: number; sortOrder?: number; ctime?: string; remark?: string; }

/** 操作/权限位查询 */
export interface ActionQuery { actNameLike?: string; actCodeLike?: string; resourceType?: number; groupType?: number; pageIndex?: number; pageSize?: number; idIn?: string[]; }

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
export interface ApprovalRecord { id: string; bizId?: string; approver?: string; approvalAction?: number; approvalStatus?: number; approvalComment?: string; ctime?: string; }

/** 审批记录查询 */
export interface ApprovalRecordQuery { bizIdLike?: string; approvalAction?: number; pageIndex?: number; pageSize?: number; }

/** 审批记录页参数 */
export interface ApprovalRecordViewProps {
    /** 分页查询 */
    getPage: (query: ApprovalRecordQuery) => Promise<ViewApiResult>;
    /** 用户下拉，用于把审批人 ID 显示成账号 */
    getUserList: () => Promise<ViewApiResult>;
}

/** 审批链 */
export interface ApprovalFlow { id: string; flowName?: string; bizType?: number; orgId?: string; ctime?: string; }

/** 审批节点 */
export interface ApprovalFlowNode { id?: string; flowId?: string; nodeName?: string; nodeType?: number; approverType?: number; orgIds?: string; userIds?: string; }

/** 审批链查询 */
export interface ApprovalFlowQuery { flowNameLike?: string; bizType?: number; pageIndex?: number; pageSize?: number; }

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
export interface ApprovalTask { id: string; bizId?: string; approvalStatus?: number; taskStatus?: number; ctime?: string; taskDoneTime?: string; }

/** 待办查询 */
export interface ApprovalTaskQuery { bizIdLike?: string; taskStatus?: number; pageIndex?: number; pageSize?: number; }

/** 审批实例 */
export interface ApprovalBiz { id: string; bizId?: string; approvalType?: number; approvalStatus?: number; ctime?: string; }

/** 审批实例查询 */
export interface ApprovalBizQuery { operator?: string; pageIndex?: number; pageSize?: number; }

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