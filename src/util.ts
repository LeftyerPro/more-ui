/** util.ts 共享核心工具：菜单树、头像、图标、常量 by:Leftyer dt:2024-08-06 */

import { createElement, type CSSProperties, type ElementType, type MouseEvent, type MouseEventHandler, type ReactNode } from 'react';
import { Modal, Tag, message, type TablePaginationConfig, type TableProps } from 'antd';
import { MinusSquareOutlined, PlusSquareOutlined } from '@ant-design/icons';
import { ViewStyle } from './styles.js';
import { transport, type APIResult } from './transport.js';
import { errMsg } from './notify.js';
import type { SysActionDto as KitSysActionDto, SysCategoryDto as KitSysCategoryDto, SysOrgDto as KitSysOrgDto, SysRoleDto as KitSysRoleDto, SysRolePermisDto as KitSysRolePermisDto, SysUserDto as KitSysUserDto, SysUserOrgRoleDto as KitSysUserOrgRoleDto } from './kitTypes.generated.js';

/** 视图投影：id 必填，其余字段可选 */
export type Rec<T, K extends keyof T> = Pick<T, Extract<K, 'id'>> & Partial<Pick<T, Exclude<K, 'id'>>>;

/** ===================== 1. 领域模型 ===================== */

/** Tab 项定义 */
export interface GlobalTabItem { key: string; label: string; iconName?: string; closable?: boolean; }

/** 当前组织 */
export interface CurrentOrg { orgId: string; orgName: string; }

/** 后端菜单记录，字段全部必填，供菜单树直接消费 */
export type MenuRecord = Pick<KitSysCategoryDto, 'id' | 'parentId' | 'title' | 'icon' | 'tag' | 'remark' | 'categoryType' | 'categoryStatus' | 'sortOrder'>;

/** UI 菜单节点 */
export interface MenuNode extends MenuRecord { children: MenuNode[]; }

/** ===================== 2. 常量 ===================== */

/** 登录有效期 */
export const AUTH_LOGIN_VALID_MS = 24 * 60 * 60 * 1000;

/** 管理员及以上角色 code */
export const ROLE_ADMIN_CODES = ['super_admin', 'root', 'admin'];

/** 超管用户类型 */
export const USER_TYPE_ROOT = 1;

/** 管理员用户类型 */
export const USER_TYPE_ADMIN = 2;

/** 工作台主壳 tag */
export const DASHBOARD_TAG = 'Dashboard';

/** 审批菜单 tag */
export const APPROVAL_TAGS: readonly string[] = ['moreApproval', 'ApprovalFlowView', 'ApprovalTaskView', 'ApprovalRecordView'];

/** 登录时刻存储键 */
export const AUTH_LOGIN_TIME_KEY = 'APP_AUTH_LOGIN_TIME';

/** 当前用户存储键 */
export const AUTH_CURRENT_USER_KEY = 'APP_AUTH_CURRENT_USER';

/** 菜单禁用状态 */
const MENU_STATUS_DISABLED = 2;

/** ===================== 3. 基础工具 ===================== */

/** 对象守卫 */
export const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

/** 字符串取值 */
export const asString = (value: unknown): string => (typeof value === 'string' ? value : '');

/** 数字字段取值 */
export const asNumber = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) ? value : 0);

/** 数组取值 */
export const asArray = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

/** 字符串数组收窄 */
export const toStrings = (value: unknown): string[] => asArray(value).filter((item): item is string => typeof item === 'string');


/** 按名称取图标 */
export const resolveIcon = (icons: Record<string, unknown>, name?: string, style?: CSSProperties): ReactNode => name && icons[name] ? createElement(icons[name] as ElementType<{ style?: CSSProperties }>, { style }) : null;

/** 读取头像 */
export const getAvatar = async (avatarPath?: string): Promise<string | undefined> => {
    if (!avatarPath) return undefined;
    try {
        const res = await transport().getAvatarRaw(avatarPath);
        if (res?.code === 1 && typeof res.data === 'string') return res.data;
    } catch (e) { console.error('获取头像失败:', e); }
    return undefined;
};

/** ===================== 4. 菜单模型 ===================== */

