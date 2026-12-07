/** util.ts 共享核心工具：菜单树、头像、图标、常量 by:Leftyer dt:2024-08-06 */

import { createElement, type CSSProperties, type ElementType, type ReactNode } from 'react';
import { Tag } from 'antd';
import { transport } from './transport';

/** ===================== 1. 领域模型 ===================== */

/** Tab 项定义 */
export interface GlobalTabItem { key: string; label: string; iconName?: string; closable?: boolean; }

/** 当前组织 */
export interface CurrentOrg { orgId: string; orgName: string; }

/** 后端菜单记录 */
export interface MenuRecord { id: string; parentId: string; title: string; icon: string; tag: string; remark: string; categoryType: number; categoryStatus: number; sortOrder: number; }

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
const asString = (value: unknown): string => (typeof value === 'string' ? value : '');

/** 数字字段取值 */
const asNumber = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) ? value : 0);

/** 数组取值 */
const asArray = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

/** 按名称取图标 */
export const resolveIcon = (icons: Record<string, unknown>, name?: string, style?: CSSProperties): ReactNode => name && icons[name] ? createElement(icons[name] as ElementType<{ style?: CSSProperties }>, { style }) : null;

/** 读取头像 */
export const getAvatar = async (avatarPath?: string): Promise<string | undefined> => { if (!avatarPath) return undefined; try { const res = await transport().getAvatarRaw(avatarPath); if (res?.code === 1 && typeof res.data === 'string') return res.data; } catch (e) { console.error('获取头像失败:', e); } return undefined; };

/** ===================== 4. 菜单模型 ===================== */

/** 单条记录收窄 */
const toMenuRecord = (raw: unknown): MenuRecord | undefined => { if (!isRecord(raw)) return undefined; const id = asString(raw.id); const tag = asString(raw.tag); const title = asString(raw.title); if (!id || !tag || !title) return undefined; return { id, parentId: asString(raw.parentId), title, icon: asString(raw.icon), tag, remark: asString(raw.remark), categoryType: asNumber(raw.categoryType), categoryStatus: asNumber(raw.categoryStatus), sortOrder: asNumber(raw.sortOrder) }; };

/** 后端列表转记录数组 */
export const toMenuRecords = (raw: unknown): MenuRecord[] => asArray(raw).map(toMenuRecord).filter((item): item is MenuRecord => item !== undefined);

/** 记录转菜单节点 */
const toMenuNode = (record: MenuRecord): MenuNode => ({ id: record.id, parentId: record.parentId, title: record.title, icon: record.icon, tag: record.tag, remark: record.remark, categoryType: record.categoryType, categoryStatus: record.categoryStatus, sortOrder: record.sortOrder, children: [] });

/** 深度优先剔除禁用节点 */
const pruneDisabled = (nodes: MenuNode[]): MenuNode[] => { const kept = nodes.filter(node => node.categoryStatus !== MENU_STATUS_DISABLED); kept.forEach(node => (node.children = pruneDisabled(node.children))); return kept; };

/** 按 sortOrder 递归排序 */
const sortMenuNodes = (nodes: MenuNode[]): MenuNode[] => { nodes.sort((a, b) => a.sortOrder - b.sortOrder); nodes.forEach(node => { node.children = sortMenuNodes(node.children); }); return nodes; };

/** 记录 → 菜单树 */
export const buildMenuTree = (records: MenuRecord[]): MenuNode[] => { const nodes = new Map<string, MenuNode>(); records.forEach(record => nodes.set(record.id, toMenuNode(record))); const roots: MenuNode[] = []; nodes.forEach(node => { const parent = node.parentId ? nodes.get(node.parentId) : undefined; if (parent) parent.children.push(node); else roots.push(node); }); return sortMenuNodes(pruneDisabled(roots)); };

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
export const readFileAsBase64 = (file: File): Promise<string> => new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(typeof reader.result === 'string' ? (reader.result.split(',')[1] ?? '') : ''); reader.onerror = () => reject(new Error('文件读取失败')); reader.readAsDataURL(file); });

