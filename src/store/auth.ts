/** auth.ts 认证状态：登录态、当前用户、按钮授权 by:Leftyer dt:2024-08-06 */

import localForage from 'localforage';
import { useCallback } from 'react';
import { create } from 'zustand';
import { transport } from '../transport.js';
import { AUTH_LOGIN_VALID_MS, ROLE_ADMIN_CODES, USER_TYPE_ROOT, USER_TYPE_ADMIN, AUTH_LOGIN_TIME_KEY, AUTH_CURRENT_USER_KEY } from '../util.js';

/** 认证用户最小契约 */
export interface AuthUser { id?: string; roles?: string[] | null; }

/** 按钮级授权项 */
export interface PermisItem { menuTag: string; actionCode: string; }

/** 是否管理员及以上角色 */
export const isRoleAdmin = (code: string): boolean => ROLE_ADMIN_CODES.includes(code);

/** 是否管理员 */
export const isAdmin = (type: number): boolean => type === USER_TYPE_ROOT || type === USER_TYPE_ADMIN;

/** 认证状态 */
export interface AuthState<U> { isAuthed: boolean | null; currentUser: U | null; permis: Set<string>; setAuth: (authed: boolean, currentUser?: U | null) => void; setPermis: (items: PermisItem[]) => void; }

/** 创建认证 store，各端各自实例化一次 */
export const createAuthStore = <U extends AuthUser>() => {
    /** 认证 store */
    const useAuthStore = create<AuthState<U>>(set => ({ isAuthed: null, currentUser: null, permis: new Set<string>(), setAuth: (authed, currentUser = null) => set({ isAuthed: authed, currentUser }), setPermis: (items: PermisItem[]) => set({ permis: new Set(items.map(item => `${item.menuTag}|${item.actionCode}`)) }) }));

    /** 保存登录时刻 */
    const setLogin = (loginTime: string) => localForage.setItem(AUTH_LOGIN_TIME_KEY, loginTime);

    /** 保存当前用户 */
    const setCurrentUser = (user: U | null) => (user ? localForage.setItem(AUTH_CURRENT_USER_KEY, user) : localForage.removeItem(AUTH_CURRENT_USER_KEY));

    /** 获取当前用户 */
    const getCurrentUser = () => localForage.getItem<U>(AUTH_CURRENT_USER_KEY);

    /** 获取登录时刻 */
    const getLoginTime = () => localForage.getItem<string>(AUTH_LOGIN_TIME_KEY);

    /** 清空令牌，桌面端无令牌即跳过 */
    const clearToken = async (): Promise<void> => { const setToken = transport().setToken; if (setToken) await setToken(null); };

    /** 退出登录 */
    const logout = async (): Promise<void> => { await Promise.all([localForage.removeItem(AUTH_LOGIN_TIME_KEY), localForage.removeItem(AUTH_CURRENT_USER_KEY), clearToken()]); useAuthStore.getState().setAuth(false, null); useAuthStore.getState().setPermis([]); };

    /** 检测是否有效登录 */
    const isLoggedIn = async (): Promise<boolean> => {
        /** 有令牌概念的端校验令牌，桌面端只校验时刻 */
        const getToken = transport().getToken;
        const [loginTimeStr, token] = await Promise.all([getLoginTime(), getToken ? getToken() : Promise.resolve('local')]);
        if (!loginTimeStr || !token) { await logout(); return false; }
        const loginMs = new Date(loginTimeStr).getTime(), now = Date.now();
        if (Number.isNaN(loginMs) || loginMs > now || now - loginMs >= AUTH_LOGIN_VALID_MS) { await logout(); return false; }
        return true;
    };

    /** 按钮级授权判定 */
    const usePermis = () => { const permis = useAuthStore(state => state.permis); return useCallback((menuTag: string, actionCode: string) => permis.has(`${menuTag}|${actionCode}`), [permis]); };

    /** 拉取按钮级授权 */
    const loadPermis = async (): Promise<void> => {
        try {
            const res = await transport().getCurrentPermis();
            useAuthStore.getState().setPermis(res?.code === 1 && Array.isArray(res.data) ? (res.data as PermisItem[]) : []);
        } catch (error) { console.error('[auth] 读取按钮级授权失败', error); useAuthStore.getState().setPermis([]); }
    };

    /** 用户隔离存储 key */
    const userScopedKey = (base: string): string => { const user = useAuthStore.getState().currentUser; return `${base}:${user?.id || 'anon'}`; };

    /** 初始化认证 */
    const initAuth = async (): Promise<void> => {
        let authed = false, cachedUser: U | null = null;
        try { [authed, cachedUser] = await Promise.all([isLoggedIn(), getCurrentUser()]); }
        catch (error) { console.error('[auth] 读取登录缓存失败', error); }
        /** 有效登录 */
        const valid = authed && cachedUser != null;
        useAuthStore.getState().setAuth(valid, valid ? cachedUser : null);
        if (!valid || !cachedUser) return;
        try {
            const res = await transport().syncCurrentUserInfo(cachedUser);
            if (res?.code === 1 && res.data) {
                useAuthStore.getState().setAuth(true, res.data as U);
                await loadPermis();
                await setCurrentUser(res.data as U);
                return;
            }
        } catch (error) { console.error('[auth] 同步当前用户失败', error); }
        /** 同步失败即退出 */
        await logout();
    };

    return { useAuthStore, usePermis, loadPermis, initAuth, logout, setLogin, setCurrentUser, userScopedKey };
};