/** 单条记录收窄 */
const toMenuRecord = (raw: unknown): MenuRecord | undefined => {
    if (!isRecord(raw)) return undefined;
    const id = asString(raw.id), tag = asString(raw.tag), title = asString(raw.title);
    if (!id || !tag || !title) return undefined;
    return { id, parentId: asString(raw.parentId), title, icon: asString(raw.icon), tag, remark: asString(raw.remark), categoryType: asNumber(raw.categoryType), categoryStatus: asNumber(raw.categoryStatus), sortOrder: asNumber(raw.sortOrder) };
};

/** 后端列表转记录数组 */
export const toMenuRecords = (raw: unknown): MenuRecord[] => asArray(raw).map(toMenuRecord).filter((item): item is MenuRecord => item !== undefined);

/** 记录转菜单节点 */
const toMenuNode = (record: MenuRecord): MenuNode => ({ id: record.id, parentId: record.parentId, title: record.title, icon: record.icon, tag: record.tag, remark: record.remark, categoryType: record.categoryType, categoryStatus: record.categoryStatus, sortOrder: record.sortOrder, children: [] });

/** 深度优先剔除禁用节点 */
const pruneDisabled = (nodes: MenuNode[]): MenuNode[] => { const kept = nodes.filter(node => node.categoryStatus !== MENU_STATUS_DISABLED); kept.forEach(node => (node.children = pruneDisabled(node.children))); return kept; };

/** 按 sortOrder 递归排序 */
const sortMenuNodes = (nodes: MenuNode[]): MenuNode[] => { nodes.sort((a, b) => a.sortOrder - b.sortOrder); nodes.forEach(node => { node.children = sortMenuNodes(node.children); }); return nodes; };

/** 记录 → 菜单树 */
export const buildMenuTree = (records: MenuRecord[]): MenuNode[] => {
    const nodes = new Map<string, MenuNode>();
    records.forEach(record => nodes.set(record.id, toMenuNode(record)));
    const roots: MenuNode[] = [];
    nodes.forEach(node => {
        const parent = node.parentId ? nodes.get(node.parentId) : undefined;
        if (parent) parent.children.push(node);
        else roots.push(node);
    });
    return sortMenuNodes(pruneDisabled(roots));
};

/** 剔除审批菜单 */
export const pruneApproval = (nodes: MenuNode[]): MenuNode[] => nodes.filter(node => !APPROVAL_TAGS.includes(node.tag)).map(node => ({ ...node, children: pruneApproval(node.children) }));

/** ===================== 5. 展示模型 ===================== */

/** 标签映射项 */
export interface TagItem { text: string; color: string }

/** 通用占位符 */
export const PLACEHOLDER = { EMPTY: '-', NONE: '无', UNKNOWN_USER: '未知用户', EMPTY_TOP: '无（顶级）' } as const;

/** 可编辑角色 */
const USER_ROLE_EDITABLE: Record<number, TagItem> = { 2: { text: '管理员', color: 'blue' }, 3: { text: '员工', color: 'purple' } };

/** 角色展示映射 */
const USER_ROLE_FULL: Record<number, TagItem> = { 1: { text: '超级管理员', color: 'red' }, ...USER_ROLE_EDITABLE };

/** 用户启用状态 */
const USER_STATUS_MAP: Record<number, TagItem> = { 1: { text: '启用', color: 'success' }, 2: { text: '禁用', color: 'error' } };

/** 跨端复用的领域枚举 */
export const DOMAIN_ENUMS = { USER_ROLE_FULL, USER_ROLE_EDITABLE, USER_STATUS: USER_STATUS_MAP } as const;

/** 根据数值映射渲染 Tag */
export const renderTag = (map: Record<number, TagItem>, value?: number, fallback = '未知') => { const item = map[value ?? 0]; return createElement(Tag, { color: item?.color }, item?.text ?? fallback); };

/** 格式化日期时间 */
export const formatDateTime = (value?: string | null): string => value?.replace('T', ' ').slice(0, 19) ?? '';

/** 读取文件为 base64 */
export const readFileAsBase64 = (file: File): Promise<string> => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? (reader.result.split(',')[1] ?? '') : '');
    reader.onerror = () => reject(new Error('文件读取失败'));
    reader.readAsDataURL(file);
});

/** 头像大小上限：2MB，与后端 morekit.AvatarMaxBytes 保持同一档 by:Leftyer dt:2024-08-06 */
export const MAX_AVATAR_SIZE = 2 * 1024 * 1024;

/** 支持的头像扩展名 */
export const AVATAR_ALLOWED_EXTS: readonly string[] = ['.png', '.jpg', '.jpeg', '.gif', '.webp'];

