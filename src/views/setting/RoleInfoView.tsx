/** RoleInfoView.tsx 角色管理页面 by:Leftyer dt:2024-08-06 */

import { useState, useEffect, useMemo, useCallback, useRef, type Key, type ReactNode } from 'react';
import { message, Card, Table, Button, Space, Modal, Descriptions, Form, Input, Tree, Tag, Radio, Divider, TreeSelect, Alert, type TableProps, type TreeProps } from 'antd';
import { PlusOutlined, DeleteOutlined, SearchOutlined, ReloadOutlined, ExportOutlined, AppstoreOutlined, CheckSquareOutlined } from '@ant-design/icons';
import { formatDateTime, type ExportColumn, confirmDelete, indexColumn, pagePagination, PLACEHOLDER, buildTreeByParent, dtoRows, resData, USER_TYPE_ROOT, MENU_TAG, ACT_CODE, type PermTreeNode, type PermisAction, type RolePermisRecord, type RoleRecord, type TreeOption } from '../../util';
import { failToast } from '../../notify';
import { isRoleAdmin } from '../../store/auth';
import ExportPlugin from '../../components/ExportPlugin';
import { usePage, useCrudActions, DetailFooter, EditFooter } from '../../page';
import { ViewStyle } from '../../styles';
import type { RoleInfoViewProps } from '../types';

const { TextArea } = Input;

/** 导出列定义 */
const exportColumns: ExportColumn[] = [{ key: 'roleCode', title: '角色编码', width: 18 }, { key: 'roleName', title: '角色名称', width: 20 }, { key: 'sortOrder', title: '排序', width: 8 }, { key: 'ctime', title: '创建时间', width: 24 }, { key: 'remark', title: '备注', width: 100 }];

/** 资源类型 */
const RESOURCE_TYPE = { MENU: 1, BUTTON: 2, DATA: 6 } as const;

/** 判定操作是否为 VIEW */
const isViewAction = (action?: PermisAction): boolean => !!action && (action.actCode || '').toUpperCase() === 'VIEW';

/** 数据范围 */
const DATA_SCOPE = { ALL: 0, CUSTOM: 1, DEPARTMENT: 2, DEPARTMENT_AND_SUB: 3, SELF: 4 } as const;

/** 数据范围选项 */
const DATA_SCOPE_OPTIONS = [{ label: '全部数据', value: DATA_SCOPE.ALL, desc: '可访问系统所有数据' }, { label: '本部门数据', value: DATA_SCOPE.DEPARTMENT, desc: '仅可访问所在部门数据' }, { label: '本部门及以下数据', value: DATA_SCOPE.DEPARTMENT_AND_SUB, desc: '可访问所在部门及下属部门数据' }, { label: '仅本人数据', value: DATA_SCOPE.SELF, desc: '仅可访问本人创建的数据' }, { label: '自定义数据', value: DATA_SCOPE.CUSTOM, desc: '自定义可访问的部门范围' }];

/** 构造一条权限行 */
const buildRolePermis = (roleId: string, patch: Partial<RolePermisRecord>): RolePermisRecord => ({ id: '', roleId, menuId: '', resourceType: 0, actionId: '', dataScope: 0, extensions: '', ...patch });

/** 解析权限 key */
const parseActionKey = (key: Key): { menuId: string; actionId: string } | null => { const str = key.toString(); if (!str.startsWith('a:')) return null; const parts = str.split(':'); if (parts.length !== 3) return null; return { menuId: parts[1], actionId: parts[2] }; };

