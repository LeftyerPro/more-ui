/** KitViewLayout.tsx 布局 by:Leftyer dt:2024-08-06 */

import type { ReactNode } from 'react';
import { Layout } from 'antd';
import { ViewStyle } from '../../styles.js';
import { NO_DRAG_CLASS } from '../../tokens.js';
import TabBarPlugin from '../TabBarPlugin.js';
import { ActivityTopPlugin, ActivityBottomPlugin, MenuSiderPlugin } from '../ActivityBarPlugin.js';
import { useGlobalTab, useMenu } from '../../store/globalState.js';
import { DASHBOARD_TAG } from '../../util.js';

const { Content } = Layout;

/** 布局参数 */
interface KitViewLayoutProps { children: ReactNode; }

/** 主组件 */
export default function KitViewLayout({ children }: KitViewLayoutProps): ReactNode {
    const { activeTab } = useGlobalTab();
    const { menuState } = useMenu();
    const showSider = menuState === 'ready' && activeTab !== DASHBOARD_TAG;
    return (<div style={ViewStyle.kitRoot}><div style={ViewStyle.kitHeader}><TabBarPlugin /></div><div style={ViewStyle.kitBody}><div className={NO_DRAG_CLASS} style={ViewStyle.kitIconBar}><div style={ViewStyle.kitIconGroup}><ActivityTopPlugin /></div><div style={ViewStyle.kitBottomIcon}><ActivityBottomPlugin /></div></div>{showSider && (<div className={NO_DRAG_CLASS} style={ViewStyle.kitSider} onWheel={e => e.stopPropagation()}><MenuSiderPlugin /></div>)}<Content className={NO_DRAG_CLASS} style={ViewStyle.kitContentBase}>{children}</Content></div></div>);
}