/** 头像 accept */
export const AVATAR_ACCEPT = AVATAR_ALLOWED_EXTS.join(',');

/** 取头像文件小写扩展名 */
export const avatarExt = (file: File): string => '.' + (file.name.split('.').pop() || '').toLowerCase();

/** 校验头像文件 */
export const validateAvatar = (file: File): string | null => {
    const ext = avatarExt(file);
    if (!AVATAR_ALLOWED_EXTS.includes(ext)) return '仅支持 png/jpg/jpeg/gif/webp';
    if (file.size > MAX_AVATAR_SIZE) return `不能超过 ${MAX_AVATAR_SIZE / 1024 / 1024}MB`;
    return null;
};

/** ===================== 6. 导出 ===================== */

/** 导出列 */
export interface ExportColumn { key: string; title: string; width?: number }

/** 导出请求 */
export interface ExportRequest { format: string; title: string; columns: ExportColumn[]; rows: Record<string, unknown>[]; sheet?: string }

/** 导出文件结果 */
export interface ExportFileResult { data?: unknown; mimeType?: string; fileName?: string; path?: string }

/** 导出返回 */
export interface ExportApiResult { code?: number; message?: string; data?: ExportFileResult }

/** 导出格式选项 */
export const EXPORT_FORMAT_OPTIONS = [
    /** Excel */
    { value: 'excel', label: 'Excel', ext: 'xlsx', color: '#1677ff', desc: '适合数据量大、需二次编辑', iconName: 'FileExcelOutlined' },
    /** CSV */
    { value: 'csv', label: 'CSV', ext: 'csv', color: '#52c41a', desc: '通用文本格式，兼容性好', iconName: 'FileTextOutlined' },
    /** JSON */
    { value: 'json', label: 'JSON', ext: 'json', color: '#722ed1', desc: '结构化数据，便于程序处理', iconName: 'DatabaseOutlined' },
    /** SQL */
    { value: 'sql', label: 'SQL', ext: 'sql', color: '#fa8c16', desc: 'SQL 插入脚本，便于导入数据库', iconName: 'ConsoleSqlOutlined' }
] as const;

/** 导出格式 */
export type ExportFormat = (typeof EXPORT_FORMAT_OPTIONS)[number]['value'];

/** 导出行 */
export type ExportRow = Record<string, unknown>;

/** 后端导出函数签名 */
export type ExportFn = (req: ExportRequest) => Promise<ExportApiResult>;

/** 导出公共入参 */
export type ExportBaseParam = { format: ExportFormat; title: string; columns: ExportColumn[]; rows: ExportRow[] };

/** 保存到路径导出入参 */
export type ExportSaveParam = ExportBaseParam & { exportAndSaveFn: (req: ExportRequest, destPath: string) => Promise<ExportApiResult>; destPath: string };

/** 默认工作表名 */
const DEFAULT_SHEET = 'Sheet1';

/** 下载 URL 回收延迟 */
const DOWNLOAD_REVOKE_DELAY_MS = 5000;

/** 解析二进制数据 */
const parseBinary = (raw: unknown): Uint8Array => {
    if (raw instanceof Uint8Array) return raw;
    if (raw instanceof ArrayBuffer) return new Uint8Array(raw);
    if (Array.isArray(raw)) return new Uint8Array(raw);
    if (typeof raw === 'string') return Uint8Array.from(atob(raw), c => c.charCodeAt(0));
    if (isRecord(raw)) { const nums = Object.entries(raw).filter(([k]) => !isNaN(+k)).map(([, v]) => v); if (nums.length && nums.every(v => typeof v === 'number')) return new Uint8Array(nums as number[]); }
    throw new Error('无法解析为二进制数据');
};

/** Uint8Array 转 Blob */
const uint8ToBlob = (data: Uint8Array, mime: string): Blob => new Blob([data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer], { type: mime });

/** 触发浏览器下载 Blob */
export const downloadBlob = (blob: Blob, fileName: string): void => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), DOWNLOAD_REVOKE_DELAY_MS);
};

/** 调用导出接口 */
const doExport = async (format: ExportFormat, title: string, columns: ExportColumn[], rows: ExportRow[], exportFn?: ExportFn): Promise<void> => {
    if (!exportFn) throw new Error('exportFn 未提供');
    const res = await exportFn({ format, title, columns, rows, sheet: DEFAULT_SHEET });
    if (res?.code !== 1 || !res?.data) throw new Error(res?.message ?? '导出失败');
    const { data, mimeType, fileName } = res.data;
    downloadBlob(uint8ToBlob(parseBinary(data), mimeType ?? 'application/octet-stream'), fileName ?? `${title}.${format}`);
};

