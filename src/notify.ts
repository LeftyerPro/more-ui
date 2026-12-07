/** notify.ts 统一提示出口 by:Leftyer dt:2024-08-06 */

import { message } from 'antd';

/** 错误转文案 */
export const errMsg = (e: unknown): string => (e instanceof Error ? e.message : String(e));

/** 异常统一提示 */
export const failToast = (e: unknown, fallback: string): void => { console.error(fallback, e); message.error(errMsg(e) || fallback); };

/** 按 code 提示 */
export const toastCode = (res?: { code?: number; message?: string }, ok = '操作成功', fail = ok): boolean => { if (res?.code === 1) { message.success(res?.message ?? ok); return true; } message.error(res?.message ?? fail); return false; };

/** 表单校验失败判定 */
export const isFormValidateError = (error: unknown): boolean => typeof error === 'object' && error !== null && 'errorFields' in error;