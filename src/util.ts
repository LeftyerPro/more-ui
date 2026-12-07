/** util.ts 共享核心工具：菜单树、头像、图标、常量 by:Leftyer dt:2024-08-06 */

import { createElement, type CSSProperties, type ElementType, type ReactNode } from 'react';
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