/** 通用数据导出工具 */
export const exportUtility = {
    /** 直接下载 */
    exportToFile: ({ format, title, columns, rows, exportFn }: ExportBaseParam & { exportFn?: ExportFn }): Promise<void> => doExport(format, title, columns, rows, exportFn),
    /** 保存到指定路径 */
    exportAndSave: async (param: ExportSaveParam): Promise<{ ok: boolean; path?: string; message?: string }> => {
        const res = await param.exportAndSaveFn({ format: param.format, title: param.title, columns: param.columns, rows: param.rows, sheet: DEFAULT_SHEET }, param.destPath);
        return { ok: res?.code === 1, path: res?.data?.path, message: res?.message };
    }
};

/** ===================== 7. 验证码 ===================== */

/** 验证码字符池 */
const CAPTCHA_POOL = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** 取 [0, n) 的随机整数 */
const rand = (n: number): number => (Math.random() * n) | 0;

/** 取 [0, n) 的随机浮点数 */
const randFloat = (n: number): number => Math.random() * n;

/** 绘制参数 */
const DRAW = { fontSizeBase: 22, fontSizeJitter: 6, xBase: 18, xStep: 22, xJitter: 4, yJitter: 4, rotateJitter: 0.5, saturation: '60%', lightness: '40%', noiseLines: 4, noiseAlpha: 0.4, noiseMax: 200 } as const;

/** 验证码工具 */
export const captchaUtil = {
    /** 随机生成验证码文本 */
    genText(length = 4): string { return Array.from({ length }, () => CAPTCHA_POOL[rand(CAPTCHA_POOL.length)]).join(''); },
    /** 在 Canvas 上绘制验证码 */
    draw(canvas: HTMLCanvasElement | null, text: string): void {
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx) return;
        const { width, height } = canvas;
        ctx.clearRect(0, 0, width, height);
        ctx.fillStyle = '#f2f4f8';
        ctx.fillRect(0, 0, width, height);
        [...text].forEach((char, i) => {
            ctx.save();
            ctx.font = `${DRAW.fontSizeBase + rand(DRAW.fontSizeJitter)}px Arial`;
            ctx.fillStyle = `hsl(${rand(360)}, ${DRAW.saturation}, ${DRAW.lightness})`;
            ctx.translate(DRAW.xBase + i * DRAW.xStep + randFloat(DRAW.xJitter), height / 2 + 6 + randFloat(DRAW.yJitter));
            ctx.rotate((Math.random() - 0.5) * DRAW.rotateJitter);
            ctx.fillText(char, 0, 0);
            ctx.restore();
        });
        for (let i = 0; i < DRAW.noiseLines; i++) {
            ctx.strokeStyle = `rgba(${rand(DRAW.noiseMax)},${rand(DRAW.noiseMax)},${rand(DRAW.noiseMax)},${DRAW.noiseAlpha})`;
            ctx.beginPath();
            ctx.moveTo(randFloat(width), randFloat(height));
            ctx.lineTo(randFloat(width), randFloat(height));
            ctx.stroke();
        }
    }
};

/** ===================== 8. 领域映射与表格工具 ===================== */

/** 资源类型 */
export const RES_TYPE_MAP: Record<number, TagItem> = { 1: { text: '菜单', color: 'blue' }, 2: { text: '按钮', color: 'green' } };

/** 分组类型 */
export const GROUP_TYPE_MAP: Record<number, TagItem> = { 1: { text: '系统', color: 'blue' }, 2: { text: '业务', color: 'green' } };

/** 日志级别 */
export const LEVEL_MAP: Record<number, TagItem> = { 1: { text: 'DEBUG', color: 'green' }, 2: { text: 'INFO', color: 'blue' }, 3: { text: 'WARN', color: 'orange' }, 4: { text: 'ERROR', color: 'red' } };

/** 日志类型 */
export const TYPE_MAP: Record<number, TagItem> = { 1: { text: '登录', color: 'blue' }, 2: { text: '操作', color: 'green' }, 3: { text: '系统', color: 'purple' } };

/** 字典类型 */
export const DIC_TYPE_MAP: Record<number, TagItem> = { 1: { text: '系统', color: 'blue' }, 2: { text: '业务', color: 'green' } };

