/** TabBarPlugin.tsx 页签组件 by:Leftyer dt:2024-08-06 */

import { useState, type ReactNode } from 'react';
import { Tabs, type TabsProps } from 'antd';
import * as Icons from '@ant-design/icons';
import { useGlobalTab } from '../store/globalState.js';
import { ViewStyle } from '../styles.js';
import { NO_DRAG_CLASS } from '../tokens.js';
import { resolveIcon, type GlobalTabItem } from '../util.js';

/** 标签页右键菜单位置 */
interface TabContextMenuState { x: number; y: number; }

/** 右键菜单属性 */
interface TabContextMenuProps { state: TabContextMenuState; onClose: () => void; onCloseAll: () => void; }

/** 标签属性 */
interface TabLabelProps { tab: GlobalTabItem; onContextMenu: (x: number, y: number) => void; }

/** 标签页右键菜单 */
function TabContextMenu({ state, onClose, onCloseAll }: TabContextMenuProps): ReactNode {
    /** 鼠标悬停"关闭全部"项 */
    const [hovered, setHovered] = useState(false);
    return (<div style={ViewStyle.contextMenu(state.x, state.y)} onMouseLeave={() => { onClose(); setHovered(false); }}><div style={hovered ? ViewStyle.contextMenuItemHover : ViewStyle.contextMenuItem} onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)} onClick={() => { onCloseAll(); onClose(); }}><Icons.CloseCircleOutlined /> 关闭全部</div></div>);
}

/** 标签页标签 */
function TabLabel({ tab, onContextMenu }: TabLabelProps): ReactNode { return (<div style={ViewStyle.tabLabel} onContextMenu={e => { e.preventDefault(); onContextMenu(e.clientX, e.clientY); }}>{resolveIcon(Icons, tab.iconName)}{tab.label}</div>); }

/** 主组件 */
export default function TabBarPlugin(): ReactNode {
    const { tabs, activeTab, closeTab, closeAllTabs, setActiveTab } = useGlobalTab();

    /** 右键菜单位置 */
    const [menuState, setMenuState] = useState<TabContextMenuState | null>(null);

    /** 页签条参数 */
    const tabProps: TabsProps = { activeKey: activeTab, size: 'small', type: 'editable-card', hideAdd: true, onChange: setActiveTab, onEdit: (key, action) => { if (action === 'remove') closeTab(String(key)); }, items: tabs.map(tab => ({ key: tab.key, closable: tab.closable !== false, label: <TabLabel tab={tab} onContextMenu={(x, y) => setMenuState({ x, y })} /> })) };

    return (<><div className={NO_DRAG_CLASS} style={ViewStyle.kitTabWrap}><Tabs {...tabProps} style={ViewStyle.kitTab} tabBarStyle={ViewStyle.tabBarStyle} /></div>
        {/** 页签右键菜单 */}
        {menuState && (<TabContextMenu state={menuState} onClose={() => setMenuState(null)} onCloseAll={closeAllTabs} />)} </>);
}
