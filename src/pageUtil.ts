/** pageUtil.ts 宿主页面公共工具 by:Leftyer dt:2024-08-06 */

import { lazy, type ComponentType } from 'react';
import { message } from 'antd';
import type { MenuNode, TagItem } from './util.js';

/** 产品名来源：后端 GetSysInfo 返回结构最小子集 */
export interface ProductNameResult {
    /** 业务码，1 为成功 */
    code?: number;
    /** 数据体 */
    data?: { productName?: string };
}

/** 产品名工厂：宿主注入兜底名与拉取函数 */
export const createProductName = (fallback: string, load: () => Promise<ProductNameResult>) => {
    /** 当前产品名，启动后由后端 domains.ProductName 覆盖 */
    let current = fallback;
    /** 读取当前产品名 */
    const get = () => current;
    /** 手工覆盖产品名 */
    const set = (name: string) => { if (name) current = name; };
    /** 从后端拉取产品名，失败保留兜底值 */
    const refresh = async (): Promise<string> => {
        try {
            const res = await load();
            const name = res?.data?.productName;
            if (res?.code === 1 && name) current = name;
        } catch (error) {
            console.error('获取产品名失败：', error);
        }
        return current;
    };
    /** 登录页窗口标题 */
    const title = (name = current) => `${name} - 登录`;
    return { get, set, refresh, title };
};

/** 本地账号记录 */
export interface AccountRecord {
    /** 登录账号 */
    username: string;
    /** 是否记住 */
    remember?: boolean;
}

/** 账号下拉项 */
export interface AccountOption {
    /** 账号 */
    value: string;
}

/** 本地 JSON 存储，写入失败给出提示 */
export const jsonStorage = {
    /** 读取并解析 JSON */
    get: <V>(key: string, fallback: V): V => { try { return JSON.parse(localStorage.getItem(key) ?? 'null') ?? fallback; } catch { return fallback; } },
    /** 序列化并写入 */
    set: (key: string, value: unknown): void => { try { localStorage.setItem(key, JSON.stringify(value)); } catch (error) { console.error('[storage] 本地写入失败', error); message.error('本地存储写入失败，内容未保存'); } }
};

/** 本地列表存储接口 */
export interface LocalListStore<T> {
    /** 读取列表 */
    read(): T[];
    /** 覆写列表 */
    write(items: T[]): void;
    /** 按条件删除并返回剩余列表 */
    remove(predicate: (item: T) => boolean): T[];
}

/** 创建本地列表存储，键可延迟解析 */
export const createListStore = <T,>(key: string | (() => string)): LocalListStore<T> => {
    /** 解析实际存储键 */
    const resolveKey = (): string => (typeof key === 'function' ? key() : key);
    /** 读取列表 */
    const read = (): T[] => { const value = jsonStorage.get<unknown>(resolveKey(), []); return Array.isArray(value) ? (value as T[]) : []; };
    /** 写入列表 */
    const write = (items: T[]): void => jsonStorage.set(resolveKey(), items);
    return { read, write, remove: predicate => { const next = read().filter(item => !predicate(item)); write(next); return next; } };
};

/** 登录账号本地存储键与存储工厂 */
export const createAccountStore = (namespace: string) => {
    /** 存储键按宿主命名空间隔离 */
    const key = `${namespace}.login.accountList`;
    return { key, store: createListStore<AccountRecord>(key) };
};

/** 菜单：分类类型 */
export const CATEGORY_TYPE_MAP: Record<number, TagItem> = { 1: { text: '左侧菜单栏', color: 'blue' }, 2: { text: '顶部菜单栏', color: 'purple' }, 3: { text: '菜单子项', color: 'purple' }, 4: { text: '菜单设置子项', color: 'green' } };

/** 恢复初始化模块，宿主可追加自有模块 */
export const RESET_MODULES = [`moreUser`, `moreRole`, `moreMenu`, `moreAction`, `moreOrg`, `moreLog`];

/** 验证码阈值 */
export const CAPTCHA_FAIL_THRESHOLD = 3;

/** 账号保留条数 */
export const LOGIN_ACCOUNT_MAX = 3;

/** 根路由 */
export const ROUTE_ROOT = `/`;

/** 登录页路由 */
export const ROUTE_LOGIN = `/login`;

/** 403 路由 */
export const ROUTE_FORBIDDEN = `/403`;

/** 聚焦首个匹配元素 */
export const focusFirst = (selector: string) => requestAnimationFrame(() => document.querySelector<HTMLElement>(selector)?.focus());

/** 菜单页组件形状：宿主页面统一接收可选 menu */
export type MenuPage = ComponentType<{ menu?: MenuNode }>;

/** 菜单页别名表：pageKey → 文件名 或 文件名#导出名，由宿主按自有页面补全 by:Leftyer dt:2024-08-06 */
export const splitPageKey = (pageKey: string, alias: Record<string, string>): [fileKey: string, exportName?: string] => {
    const [fileKey, exportName] = (alias[pageKey] ?? pageKey).split('#');
    return [fileKey, exportName];
};

/** 菜单页解析器工厂：宿主注入别名表、glob loader 索引与未注册回调，缓存与懒加载在包内统一 by:Leftyer dt:2024-08-06 */
export const createPageResolver = (alias: Record<string, string>, loaders: Map<string, () => Promise<Record<string, MenuPage>>>, warn?: (pageKey: string, fileKey: string) => void): ((pageKey: string) => MenuPage | undefined) => {
    const cache = new Map<string, MenuPage>();
    return pageKey => {
        const hit = cache.get(pageKey);
        if (hit) return hit;
        const [fileKey, exportName] = splitPageKey(pageKey, alias);
        const loader = loaders.get(fileKey);
        if (!loader) { warn?.(pageKey, fileKey); return undefined; }
        const Page = lazy(async () => { const mod = await loader(); return { default: exportName ? mod[exportName] : mod.default }; });
        cache.set(pageKey, Page);
        return Page;
    };
};