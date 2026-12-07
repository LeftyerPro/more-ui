/** tokens.ts 视觉令牌单一真源：颜色、宽度、全屏容器、主题 by:Leftyer dt:2024-08-06 */

import type { CSSProperties } from 'react';

/** 窗口拖拽豁免类名 */
export const NO_DRAG_CLASS = 'no-drag';

/** 品牌色 */
export const COLOR = { PRIMARY: '#1677ff', PRIMARY_LIGHT: '#91caff', PRIMARY_HOVER: '#4080ff', SUCCESS: '#52c41a', WARNING: '#fa8c16', WARNING_ALT: '#faad14', ERROR: '#ff4d4f', SILVER: '#bfbfbf', SURFACE: '#F8F9F9' } as const;

/** 基础色板 */
export const TOKEN = { WHITE: '#ffffff', LIGHT_BLUE: '#e6f4ff', PALE_BLUE: '#D6EAF8', MAIN_BG: '#f7f9fc', HOVER_BG: '#f0f7ff', BORDER: '#e8e8e8', BORDER_LIGHT: '#f0f0f0', BORDER_GRAY: '#d9d9d9', TXT_MAIN: '#333', TXT_SEC: '#999', TXT_LIGHT: '#666', PRIMARY: COLOR.PRIMARY, SUCCESS: COLOR.SUCCESS, ERROR: COLOR.ERROR, WARNING: COLOR.WARNING, BLACK: '#000', TRANSPARENT: 'transparent', BLUE: '#1890ff', AVATAR_BLUE: '#165dff', BG_SOFT: '#fafafa', SUCCESS_BG: '#f6ffed' } as const;

/** 省略号样式 */
export const ELLIPSIS = { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } as const;

/** 定宽 240 */
export const WIDTH_240: CSSProperties = { width: 240 };

/** 定宽 200 */
export const WIDTH_200: CSSProperties = { width: 200 };

/** 定宽 96 */
export const WIDTH_96: CSSProperties = { width: 96 };

/** 全屏居中容器 */
export const fullScreenCenterStyle: CSSProperties = { width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: TOKEN.MAIN_BG, overflow: 'hidden' };

/** 全屏纵向排列容器 */
export const fullScreenColumnStyle: CSSProperties = { ...fullScreenCenterStyle, flexDirection: 'column' };

/** 加载提示文字 */
export const loadingTipStyle: CSSProperties = { marginTop: 16, color: TOKEN.TXT_LIGHT, fontSize: 14 };

/** AntD 全局主题 */
export const ANTD_THEME = { components: { Tabs: { fontSize: 12, cardBg: COLOR.SURFACE, borderRadius: 10, itemSelectedColor: COLOR.PRIMARY, itemHoverColor: COLOR.PRIMARY_HOVER } } };