/** 头像大小上限：5MB */
export const MAX_AVATAR_SIZE = 5 * 1024 * 1024;

/** 支持的头像扩展名 */
export const AVATAR_ALLOWED_EXTS: readonly string[] = ['.png', '.jpg', '.jpeg', '.gif', '.webp'];

/** 头像 accept */
export const AVATAR_ACCEPT = AVATAR_ALLOWED_EXTS.join(',');

/** 取头像文件小写扩展名 */
export const avatarExt = (file: File): string => '.' + (file.name.split('.').pop() || '').toLowerCase();

/** 校验头像文件 */
export const validateAvatar = (file: File): string | null => { const ext = avatarExt(file); if (!AVATAR_ALLOWED_EXTS.includes(ext)) return '仅支持 png/jpg/jpeg/gif/webp'; if (file.size > MAX_AVATAR_SIZE) return `不能超过 ${MAX_AVATAR_SIZE / 1024 / 1024}MB`; return null; };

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
export const downloadBlob = (blob: Blob, fileName: string): void => { const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = fileName; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), DOWNLOAD_REVOKE_DELAY_MS); };

/** 调用导出接口 */
const doExport = async (format: ExportFormat, title: string, columns: ExportColumn[], rows: ExportRow[], exportFn?: ExportFn): Promise<void> => { if (!exportFn) throw new Error('exportFn 未提供'); const res = await exportFn({ format, title, columns, rows, sheet: DEFAULT_SHEET }); if (res?.code !== 1 || !res?.data) throw new Error(res?.message ?? '导出失败'); const { data, mimeType, fileName } = res.data; downloadBlob(uint8ToBlob(parseBinary(data), mimeType ?? 'application/octet-stream'), fileName ?? `${title}.${format}`); };

/** 通用数据导出工具 */
export const exportUtility = {
    /** 直接下载 */
    exportToFile: ({ format, title, columns, rows, exportFn }: ExportBaseParam & { exportFn?: ExportFn }): Promise<void> => doExport(format, title, columns, rows, exportFn),
    /** 保存到指定路径 */
    exportAndSave: async (param: ExportSaveParam): Promise<{ ok: boolean; path?: string; message?: string }> => { const res = await param.exportAndSaveFn({ format: param.format, title: param.title, columns: param.columns, rows: param.rows, sheet: DEFAULT_SHEET }, param.destPath); return { ok: res?.code === 1, path: res?.data?.path, message: res?.message }; }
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
    draw(canvas: HTMLCanvasElement | null, text: string): void { const ctx = canvas?.getContext('2d'); if (!canvas || !ctx) return; const { width, height } = canvas; ctx.clearRect(0, 0, width, height); ctx.fillStyle = '#f2f4f8'; ctx.fillRect(0, 0, width, height); [...text].forEach((char, i) => { ctx.save(); ctx.font = `${DRAW.fontSizeBase + rand(DRAW.fontSizeJitter)}px Arial`; ctx.fillStyle = `hsl(${rand(360)}, ${DRAW.saturation}, ${DRAW.lightness})`; ctx.translate(DRAW.xBase + i * DRAW.xStep + randFloat(DRAW.xJitter), height / 2 + 6 + randFloat(DRAW.yJitter)); ctx.rotate((Math.random() - 0.5) * DRAW.rotateJitter); ctx.fillText(char, 0, 0); ctx.restore(); }); for (let i = 0; i < DRAW.noiseLines; i++) { ctx.strokeStyle = `rgba(${rand(DRAW.noiseMax)},${rand(DRAW.noiseMax)},${rand(DRAW.noiseMax)},${DRAW.noiseAlpha})`; ctx.beginPath(); ctx.moveTo(randFloat(width), randFloat(height)); ctx.lineTo(randFloat(width), randFloat(height)); ctx.stroke(); } }
};