/** 主组件 */
export default function RoleInfoView({ can, accountType, getPage, getList, add, edit, remove, batchRemove, getCategoryList, getActionList, getPermisList, clearPermis, batchAddPermis, getOrgList, onPermisSaved, exportFn, exportAndSaveFn, saveFileBoxFn }: RoleInfoViewProps): ReactNode {
    const store = usePage<RoleRecord>();

    /** 是否超管账号 */
    const isRootAccount = (accountType ?? 0) === USER_TYPE_ROOT;
    const { data, total, page, pageSize, loading, selectedRowKeys, setSelectedRowKeys, modalRecord, exportOpen, setExportOpen, searchForm, editForm, handlePageChange, handleSearch, handleReset, openModal, closeModal, isDetail, isAdd, isEdit, saving, loadPage } = store;

    /** 权限设置弹窗开关 */
    const [permissionVisible, setPermissionVisible] = useState(false);

    /** 当前编辑权限的角色 */
    const [permissionRole, setPermissionRole] = useState<RoleRecord | null>(null);

    /** 权限加载守卫 */
    const permissionSeqRef = useRef(0);

    /** 权限树数据 */
    const [permissionTree, setPermissionTree] = useState<PermTreeNode[]>([]);

    /** 菜单 ID → 父菜单 ID */
    const parentMenuMap = useMemo(() => { const map = new Map<string, string>(); const walk = (nodes: PermTreeNode[], parentId: string) => { nodes.forEach(node => { if (node.isMenu && node.menuId) map.set(node.menuId, parentId); if (node.children) walk(node.children, node.isMenu ? node.menuId || '' : parentId); }); }; walk(permissionTree, ''); return map; }, [permissionTree]);

    /** 已勾选权限 keys */
    const [checkedKeys, setCheckedKeys] = useState<Key[]>([]);

    /** 权限树展开 keys */
    const [expandedKeys, setExpandedKeys] = useState<Key[]>([]);

    /** 自动展开父节点 */
    const [autoExpandParent, setAutoExpandParent] = useState(true);

    /** 权限数据加载中 */
    const [permissionLoading, setPermissionLoading] = useState(false);

    /** 全部操作/权限位 */
    const [allActions, setAllActions] = useState<PermisAction[]>([]);

    /** 可查看操作 id */
    const viewActionIds = useMemo(() => new Set(allActions.filter(isViewAction).map(action => action.id)), [allActions]);

    /** 当前选中的数据范围 */
    const [dataScope, setDataScope] = useState<number>(DATA_SCOPE.DEPARTMENT);

    /** 自定义部门 ids */
    const [customDeptIds, setCustomDeptIds] = useState<string[]>([]);

    /** 部门树数据 */
    const [deptTree, setDeptTree] = useState<TreeOption[]>([]);

    /** 部门树加载中 */
    const [deptTreeLoading, setDeptTreeLoading] = useState(false);

    /** 构建查询条件 */
    const buildQuery = useCallback((isExport = false): Record<string, unknown> => { const values = searchForm.getFieldsValue(); const base = { ...(values.keyword && { roleNameLike: values.keyword, roleCodeLike: values.keyword }) }; return isExport ? base : { ...base, pageIndex: page, pageSize }; }, [page, pageSize, searchForm]);

    /** 加载分页列表 */
    const loadData = useCallback(() => loadPage(async () => resData<{ list?: { id: string }[]; total?: number }>(await getPage(buildQuery()))), [buildQuery, getPage, loadPage]);

    /** 分页变化时重新加载 */
    useEffect(() => void loadData(), [loadData]);

    /** 触发搜索（回到第一页） */
    const onSearch = () => handleSearch(loadData);

    /** 重置筛选条件 */
    const onReset = () => handleReset(loadData);

    /** 导出数据转换 */
    const fetchExportData = async (): Promise<Record<string, unknown>[]> => { try { const res = await getList(selectedRowKeys.length > 0 ? { idIn: selectedRowKeys.map(String) } : buildQuery(true)); const list = dtoRows<{ roleCode?: string; roleName?: string; sortOrder?: number; ctime?: string; remark?: string }>(resData(res)); return list.map(r => ({ roleCode: r.roleCode ?? '', roleName: r.roleName ?? '', sortOrder: r.sortOrder ?? 0, ctime: formatDateTime(r.ctime), remark: r.remark ?? '' })); } catch (e) { failToast(e, '导出数据拉取失败'); return []; } };

    /** CRUD 三件套 */
    const { handleSubmit, handleDelete, handleBatchDelete } = useCrudActions(store, { add, edit, remove, batchRemove, reload: loadData });

    /** 构建权限树 */
    const buildPermissionTree = (categories: { id: string; parentId?: string; title?: string; categoryType?: number; sortOrder?: number }[], actions: PermisAction[]): PermTreeNode[] => {
        const sortedActions = [...actions].sort((a, b) => a.bitFlag - b.bitFlag);
        const isLeafMenu = (cat: { id: string }) => !categories.some(c => c.parentId === cat.id);
        const walk = (parentId: string): PermTreeNode[] => categories.filter(c => (c.parentId ?? '') === parentId).sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)).map(c => { const children = walk(c.id); const leaf = isLeafMenu(c); const actionNodes: PermTreeNode[] = leaf ? sortedActions.map(a => ({ key: `a:${c.id}:${a.id}`, title: a.actName ?? '', isMenu: false, sortOrder: a.bitFlag, menuId: c.id, action: a })) : []; return { key: `m:${c.id}`, title: c.title ?? '', isMenu: true, sortOrder: c.sortOrder ?? 0, menuType: c.categoryType, menuId: c.id, children: [...children, ...actionNodes] }; });
        return walk('');
    };

    /** 收集展开 keys */
    const collectExpandableKeys = (nodes: PermTreeNode[]): string[] => { const out: string[] = []; nodes.forEach(node => { if (node.isMenu && node.children?.some(c => c.isMenu)) { out.push(node.key); if (node.children) out.push(...collectExpandableKeys(node.children)); } }); return out; };

    /** 收集所有菜单 keys */
    const collectAllMenuKeys = (nodes: PermTreeNode[]): string[] => { const out: string[] = []; nodes.forEach(node => { if (node.isMenu) out.push(node.key); if (node.children) out.push(...collectAllMenuKeys(node.children)); }); return out; };

    /** 加载部门树 */
    const loadDeptTree = async () => {
        setDeptTreeLoading(true);
        try {
            const res = await getOrgList(); const list = dtoRows<{ id: string; orgName?: string; orgCode?: string; sortOrder?: number }>(resData(res));
            const ordered = list.slice().sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
            setDeptTree(buildTreeByParent(ordered, item => ({ value: item.id, title: `${item.orgName} (${item.orgCode})`, key: item.id })));
        } catch (e) { failToast(e, '加载部门树失败'); setDeptTree([]); } finally { setDeptTreeLoading(false); }
    };

    /** 打开权限弹窗 */
    const showPermission = async (record: RoleRecord) => {
        const seq = ++permissionSeqRef.current;
        setPermissionRole(record); setPermissionVisible(true); setPermissionLoading(true); setCheckedKeys([]); setExpandedKeys([]); setDataScope(DATA_SCOPE.DEPARTMENT); setCustomDeptIds([]);
        try {
            void loadDeptTree();
            const [catRes, actRes] = await Promise.all([getCategoryList({ categoryTypeIn: [1, 3, 4] }), getActionList()]);
            if (seq !== permissionSeqRef.current) return;
            const categories = dtoRows<{ id: string; parentId?: string; title?: string; categoryType?: number; sortOrder?: number }>(resData(catRes));
            const actions = dtoRows<PermisAction>(resData(actRes));
            setAllActions(actions); const tree = buildPermissionTree(categories, actions);
            setPermissionTree(tree); setExpandedKeys(collectExpandableKeys(tree));
            const permRes = await getPermisList(record.id);
            if (seq !== permissionSeqRef.current) return;
            const permList = dtoRows<RolePermisRecord>(resData(permRes));
            const checked: Key[] = permList.filter(p => p.actionId && p.menuId).map(p => `a:${p.menuId}:${p.actionId}`);
            setCheckedKeys(checked); const dataRec = permList.find(p => p.resourceType === RESOURCE_TYPE.DATA);
            if (dataRec) { setDataScope(dataRec.dataScope ?? DATA_SCOPE.DEPARTMENT); if (dataRec.dataScope === DATA_SCOPE.CUSTOM && dataRec.extensions) { try { const parsed: unknown = JSON.parse(dataRec.extensions); setCustomDeptIds(Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : []); } catch { setCustomDeptIds([]); } } else setCustomDeptIds([]); } else { setDataScope(DATA_SCOPE.DEPARTMENT); setCustomDeptIds([]); }
        } catch (e) { if (seq === permissionSeqRef.current) failToast(e, '加载权限数据失败'); } finally { if (seq === permissionSeqRef.current) setPermissionLoading(false); }
    };

    /** 权限树展开/折叠 */
    const handleExpand: TreeProps['onExpand'] = keys => { setExpandedKeys(keys); setAutoExpandParent(false); };

    /** 保存权限 */
    const handlePermissionSave = async () => {
        if (!permissionRole) return;
        if (dataScope === DATA_SCOPE.CUSTOM && customDeptIds.length === 0) { message.error('自定义数据范围请至少选择一个部门'); return; }
        setPermissionLoading(true);
        const roleId = permissionRole.id;
        let backup: RolePermisRecord[] = [];
        let backupReady = false;
        try {
            const backupRes = await getPermisList(roleId); if (backupRes?.code !== 1) throw new Error(backupRes?.message || '读取原权限失败'); backup = dtoRows<RolePermisRecord>(resData(backupRes)); backupReady = true;
            const clearRes = await clearPermis(roleId); if (clearRes?.code !== 1) throw new Error(clearRes?.message || '清空权限失败');
            const items: RolePermisRecord[] = []; const menuIdSet = new Set<string>();
            checkedKeys.forEach(key => {
                const parsed = parseActionKey(key); if (!parsed) return; const { menuId, actionId } = parsed; menuIdSet.add(menuId);
                items.push(buildRolePermis(roleId, { menuId, actionId, resourceType: viewActionIds.has(actionId) ? RESOURCE_TYPE.MENU : RESOURCE_TYPE.BUTTON }));
            });
            for (const id of [...menuIdSet]) { for (let cur = parentMenuMap.get(id); cur; cur = parentMenuMap.get(cur)) menuIdSet.add(cur); }
            menuIdSet.forEach(menuId => items.push(buildRolePermis(roleId, { menuId, resourceType: RESOURCE_TYPE.MENU })));

            items.push(buildRolePermis(roleId, { resourceType: RESOURCE_TYPE.DATA, dataScope, extensions: dataScope === DATA_SCOPE.CUSTOM ? JSON.stringify(customDeptIds) : '' }));
            const addRes = await batchAddPermis(items); if (addRes?.code !== 1) throw new Error(addRes?.message || '写入权限失败');
            message.success('权限保存成功'); setPermissionVisible(false); onPermisSaved?.();
        } catch (e) {
            if (backupReady) { try { await clearPermis(roleId); if (backup.length > 0) await batchAddPermis(backup); } catch (rollbackError) { console.error('回滚角色权限失败', rollbackError); } }
            failToast(e, '保存权限失败');
        } finally { setPermissionLoading(false); }
    };

    /** 已选权限统计 */
    const permissionStats = useMemo(() => { let menuCount = 0, buttonCount = 0; checkedKeys.forEach(k => { const parsed = parseActionKey(k); if (!parsed) return; if (viewActionIds.has(parsed.actionId)) menuCount++; else buttonCount++; }); return { total: menuCount + buttonCount, menu: menuCount, button: buttonCount }; }, [checkedKeys, viewActionIds]);

    /** 渲染权限树节点 */
    const renderNode = (node: PermTreeNode) => { if (node.isMenu) { const cnt = node.children ? node.children.filter(c => !c.isMenu).length : 0; return (<div style={ViewStyle.treeRow}><AppstoreOutlined style={ViewStyle.treeNodeIcon} /><span style={node.menuType === 1 ? ViewStyle.boldText : ViewStyle.mediumText}>{node.title}</span>{cnt > 0 && (<Tag color="default" style={ViewStyle.tagCount}>{cnt} 项</Tag>)}</div>); } return (<div style={ViewStyle.treeRow}><span style={ViewStyle.treeNodeTitle}>{node.title}</span>{node.action && (<Tag color="blue" style={ViewStyle.tagCode}>{node.action.actCode}</Tag>)}</div>); };

    /** 表格列定义 */
    const columns: TableProps<RoleRecord>['columns'] = [indexColumn(page, pageSize),
    { title: '角色编码', dataIndex: 'roleCode', align: 'center', ellipsis: true },
    { title: '角色名称', dataIndex: 'roleName', align: 'center', ellipsis: true },
    { title: '排序', dataIndex: 'sortOrder', width: 64, align: 'center' },
    { title: '创建时间', width: 160, align: 'center', ellipsis: true, render: (_, r) => formatDateTime(r.ctime) },
    { title: '备注', dataIndex: 'remark', align: 'center', ellipsis: true, render: (t: string) => t || '-' },
    { title: '操作', width: 220, align: 'center', fixed: 'right', render: (_, r) => (<Space size={4}>{can(MENU_TAG.ROLE, ACT_CODE.VIEW) && <Button type="link" size="small" onClick={() => openModal('detail', r)} style={ViewStyle.actionBtn}>查看</Button>}{can(MENU_TAG.ROLE, ACT_CODE.EDIT) && <Button type="link" size="small" onClick={() => openModal('edit', r)} style={ViewStyle.actionBtn}>编辑</Button>}{r.roleCode !== 'super_admin' && (isRootAccount || !isRoleAdmin(r.roleCode ?? '')) && can(MENU_TAG.ROLE, ACT_CODE.EDIT) && (<Button type="link" size="small" onClick={() => void showPermission(r)} style={ViewStyle.actionBtn}>设权限</Button>)}{!isRoleAdmin(r.roleCode ?? '') && can(MENU_TAG.ROLE, ACT_CODE.DELETE) && (<Button type="link" size="small" danger onClick={() => confirmDelete('确定删除该角色吗？', () => void handleDelete(r.id))} style={ViewStyle.actionBtn}>删除</Button>)}</Space>) }
    ];

    return (<div style={ViewStyle.page}>
        {/** 查询工具栏 */}
        <Card variant="borderless" style={ViewStyle.toolbarCard}><div style={ViewStyle.toolbar}><Space wrap><Form form={searchForm} layout="inline" style={ViewStyle.searchFormRow}><Form.Item name="keyword" style={ViewStyle.formItemInline}><Input placeholder="搜索角色名称/编码" style={ViewStyle.searchInput} size="small" prefix={<SearchOutlined />} allowClear onPressEnter={onSearch} /></Form.Item></Form><Button icon={<SearchOutlined />} size="small" onClick={onSearch}>查询</Button><Button icon={<ReloadOutlined />} size="small" onClick={onReset}>重置</Button></Space><Space>{can(MENU_TAG.ROLE, ACT_CODE.ADD) && <Button type="primary" icon={<PlusOutlined />} size="small" onClick={() => openModal('add')}>新增角色</Button>}{selectedRowKeys.length > 0 && can(MENU_TAG.ROLE, ACT_CODE.DELETE) && (<Button danger icon={<DeleteOutlined />} size="small" onClick={() => confirmDelete(`确定删除选中的 ${selectedRowKeys.length} 条？`, () => void handleBatchDelete())}>批量删除</Button>)}{can(MENU_TAG.ROLE, ACT_CODE.DOWNLOAD) && <Button icon={<ExportOutlined />} size="small" onClick={() => setExportOpen(true)}>导出</Button>}</Space></div></Card>

        {/** 数据表格 */}
        <Card variant="borderless" style={ViewStyle.tableCard} title="角色管理"><Table size="medium" rowKey="id" columns={columns} dataSource={data} loading={loading} rowSelection={{ selectedRowKeys, onChange: setSelectedRowKeys, getCheckboxProps: r => ({ disabled: isRoleAdmin(r.roleCode ?? '') }) }} pagination={pagePagination(page, pageSize, total, handlePageChange)} /></Card>

        {/** 导出弹窗 */}
        <ExportPlugin open={exportOpen} onClose={() => setExportOpen(false)} title="角色数据" columns={exportColumns} fetchData={fetchExportData} exportFn={exportFn} saveFileBoxFn={saveFileBoxFn} exportAndSaveFn={exportAndSaveFn} />

        {/** 详情弹窗 */}
        <Modal title="角色详情" open={isDetail} onCancel={closeModal} footer={DetailFooter({ onClose: closeModal })} width={500}>{modalRecord && (<Descriptions column={2} bordered size="small" items={[{ key: 'roleCode', label: '角色编码', children: modalRecord.roleCode }, { key: 'roleName', label: '角色名称', children: modalRecord.roleName }, { key: 'sortOrder', label: '排序', children: modalRecord.sortOrder }, { key: 'ctime', label: '创建时间', children: formatDateTime(modalRecord.ctime) }, { key: 'remark', label: '备注', span: 2, children: modalRecord.remark || PLACEHOLDER.NONE }]} />)}</Modal>

        {/** 新增/编辑弹窗 */}
        <Modal forceRender title={isAdd ? '新增角色' : '编辑角色'} open={isAdd || isEdit} onCancel={closeModal} footer={EditFooter({ onCancel: closeModal, onSubmit: () => void handleSubmit?.(), loading: saving })} width={600} mask={{ closable: false }}><Form form={editForm} layout="vertical"><Form.Item name="roleCode" label="角色编码" rules={[{ required: true, message: '请输入角色编码', whitespace: true }]}><Input placeholder="如 super_admin" /></Form.Item><Form.Item name="roleName" label="角色名称" rules={[{ required: true, message: '请输入角色名称', whitespace: true }]}><Input placeholder="如 超级管理员" /></Form.Item><Form.Item name="remark" label="备注"><TextArea rows={2} placeholder="可选备注信息" /></Form.Item>{isAdd && (<Alert type="info" showIcon title="新增角色保存后默认拥有全部菜单的查看权限，请在列表点“设权限”按需裁剪。" />)}</Form></Modal>

        {/** 权限设置弹窗 */}
        <Modal title={`设置权限 - ${permissionRole?.roleName || ''}`} open={permissionVisible} onCancel={() => setPermissionVisible(false)} onOk={() => void handlePermissionSave()} width={1000} okText="保存" cancelText="取消" confirmLoading={permissionLoading} styles={ViewStyle.bodyStyles(ViewStyle.permModalBody)}>
            <div style={ViewStyle.permStatsBar}><Space><CheckSquareOutlined style={ViewStyle.iconBlue} /><span>已选择权限：</span><Tag color="blue">{permissionStats.total} 项</Tag><Tag color="blue">菜单：{permissionStats.menu}</Tag><Tag color="green">按钮：{permissionStats.button}</Tag></Space></div>
            <div style={ViewStyle.permPanel}>
                <div style={ViewStyle.permTreeCol}><Card title="权限列表" size="small" extra={<Space><Button type="link" size="small" onClick={() => { setExpandedKeys(collectAllMenuKeys(permissionTree)); setAutoExpandParent(true); }}>展开全部</Button><Button type="link" size="small" onClick={() => { setExpandedKeys([]); setAutoExpandParent(true); }}>折叠全部</Button></Space>}>{permissionLoading ? (<div style={ViewStyle.emptyBox}>加载中...</div>) : permissionTree.length === 0 ? (<div style={ViewStyle.emptyBox}>暂无权限数据</div>) : (<Tree checkable selectable={false} virtual checkedKeys={checkedKeys} expandedKeys={expandedKeys} autoExpandParent={autoExpandParent} onCheck={keys => setCheckedKeys(Array.isArray(keys) ? keys : keys.checked)} onExpand={handleExpand} treeData={permissionTree} titleRender={renderNode} />)}</Card></div>
                <div style={ViewStyle.permSideCol}>
                    <Card title="数据权限范围" size="small"><Radio.Group value={dataScope} onChange={e => setDataScope(e.target.value)} style={ViewStyle.fullWidth}><Space orientation="vertical" style={ViewStyle.fullWidth}>{DATA_SCOPE_OPTIONS.map(o => (<Radio key={o.value} value={o.value} style={ViewStyle.scopeRadio}><div style={ViewStyle.scopeRadioText}><span style={ViewStyle.scopeRadioLabel}>{o.label}</span><span style={ViewStyle.scopeRadioDesc}>{o.desc}</span></div></Radio>))}</Space></Radio.Group>{dataScope === DATA_SCOPE.CUSTOM && (<div style={ViewStyle.customDeptBox}><Divider style={ViewStyle.dividerTight} /><div style={ViewStyle.deptLabel}>选择可访问的部门：</div><TreeSelect style={ViewStyle.fullWidth} placeholder="请选择部门" allowClear multiple treeDefaultExpandAll treeData={deptTree} value={customDeptIds} onChange={setCustomDeptIds} loading={deptTreeLoading} showSearch={{ treeNodeFilterProp: 'title' }} />{customDeptIds.length === 0 && <div style={ViewStyle.deptWarn}>请至少选择一个部门</div>}</div>)}</Card>
                </div>
            </div>
        </Modal>
    </div>);
}