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