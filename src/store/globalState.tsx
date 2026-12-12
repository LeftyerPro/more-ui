/** globalState.tsx 全局状态：页签、组织、头像、菜单 by:Leftyer dt:2024-08-06 */

import { createContext, useCallback, useContext, useEffect, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { transport } from '../transport.js';
import { getAvatar, buildMenuTree, toMenuRecords, pruneApproval, isRecord, type CurrentOrg, type GlobalTabItem, type MenuNode } from '../util.js';

/** ===================== 1. 页签 ===================== */

/** Tab 上下文值 */
interface GlobalTabContextValue {
    openTab: (item: GlobalTabItem) => void;
    closeTab: (key: string) => void;
    closeAllTabs: () => void;
    activeTab: string;
    tabs: GlobalTabItem[];
    setActiveTab: (key: string) => void;
}

/** 全局 Tab Context */
const GlobalTabContext = createContext<GlobalTabContextValue | undefined>(undefined);

/** Provider 属性 */
interface GlobalTabProviderProps {
    children: ReactNode;
    defaultTab?: GlobalTabItem;
}

/** 全局 Tab Provider */
export const GlobalTabProvider = ({ children, defaultTab }: GlobalTabProviderProps) => {
    /** 当前页签列表 */
    const [tabs, setTabs] = useState<GlobalTabItem[]>(defaultTab ? [defaultTab] : []);

    /** 当前激活页签 key */
    const [activeTab, setActiveTab] = useState<string>(defaultTab?.key ?? '');

    /** 打开或激活 Tab */
    const openTab = useCallback((item: GlobalTabItem) => { setTabs(prev => (prev.some(t => t.key === item.key) ? prev.map(t => (t.key === item.key ? { ...t, ...item } : t)) : [...prev, item])); setActiveTab(item.key); }, []);

    /** 关闭指定标签页 */
    const closeTab = useCallback((key: string) => setTabs(prev => (prev.find(t => t.key === key)?.closable === false ? prev : prev.filter(t => t.key !== key))), []);

    /** 关闭全部 Tab */
    const closeAllTabs = useCallback(() => { setTabs(defaultTab ? [defaultTab] : []); setActiveTab(defaultTab?.key ?? ''); }, [defaultTab]);

    /** 实际激活 key */
    const resolvedActive = tabs.some(t => t.key === activeTab) ? activeTab : (tabs[tabs.length - 1]?.key ?? '');

    return <GlobalTabContext value={{ tabs, activeTab: resolvedActive, setActiveTab, openTab, closeTab, closeAllTabs }}>{children}</GlobalTabContext>;
};

/** 全局 Tab Hook */
export const useGlobalTab = () => { const ctx = useContext(GlobalTabContext); if (!ctx) throw new Error('useGlobalTab must be used within GlobalTabProvider'); return ctx; };

/** ===================== 2. 当前组织 ===================== */

/** 当前组织 Context */
const CurrentOrgContext = createContext<{ currentOrg: CurrentOrg | undefined; setCurrentOrg: Dispatch<SetStateAction<CurrentOrg | undefined>> } | undefined>(undefined);

/** 全局组织 Provider */
export const CurrentOrgProvider = ({ children }: { children: ReactNode }) => {
    /** 当前选中组织 */
    const [currentOrg, setCurrentOrg] = useState<CurrentOrg | undefined>(undefined); return <CurrentOrgContext value={{ currentOrg, setCurrentOrg }}>{children}</CurrentOrgContext>;
};

/** 全局组织 Hook */
export const useCurrentOrg = () => { const ctx = useContext(CurrentOrgContext); if (!ctx) throw new Error('useCurrentOrg must be used within CurrentOrgProvider'); return ctx; };

/** ===================== 3. 头像 ===================== */

/** 头像加载 Hook */
export const useAvatar = (avatarPath: string | undefined, enabled = true, refreshToken?: boolean): { avatarSrc: string | undefined; setAvatarSrc: (src: string | undefined) => void } => {
    /** 头像 base64 */
    const [avatarSrc, setAvatarSrc] = useState<string | undefined>(undefined);

    /** 变化时拉取 */
    useEffect(() => { if (!enabled) { setAvatarSrc(undefined); return; } let cancelled = false; void (async () => { const url = await getAvatar(avatarPath); if (!cancelled) setAvatarSrc(url); })(); return () => { cancelled = true; }; }, [avatarPath, enabled, refreshToken]);

    return { avatarSrc, setAvatarSrc };
};

/** ===================== 4. 菜单 ===================== */

/** 菜单加载状态 */
type MenuLoadState = 'loading' | 'error' | 'ready';

/** 菜单上下文值 */
interface MenuContextValue { menu: MenuNode[]; menuState: MenuLoadState; reload: () => void; activeNode?: MenuNode; activeRoot?: MenuNode; }

/** 全局菜单 Context */
const MenuContext = createContext<MenuContextValue | undefined>(undefined);

/** 查找页签菜单 */
const findNode = (nodes: MenuNode[], tag: string, top?: MenuNode): { node: MenuNode; root: MenuNode } | undefined => {
    for (const item of nodes) {
        const root = top ?? item;
        if (item.tag === tag) return { node: item, root };
        const found = findNode(item.children, tag, root);
        if (found) return found;
    }
    return undefined;
};

/** Provider 属性 */
interface MenuProviderProps {
    children: ReactNode;
    /** 登录用户角色，由各端从自身认证状态注入 */
    roles?: string[] | null;
}

/** 全局菜单 Provider */
export const MenuProvider = ({ children, roles }: MenuProviderProps) => {
    /** 当前激活页签 key */
    const { activeTab } = useGlobalTab();

    /** 菜单树 */
    const [menu, setMenu] = useState<MenuNode[]>([]);

    /** 菜单加载状态 */
    const [menuState, setMenuState] = useState<MenuLoadState>('loading');

    /** 重试计数 */
    const [reloadToken, setReloadToken] = useState(0);

    /** 拉取菜单并成树 */
    const loadMenu = useCallback(async (): Promise<MenuNode[] | undefined> => {
        /** 菜单按服务端快照的角色下发，请求不传角色 id；roles 仅作为切换角色后重新拉取的触发条件 */
        void roles;
        try {
            const [res, flags] = await Promise.all([transport().getCategoryList(), transport().getFeatureFlags()]);
            if (res?.code !== 1) return undefined;
            /** 空数组即无授权菜单 */
            const tree = buildMenuTree(toMenuRecords(res.data));
            /** 关闭时只隐藏入口 */
            const enableApproval = isRecord(flags?.data) && flags.data.enableApproval === true;
            return enableApproval ? tree : pruneApproval(tree);
        } catch { return undefined; }
    }, [roles]);

    /** 角色就绪后拉取 */
    useEffect(() => {
        if (!roles) { setMenu([]); setMenuState('loading'); return; }
        if (roles.length === 0) { setMenu([]); setMenuState('ready'); return; }
        let cancelled = false; void loadMenu().then(tree => {
            if (cancelled) return; setMenu(tree ?? []);
            setMenuState(tree ? 'ready' : 'error');
        }); return () => { cancelled = true; };
    }, [roles, loadMenu, reloadToken]);

    /** 重新加载菜单 */
    const reload = useCallback(() => { setMenuState('loading'); setReloadToken(value => value + 1); }, []);

    /** 页签所属菜单 */
    const found = findNode(menu, activeTab);
    return <MenuContext value={{ menu, menuState, reload, activeNode: found?.node, activeRoot: found?.root }}>{children}</MenuContext>;
};

/** 全局菜单 Hook */
export const useMenu = () => { const ctx = useContext(MenuContext); if (!ctx) throw new Error('useMenu must be used within MenuProvider'); return ctx; };

/** 安全取菜单重载：不在 MenuProvider 内时返回 undefined，供页面按需触发刷新 */
export const useMenuReload = (): (() => void) | undefined => useContext(MenuContext)?.reload;