/** transport.ts 后端传输抽象：共享层只认接口，Web 走 HTTP、桌面走 Wails 绑定 by:Leftyer dt:2024-08-06 */

/** 接口统一返回 */
export interface APIResult<T = unknown> { code?: number; message?: string; data?: T }

/** 后端传输契约，随共享层下移逐项扩 */
export interface MoreTransport {
    /** 分类/菜单列表 */
    getCategoryList: (query?: Record<string, unknown>) => Promise<APIResult>;
    /** 功能开关 */
    getFeatureFlags: () => Promise<APIResult>;
    /** 头像原始返回 */
    getAvatarRaw: (filename: string) => Promise<APIResult>;
}

let current: MoreTransport | undefined;

/** 注册实现，各端启动时调用一次 */
export const configureTransport = (impl: MoreTransport): void => { current = impl; };

/** 取传输实现，未注册即抛错，避免静默空数据 */
export const transport = (): MoreTransport => { if (!current) throw new Error('[more-ui] 未注册 MoreTransport，启动时请调用 configureTransport'); return current; };

/** 是否已注册 */
export const hasTransport = (): boolean => current !== undefined;