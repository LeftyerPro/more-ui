/** MenuInfoView.tsx 菜单/分类管理页面 by:Leftyer dt:2024-08-06 */

import { useState, useEffect, useMemo, useCallback, useRef, type Key, type ReactNode } from 'react';
import { Card, Table, Button, Space, Modal, Descriptions, Form, Input, Select, InputNumber, TreeSelect, Row, Col, type TableProps } from 'antd';
import { PlusOutlined, DeleteOutlined, SearchOutlined, ReloadOutlined, ExportOutlined } from '@ant-design/icons';
import { formatDateTime, type ExportColumn, confirmDelete, toOptions, renderTag, PLACEHOLDER, renderExpandIcon, collectVisibleIds, subtreeIdsOf, buildTreeData, dtoRows, resData, STATUS_MAP, MENU_TAG, ACT_CODE, type CategoryRecord, type MenuTreeNode, type TreeOption } from '../../util.js';
import ExportPlugin from '../../components/ExportPlugin.js';
import { failToast } from '../../notify.js';
import { DetailFooter, EditFooter, useCrudActions, usePage } from '../../page.js';
import { ViewStyle } from '../../styles.js';
import type { MenuInfoViewProps } from '../types.js';

const { TextArea } = Input;

/** 导出列定义 */
const exportColumns: ExportColumn[] = [{ key: 'title', title: '菜单名称', width: 20 }, { key: 'icon', title: '图标', width: 10 }, { key: 'tag', title: '标识', width: 16 }, { key: 'categoryType', title: '类型', width: 10 }, { key: 'categoryStatus', title: '状态', width: 8 }, { key: 'sortOrder', title: '排序', width: 8 }, { key: 'parentName', title: '父级', width: 20 }, { key: 'ctime', title: '创建时间', width: 24 }, { key: 'remark', title: '备注', width: 100 }];

/** 收集树中所有节点 ID */
const collectAllIds = (nodes: MenuTreeNode[]): string[] => nodes.flatMap(n => [n.id, ...collectAllIds(n.children ?? [])]);

/** 转 TreeSelect */
const toTreeSelectNode = (node: MenuTreeNode): TreeOption => ({ title: node.title ?? '', value: node.id, key: node.id, children: node.children?.map(toTreeSelectNode) ?? [] });

