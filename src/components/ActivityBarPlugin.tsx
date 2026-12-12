/** ActivityBarPlugin.tsx 活动栏 by:Leftyer dt:2024-08-06 */

import type { ReactNode } from 'react';
import { Empty, Menu, Tooltip, type MenuProps } from 'antd';
import * as Icons from '@ant-design/icons';
import { useGlobalTab, useMenu } from '../store/globalState.js';
import { ViewStyle, TOOLTIP_RIGHT } from '../styles.js';
import { resolveIcon, type GlobalTabItem, type MenuNode } from '../util.js';

/** 设置模块 tag */
const MENU_SETTING_TAG = 'moreSetting';

/** 菜单节点转页签项 */
const toTabItem = (node: MenuNode): GlobalTabItem => ({ key: node.tag, label: node.title, iconName: node.icon, closable: true });

/** 活动栏图标 */
function ActivityIcon({ node, active }: { node: MenuNode; active: boolean }): ReactNode {
    const { openTab } = useGlobalTab();
    /** 模块入口页面 */
    const entry = node.children[0] ?? node; return (<Tooltip title={node.title} {...TOOLTIP_RIGHT}><div style={ViewStyle.viewNavIcon(active)} onClick={() => openTab(toTabItem(entry))}><span style={ViewStyle.viewNavGlyph}>{resolveIcon(Icons, node.icon)}</span><span style={ViewStyle.viewNavLabel}>{node.title}</span></div></Tooltip>);
}

/** 活动栏顶部 */
export function ActivityTopPlugin(): ReactNode { const { menu, activeRoot } = useMenu(); return (<>{menu.filter(node => node.tag !== MENU_SETTING_TAG).map(node => (<ActivityIcon key={node.tag} node={node} active={activeRoot?.tag === node.tag} />))}</>); }

/** 活动栏底部 */
export function ActivityBottomPlugin(): ReactNode { const { menu, activeRoot } = useMenu(); const setting = menu.find(node => node.tag === MENU_SETTING_TAG); return setting ? <ActivityIcon node={setting} active={activeRoot?.tag === setting.tag} /> : null; }

/** 模块侧栏 */
export function MenuSiderPlugin(): ReactNode { const { openTab, activeTab } = useGlobalTab(); const { activeRoot } = useMenu(); const children = activeRoot?.children ?? []; if (children.length === 0) { return (<div style={ViewStyle.viewSiderRoot}><Empty description="当前模块没有子菜单" /></div>); } const items: MenuProps['items'] = children.map(node => ({ key: node.tag, icon: resolveIcon(Icons, node.icon), label: node.title, onClick: () => openTab(toTabItem(node)) })); return (<div style={ViewStyle.viewSiderRoot}><Menu mode="inline" selectedKeys={[activeTab]} style={ViewStyle.viewMenu} items={items} /></div>); }
