/** httpTransport.ts HTTP 宿主传输底座：令牌收口、401 回登录 by:Leftyer dt:2024-08-06 */

import localForage from 'localforage';
import type { APIResult } from './transport.js';

/** 构造参数 */
export interface HttpTransportOptions {
    /** 令牌存储键，各宿主自定 */
    tokenKey: string;
    /** 401 跳转路径，默认 /login */
    loginPath?: string;
}

/** HTTP 通道，宿主 api.ts 在其上组装具体接口 */
export interface HttpChannel {
    getToken: () => Promise<string | null>;
    setToken: (token: string | null) => Promise<void>;
    authHeaders: () => Promise<Record<string, string>>;
    logout: () => Promise<void>;
    post: <T = unknown>(path: string, body?: unknown) => Promise<APIResult<T>>;
    get: <T = unknown>(path: string) => Promise<APIResult<T>>;
}

/** 构造 HTTP 通道，令牌走内存缓存省掉每次读磁盘 */
export const createHttpTransport = ({ tokenKey, loginPath = '/login' }: HttpTransportOptions): HttpChannel => {
    let cache: string | null = null;
    const getToken = async (): Promise<string | null> => { if (cache === null) cache = await localForage.getItem<string>(tokenKey); return cache; };
    const setToken = async (token: string | null): Promise<void> => { cache = token; await (token ? localForage.setItem(tokenKey, token) : localForage.removeItem(tokenKey)); };
    const authHeaders = async (): Promise<Record<string, string>> => { const token = await getToken(); return token ? { Authorization: `Bearer ${token}` } : {}; };
    const logout = async (): Promise<void> => { await setToken(null); if (!window.location.pathname.startsWith(loginPath)) window.location.replace(loginPath); };
    const call = async <T>(path: string, init: RequestInit): Promise<APIResult<T>> => { const resp = await fetch(`/api/${path}`, init); if (resp.status === 401) { await logout(); return { code: 401, message: '登录已过期，请重新登录' }; } return await resp.json() as APIResult<T>; };
    const post = async <T = unknown>(path: string, body?: unknown): Promise<APIResult<T>> => call<T>(path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...await authHeaders() }, body: JSON.stringify(body ?? {}) });
    const get = async <T = unknown>(path: string): Promise<APIResult<T>> => call<T>(path, { headers: await authHeaders() });
    return { getToken, setToken, authHeaders, logout, post, get };
};