/** 启用状态 */
export const STATUS_MAP: Record<number, TagItem> = { 1: { text: '启用', color: 'green' }, 2: { text: '禁用', color: 'red' } };

/** 菜单标签 */
export const MENU_TAG = { USER: 'UserInfoView', ROLE: 'RoleInfoView', ORG: 'OrgInfoView', MENU: 'MenuInfoView', ACTION: 'ActionInfoView', DICT: 'DictInfoView', LOG: 'LogInfoView', FLOW: 'ApprovalFlowView', TASK: 'ApprovalTaskView', RECORD: 'ApprovalRecordView', LEAVE: 'LeaveView', DOC: 'DocView' } as const;

/** 按钮动作码：与 sys_action.actcode 一致，SHARE 无消费端点已随码表移除 */
export const ACT_CODE = { VIEW: 'VIEW', ADD: 'ADD', EDIT: 'EDIT', DELETE: 'DELETE', UPLOAD: 'UPLOAD', DOWNLOAD: 'DOWNLOAD' } as const;

/** 审批单状态 */
export const APPROVAL_STATUS_MAP: Record<number, TagItem> = { 1: { text: '审批中', color: 'processing' }, 2: { text: '已通过', color: 'success' }, 3: { text: '已驳回', color: 'error' }, 4: { text: '已撤销', color: 'default' } };

/** 待办任务状态 */
export const TASK_STATUS_MAP: Record<number, TagItem> = { 1: { text: '待处理', color: 'warning' }, 2: { text: '已处理', color: 'default' } };

/** 审批动作 */
export const APPROVAL_ACTION_MAP: Record<number, TagItem> = { 1: { text: '提交', color: 'blue' }, 2: { text: '同意', color: 'success' }, 3: { text: '驳回', color: 'error' }, 4: { text: '撤销', color: 'default' } };

/** 审批人类型 */
export const APPROVER_TYPE_MAP: Record<number, TagItem> = { 1: { text: '按组织', color: 'blue' }, 2: { text: '按人员', color: 'purple' }, 3: { text: '组织+人员', color: 'geekblue' } };

/** 业务类型 */
export const BIZ_TYPE_MAP: Record<number, TagItem> = { 1: { text: '通用申请', color: 'blue' }, 2: { text: '费用报销', color: 'orange' }, 3: { text: '请假', color: 'green' } };

/** 单据状态含草稿 */
export const DOC_STATUS_MAP: Record<number, TagItem> = { 0: { text: '待提交', color: 'default' }, ...APPROVAL_STATUS_MAP };

/** 单据状态码 */
export const DOC_STATUS = { DRAFT: 0, RUNNING: 1, PASS: 2, REJECT: 3, WITHDRAW: 4 } as const;

/** 请假类型 */
export const LEAVE_TYPE_MAP: Record<number, TagItem> = { 1: { text: '事假', color: 'blue' }, 2: { text: '病假', color: 'orange' }, 3: { text: '年假', color: 'green' }, 4: { text: '调休', color: 'purple' } };

/** 通用树选项 */
export interface TreeOption { title: string; value: string; key: string; children?: TreeOption[]; }

/** 查询条件直传 */
export const queryOf = <T>(value: Record<string, unknown>): T => value as T;

/** 列表数据取值 */
export const dtoRows = <T>(data: unknown): T[] => (Array.isArray(data) ? (data.filter(isRecord) as T[]) : []);

/** 取成功数据 */
export const resData = <T>(res?: { code?: number; data?: unknown }): T | undefined => (res && res.code === 1 ? res.data as T : undefined);

/** 映射取文本 */
export const mapText = (map: Record<number, TagItem>, value?: number, fallback = '-'): string => map[value ?? 0]?.text ?? fallback;

/** 映射转选项 */
export const toOptions = (map: Record<number, TagItem>) => Object.entries(map).map(([k, v]) => ({ value: Number(k), label: v.text }));

/** 确认删除对话框 */
export const confirmDelete = (title: string, onOk: () => void) => Modal.confirm({ title, okText: '确定', cancelText: '取消', centered: true, onOk });

/** 表格序号列 */
export const indexColumn = <T = unknown>(page: number, pageSize: number): NonNullable<TableProps<T>['columns']>[number] => ({ title: '序号', width: 60, align: 'center', render: (_, __, i) => (page - 1) * pageSize + i + 1 });