/** 主组件 */
export default function MenuInfoView({ can, categoryTypeMap, getList, add, edit, remove, batchRemove, exportFn, exportAndSaveFn, saveFileBoxFn }: MenuInfoViewProps): ReactNode {
    const store = usePage<CategoryRecord>();
    const { data, loading, selectedRowKeys, setSelectedRowKeys, modalRecord, modalType, saving, exportOpen, setExportOpen, searchForm, editForm, loadPage, openModal: pageOpenModal, closeModal, isDetail, isAdd, isEdit } = store;

    /** 前端关键词过滤词 */
    const [keyword, setKeyword] = useState('');

    /** 上次过滤词 */
    const lastKeywordRef = useRef('');

    /** 树表格展开行 keys */
    const [expandedRowKeys, setExpandedRowKeys] = useState<Key[]>([]);

    /** 构建查询条件 */
    const buildQuery = useCallback((): Record<string, unknown> => { const values = searchForm.getFieldsValue(); return { ...(values.categoryType && { categoryType: values.categoryType }), ...(values.categoryStatus && { categoryStatus: values.categoryStatus }) }; }, [searchForm]);

    /** 加载菜单列表 */
    const loadData = useCallback(() => loadPage(async () => { const res = await getList(buildQuery()); const list = res?.code === 1 && res.data ? dtoRows<CategoryRecord>(res.data) : []; return { list, total: list.length }; }), [buildQuery, getList, loadPage]);

    /** 页面初始化加载 */
    useEffect(() => void loadData(), [loadData]);

    /** 前端关键词搜索 */
    const handleSearch = () => { const next = (searchForm.getFieldValue('keyword') || '').trim(); if (next === keyword) void loadData(); else setKeyword(next); };

    /** 后端筛选（类型/状态） */
    const handleFilter = () => void loadData();

    /** 重置筛选条件并重新加载 */
    const handleReset = () => { setSelectedRowKeys([]); searchForm.resetFields(); setKeyword(''); setExpandedRowKeys([]); void loadData(); };

    /** 导出数据转换 */
    const fetchExportData = async (): Promise<Record<string, unknown>[]> => { try { const res = await getList(selectedRowKeys.length > 0 ? { idIn: selectedRowKeys.map(String) } : buildQuery()); const rows = dtoRows<CategoryRecord>(resData(res)); const k = keyword.toLowerCase(); const list = keyword ? rows.filter(item => (item.title ?? '').toLowerCase().includes(k) || (item.tag ?? '').toLowerCase().includes(k)) : rows; const names = new Map(rows.map(item => [item.id, item.title] as const)); return list.map(r => ({ ...r, parentName: r.parentId ? names.get(r.parentId) || r.parentId : PLACEHOLDER.EMPTY_TOP, categoryType: (categoryTypeMap[r.categoryType ?? 0] ?? categoryTypeMap[1]).text, categoryStatus: (STATUS_MAP[r.categoryStatus ?? 0] ?? STATUS_MAP[1]).text, ctime: formatDateTime(r.ctime) })); } catch (e) { failToast(e, '导出数据拉取失败'); return []; } };

    /** 计算下一个排序号 */
    const getNextSortOrder = (parentId: string): number => { const siblings = data.filter(item => item.parentId === parentId); return siblings.length ? Math.max(...siblings.map(item => item.sortOrder ?? 0)) + 1 : 0; };

    /** 重算排序号 */
    const handleParentIdChange = (value: string | undefined) => editForm.setFieldsValue({ sortOrder: getNextSortOrder(value || '') });

    /** 打开弹窗 */
    const openModal = (type: 'detail' | 'edit' | 'add', record?: CategoryRecord) => pageOpenModal(type, record, type === 'add' ? { categoryType: 1, categoryStatus: 1, sortOrder: 0, parentId: undefined } : undefined);

    /** CRUD 三件套 */
    const { handleSubmit, handleDelete, handleBatchDelete } = useCrudActions(store, { add, edit, remove, batchRemove, reload: () => void loadData() });

    /** 原始树 */
    const treeData = useMemo(() => buildTreeData(data), [data]);

    /** 树形数据 */
    const filteredData = useMemo(() => { if (!keyword) return treeData; const k = keyword.toLowerCase(); const visible = collectVisibleIds(data, item => (item.title ?? '').toLowerCase().includes(k) || (item.tag ?? '').toLowerCase().includes(k)); return buildTreeData(data.filter(item => visible.has(item.id))); }, [treeData, data, keyword]);

    /** 搜索展开过滤节点 */
    useEffect(() => { if (lastKeywordRef.current === keyword) return; lastKeywordRef.current = keyword; setExpandedRowKeys(keyword ? collectAllIds(filteredData) : []); }, [keyword, filteredData]);

    /** 父级可选树 */
    const parentTree = useMemo(() => { if (modalType !== 'edit' || !modalRecord) return treeData; const exclude = subtreeIdsOf(treeData, modalRecord.id); const filter = (nodes: MenuTreeNode[]): MenuTreeNode[] => nodes.filter(n => !exclude.has(n.id)).map(n => ({ ...n, children: filter(n.children ?? []) })); return filter(treeData); }, [treeData, modalType, modalRecord]);

    /** 表格列定义 */
    const columns: TableProps<CategoryRecord>['columns'] = [
        { title: '菜单名称', dataIndex: 'title', align: 'left', width: 200, ellipsis: true },
        { title: '图标', dataIndex: 'icon', align: 'center', width: 180, ellipsis: true },
        { title: '标识', dataIndex: 'tag', align: 'center', width: 120, ellipsis: true },
        { title: '类型', width: 84, align: 'center', render: (_, r) => renderTag(categoryTypeMap, r.categoryType) },
        { title: '状态', width: 72, align: 'center', render: (_, r) => renderTag(STATUS_MAP, r.categoryStatus) },
        { title: '排序', dataIndex: 'sortOrder', width: 56, align: 'center' },
        { title: '操作', width: 160, align: 'center', fixed: 'right', render: (_, r) => (<Space size={4}>{can(MENU_TAG.MENU, ACT_CODE.VIEW) && <Button type="link" size="small" onClick={() => openModal('detail', r)} style={ViewStyle.actionBtn}>查看</Button>}{can(MENU_TAG.MENU, ACT_CODE.EDIT) && <Button type="link" size="small" onClick={() => openModal('edit', r)} style={ViewStyle.actionBtn}>编辑</Button>}{can(MENU_TAG.MENU, ACT_CODE.DELETE) && <Button type="link" size="small" danger onClick={() => confirmDelete('确定删除该菜单吗？', () => void handleDelete(r.id))} style={ViewStyle.actionBtn}>删除</Button>}</Space>) }
    ];

    return (<div style={ViewStyle.page}>
        {/** 查询工具栏 */}
        <Card variant="borderless" style={ViewStyle.toolbarCard}>
            <div style={ViewStyle.toolbar}>
                <Space wrap><Form form={searchForm} layout="inline" style={ViewStyle.searchFormRow}><Form.Item name="keyword" style={ViewStyle.formItemInline}><Input placeholder="搜索菜单名称" style={ViewStyle.searchInput} size="small" prefix={<SearchOutlined />} allowClear onPressEnter={handleSearch} /></Form.Item><Form.Item name="categoryType" style={ViewStyle.formItemInline}><Select placeholder="菜单类型" style={ViewStyle.filterSelect} size="small" options={toOptions(categoryTypeMap)} allowClear onChange={handleFilter} /></Form.Item><Form.Item name="categoryStatus" style={ViewStyle.formItemInline}><Select placeholder="状态" style={ViewStyle.filterSelect} size="small" options={toOptions(STATUS_MAP)} allowClear onChange={handleFilter} /></Form.Item></Form><Button icon={<SearchOutlined />} size="small" onClick={handleSearch}>查询</Button><Button icon={<ReloadOutlined />} size="small" onClick={handleReset}>重置</Button></Space>
                <Space>{can(MENU_TAG.MENU, ACT_CODE.ADD) && <Button type="primary" icon={<PlusOutlined />} size="small" onClick={() => openModal('add')}>新增菜单</Button>}{selectedRowKeys.length > 0 && can(MENU_TAG.MENU, ACT_CODE.DELETE) && (<Button danger icon={<DeleteOutlined />} size="small" onClick={() => confirmDelete(`确定删除选中的 ${selectedRowKeys.length} 条？`, () => void handleBatchDelete())}>批量删除</Button>)}{can(MENU_TAG.MENU, ACT_CODE.DOWNLOAD) && <Button icon={<ExportOutlined />} size="small" onClick={() => setExportOpen(true)}>导出</Button>}</Space>
            </div>
        </Card>

        {/** 树形表格 */}
        <Card variant="borderless" style={ViewStyle.tableCard} title="菜单管理"><Table<MenuTreeNode> virtual size="medium" rowKey="id" columns={columns} dataSource={filteredData} loading={loading} rowSelection={{ selectedRowKeys, onChange: setSelectedRowKeys }} pagination={false} scroll={{ x: 900, y: 560 }} components={{ ExpandIcon: renderExpandIcon }} expandable={{ expandedRowKeys: expandedRowKeys, onExpand: (expanded, record) => { if (expanded) setExpandedRowKeys(prev => [...prev, record.id]); else setExpandedRowKeys(prev => prev.filter(k => k !== record.id)); } }} /></Card>

        {/** 导出弹窗 */}
        <ExportPlugin open={exportOpen} onClose={() => setExportOpen(false)} title="菜单数据" columns={exportColumns} fetchData={fetchExportData} exportFn={exportFn} saveFileBoxFn={saveFileBoxFn} exportAndSaveFn={exportAndSaveFn} />

        {/** 详情弹窗 */}
        <Modal title="菜单详情" open={isDetail} onCancel={closeModal} footer={DetailFooter({ onClose: closeModal })} width={520}>{modalRecord && (<Descriptions column={2} bordered size="small" items={[{ key: 'title', label: '菜单名称', children: modalRecord.title }, { key: 'categoryType', label: '类型', children: renderTag(categoryTypeMap, modalRecord.categoryType) }, { key: 'tag', label: '标识', children: modalRecord.tag }, { key: 'categoryStatus', label: '状态', children: renderTag(STATUS_MAP, modalRecord.categoryStatus) }, { key: 'icon', label: '图标', children: modalRecord.icon }, { key: 'sortOrder', label: '排序', children: modalRecord.sortOrder }, { key: 'parentId', label: '父级ID', span: 2, children: modalRecord.parentId || PLACEHOLDER.EMPTY_TOP }, { key: 'ctime', label: '创建时间', span: 2, children: formatDateTime(modalRecord.ctime) }, { key: 'remark', label: '备注', span: 2, children: modalRecord.remark || PLACEHOLDER.NONE }]} />)}</Modal>

        {/** 新增/编辑弹窗 */}
        <Modal forceRender title={isAdd ? '新增菜单' : '编辑菜单'} open={isAdd || isEdit} onCancel={closeModal} footer={EditFooter({ onCancel: closeModal, onSubmit: () => void handleSubmit?.(), loading: saving })} width={600} mask={{ closable: false }}>
            <Form form={editForm} layout="vertical">
                <Row gutter={16}><Col span={12}><Form.Item name="title" label="菜单名称" rules={[{ required: true, message: '请输入菜单名称', whitespace: true }]}><Input placeholder="如 系统管理" /></Form.Item></Col><Col span={12}><Form.Item name="icon" label="图标" rules={[{ required: true, message: '请输入图标', whitespace: true }]}><Input placeholder="如 SettingOutlined" /></Form.Item></Col></Row>
                <Row gutter={16}><Col span={12}><Form.Item name="tag" label="标识" rules={[{ required: true, message: '请输入标识', whitespace: true }]}><Input placeholder="如 SYS_MANAGE" /></Form.Item></Col><Col span={12}><Form.Item name="parentId" label="父级菜单"><TreeSelect placeholder="留空为顶级菜单" allowClear showSearch={{ treeNodeFilterProp: 'title' }} treeDefaultExpandAll onChange={handleParentIdChange} treeData={parentTree.map(toTreeSelectNode)} style={ViewStyle.fullWidth} /></Form.Item></Col></Row>
                <Row gutter={16}><Col span={8}><Form.Item name="categoryType" label="类型" rules={[{ required: true }]} style={ViewStyle.formItemFlex}><Select<number> options={toOptions(categoryTypeMap)} /></Form.Item></Col><Col span={8}><Form.Item name="categoryStatus" label="状态" rules={[{ required: true }]} style={ViewStyle.formItemFlex}><Select<number> options={toOptions(STATUS_MAP)} /></Form.Item></Col><Col span={8}><Form.Item name="sortOrder" label="排序" tooltip="自动计算"><InputNumber min={0} style={ViewStyle.fullWidth} /></Form.Item></Col></Row>
                <Form.Item name="remark" label="备注"><TextArea rows={2} placeholder="可选备注信息" /></Form.Item>
            </Form>
        </Modal>
    </div>);
}