/** 统一分页配置 */
export const pagePagination = (current: number, pageSize: number, total: number, onChange: TablePaginationConfig['onChange']): TablePaginationConfig => ({ current, pageSize, total, showSizeChanger: true, showQuickJumper: true, locale: { items_per_page: '/页', jump_to: '跳至', jump_to_confirm: '确定', page: '页' }, showTotal: value => `共 ${value} 条`, onChange });

/** 收集子孙 ID */
const collectSubtreeIds = <T extends { id: string; children?: T[] }>(node: T): string[] => [node.id, ...(node.children?.flatMap(child => collectSubtreeIds(child)) ?? [])];

/** 节点及子孙 ID */
export const subtreeIdsOf = <T extends { id: string; children?: T[] }>(nodes: T[], id: string): Set<string> => {
    for (const node of nodes) {
        if (node.id === id) return new Set(collectSubtreeIds(node));
        const found = node.children ? subtreeIdsOf(node.children, id) : undefined;
        if (found?.size) return found;
    }
    return new Set<string>();
};

/** 节点及祖先 ID */
export const collectVisibleIds = <T extends { id: string; parentId?: string }>(all: T[], match: (item: T) => boolean): Set<string> => {
    const visible = new Set<string>(); all.filter(match).forEach(item => {
        let cur: T | undefined = item; while (cur && !visible.has(cur.id)) {
            visible.add(cur.id);
            const parentId: string | undefined = cur.parentId; cur = all.find(node => node.id === parentId);
        }
    }); return visible;
};

/** 按 parentId 归组 */
const groupByParent = <T extends { id: string; parentId?: string }>(list: T[]): { roots: T[]; childrenOf: Map<string, T[]> } => {
    const byId = new Map<string, T>(), childrenOf = new Map<string, T[]>(), roots: T[] = [];
    list.forEach(item => byId.set(item.id, item));
    list.forEach(item => {
        const parent = item.parentId ? byId.get(item.parentId) : undefined;
        if (!parent) { roots.push(item); return; }
        const bucket = childrenOf.get(parent.id);
        if (bucket) bucket.push(item);
        else childrenOf.set(parent.id, [item]);
    });
    return { roots, childrenOf };
};

/** 按 parentId 成树 */
export const buildTreeByParent = <T extends { id: string; parentId?: string }>(list: T[], toOption: (item: T) => TreeOption): TreeOption[] => {
    const { roots, childrenOf } = groupByParent(list);
    const build = (items: T[]): TreeOption[] => items.map(item => {
        const node = toOption(item);
        const kids = childrenOf.get(item.id);
        if (kids) node.children = build(kids);
        return node;
    });
    return build(roots);
};

/** 平铺转树 */
export const buildTreeData = <T extends { id: string; parentId?: string }>(list: T[]): (T & { children?: T[] })[] => {
    const { roots, childrenOf } = groupByParent(list);
    const build = (items: T[]): (T & { children?: T[] })[] => items.map(item => {
        const kids = childrenOf.get(item.id);
        return kids ? { ...item, children: build(kids) } : { ...item };
    });
    return build(roots);
};

/** 同构树节点：children 递归为同一形态 */
export type WithChildren<T> = T & { children?: WithChildren<T>[] };

/** ===================== 9. 设置模块模型 ===================== */

/** 组织记录 */
/** 组织记录 */
export type OrgRecord = Rec<KitSysOrgDto, 'id' | 'parentId' | 'orgCode' | 'orgName' | 'orgLevel' | 'sortOrder' | 'ctime' | 'remark'>;

/** 组织树节点 */
export type OrgTreeNode = WithChildren<OrgRecord>;

/** 菜单记录（分类），表单与列表用可选投影 */
export type CategoryRecord = Rec<KitSysCategoryDto, 'id' | 'parentId' | 'title' | 'icon' | 'tag' | 'remark' | 'categoryType' | 'categoryStatus' | 'sortOrder' | 'ctime'>;

/** 菜单树节点 */
export type MenuTreeNode = WithChildren<CategoryRecord>;

/** 角色记录 */
export type RoleRecord = Rec<KitSysRoleDto, 'id' | 'roleCode' | 'roleName' | 'sortOrder' | 'ctime' | 'remark'>;

/** 权限位，位值参与排序故保持必填 */
export type PermisAction = Pick<KitSysActionDto, 'id' | 'bitFlag'> & Partial<Pick<KitSysActionDto, 'actCode' | 'actName'>>;

/** 角色权限行 */
export type RolePermisRecord = Partial<Pick<KitSysRolePermisDto, 'id' | 'roleId' | 'menuId' | 'resourceType' | 'actionId' | 'dataScope' | 'extensions'>>;

/** 用户记录 */
export type UserRecord = Rec<KitSysUserDto, 'id' | 'accountNo' | 'wkNo' | 'phone' | 'accountPwd' | 'avatar' | 'accountType' | 'isActive' | 'remark' | 'ctime' | 'utime' | 'protected' | 'IgnoreRoot' | 'orgList'>;

/** 用户编辑表单值 */
export interface UserFormValues { accountNo: string; wkNo?: string; phone: string; password?: string; accountType: number; isActive: number; remark?: string; }

/** 用户组织角色关联项 */
export type UserOrgRoleRecord = Partial<Pick<KitSysUserOrgRoleDto, 'id' | 'userId' | 'orgId' | 'roleId'>> & { orgName?: string; roleName?: string };

/** 权限树节点 */
export interface PermTreeNode { key: string; title: string; isMenu: boolean; sortOrder: number; menuType?: number; menuId?: string; action?: PermisAction; children?: PermTreeNode[]; }

/** ===================== 10. 表格展开图标 ===================== */

/** 表格通用展开图标属性 */
interface ExpandIconProps<T> { expanded: boolean; record?: T; onClick?: MouseEventHandler<HTMLElement>; }

/** 渲染通用表格展开图标 */
export const renderExpandIcon = <T extends { children?: T[] }>(props: ExpandIconProps<T>) => {
    const { expanded, record, onClick } = props;
    if (!record?.children?.length) return null;
    const Icon = expanded ? MinusSquareOutlined : PlusSquareOutlined;
    return createElement('span', { onClick: (e: MouseEvent<HTMLElement>) => { e.stopPropagation(); onClick?.(e); }, style: ViewStyle.expandWrap }, createElement(Icon, { style: ViewStyle.treeIcon }));
};
/** ===================== 11. 通用基础工具 ===================== */


/** 字节数转可读单位 */
export const formatBytes = (size: number): string => {
    if (size <= 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    const index = Math.min(Math.floor(Math.log(size) / Math.log(1024)), units.length - 1);
    return `${(size / 1024 ** index).toFixed(index === 0 ? 0 : 2)} ${units[index]}`;
};

/** 数值补零 */
export const pad2 = (value: number): string => String(value).padStart(2, '0');

/** 占用百分比 */
export const percentOf = (used: number, total: number): number => (total > 0 ? Math.min(100, Math.round((used / total) * 100)) : 0);

/** MB 转 GB 文本 */
export const gbText = (mb: number): string => `${(mb / 1024).toFixed(1)} GB`;

/** 文本另存为本地文件 */
export const downloadText = (text: string, fileName: string, mime = 'text/plain;charset=utf-8'): void => downloadBlob(new Blob([text], { type: mime }), fileName);

/** document.execCommand 签名，TypeScript DOM 库不再声明 */
type ExecCommandFn = (commandId: string, showUI?: boolean, value?: string) => boolean;

/** 剪贴板兜底：老浏览器用 execCommand */
const fallbackCopy = (text: string, done: () => void): boolean => {
    const area = document.createElement('textarea');
    area.value = text;
    area.readOnly = true;
    document.body.appendChild(area);
    area.select();
    const ok = (document as unknown as { execCommand: ExecCommandFn }).execCommand('copy');
    area.remove();
    if (ok) done();
    return ok;
};

/** 复制文本到剪贴板 */
export const copyText = async (text: string, tip = '已复制到剪贴板'): Promise<void> => {
    const done = () => message.success(tip);
    const ok = navigator.clipboard?.writeText ? await navigator.clipboard.writeText(text).then(() => true).catch(() => false) : false;
    if (ok) { done(); return; }
    if (!fallbackCopy(text, done)) message.error('复制失败，请手动选择文本');
};

/** 统一调用包装：失败统一提示并返回空 */
export const callService = async (invoke: () => Promise<APIResult>): Promise<unknown> => {
    try {
        const res = await invoke();
        if (res?.code !== 1) { message.error(res?.message || '操作失败'); return null; }
        return res.data;
    } catch (error) {
        message.error(errMsg(error));
        return null;
    }
};