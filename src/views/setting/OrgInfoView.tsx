/** OrgInfoView.tsx 组织管理页面 by:Leftyer dt:2024-08-06 */

import { useState, useEffect, useMemo, useCallback, useRef, type Key, type ReactNode } from 'react';
import { Card, Table, Tag, Button, Space, Modal, Descriptions, Form, Input, InputNumber, TreeSelect, Row, Col, type TableProps } from 'antd';
import { PlusOutlined, DeleteOutlined, SearchOutlined, ReloadOutlined, ExportOutlined, ApartmentOutlined } from '@ant-design/icons';
import { formatDateTime, type ExportColumn, confirmDelete, PLACEHOLDER, renderExpandIcon, collectVisibleIds, subtreeIdsOf, buildTreeData, buildTreeByParent, dtoRows, resData, MENU_TAG, ACT_CODE, type OrgRecord, type OrgTreeNode } from '../../util.js';
import ExportPlugin from '../../components/ExportPlugin.js';
import { failToast } from '../../notify.js';
import { usePage, useCrudActions, DetailFooter, EditFooter } from '../../page.js';
import { ViewStyle } from '../../styles.js';
import type { OrgInfoViewProps } from '../types.js';

const { TextArea } = Input;

/** 导出列定义 */
const exportColumns: ExportColumn[] = [{ key: 'orgCode', title: '组织编码', width: 14 }, { key: 'orgName', title: '组织名称', width: 18 }, { key: 'orgLevel', title: '层级', width: 8 }, { key: 'parentName', title: '父级', width: 20 }, { key: 'sortOrder', title: '排序', width: 8 }, { key: 'ctime', title: '创建时间', width: 24 }, { key: 'remark', title: '备注', width: 100 }];

/** 平铺转树 */
const buildOrgTree = (list: OrgRecord[]): OrgTreeNode[] => buildTreeData(list.slice().sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)));

/** 获取父级名称 */
const getParentName = (list: OrgRecord[], parentId?: string): string => list.find(item => item.id === parentId)?.orgName || PLACEHOLDER.EMPTY;

/** 根据父级计算层级 */
const calcOrgLevel = (parentId: string, list: OrgRecord[]): number => { if (!parentId) return 1; const parent = list.find(item => item.id === parentId); return parent ? (parent.orgLevel || 1) + 1 : 1; };

/** 收集可展开 key */
const collectExpandKeys = (nodes: OrgTreeNode[]): string[] => nodes.reduce<string[]>((acc, n) => { if (n.children?.length) { acc.push(n.id); acc.push(...collectExpandKeys(n.children)); } return acc; }, []);

/** 主组件 */
export default function OrgInfoView({ can, getList, add, edit, remove, batchRemove, exportFn, exportAndSaveFn, saveFileBoxFn }: OrgInfoViewProps): ReactNode {
    const store = usePage<OrgRecord>();
    const { data: flatData, loading, selectedRowKeys, setSelectedRowKeys, modalRecord, saving, exportOpen, setExportOpen, searchForm, editForm, handleReset: pageHandleReset, openModal: pageOpenModal, closeModal, isDetail, isAdd, isEdit, loadPage } = store;

    /** 组织树数据 */
    const treeData = useMemo(() => buildOrgTree(flatData), [flatData]);

    /** 树表格展开行 keys */
    const [expandedRowKeys, setExpandedRowKeys] = useState<Key[]>([]);

    /** 是否已完成首次全展开 */
    const expandedInitRef = useRef(false);

    /** 前端关键词过滤词 */
    const [keyword, setKeyword] = useState('');

    /** 上次关键词 */
    const lastKeywordRef = useRef('');

    /** 加载组织列表 */
    const loadData = useCallback(() => loadPage(async () => { const res = await getList({}); const list = res?.code === 1 && res.data ? dtoRows<OrgRecord>(res.data) : []; return { list, total: list.length }; }), [getList, loadPage]);

    /** 页面初始化加载 */
    useEffect(() => void loadData(), [loadData]);

    /** 顶级组织 key */
    const topLevelKeys = useMemo(() => flatData.filter(item => !item.parentId).map(item => item.id), [flatData]);

    /** 含子节点组织 */
    const parentIdSet = useMemo(() => new Set(flatData.map(item => item.parentId).filter(Boolean)), [flatData]);

    /** 首载展开顶级组织 */
    useEffect(() => { if (expandedInitRef.current || flatData.length === 0) return; expandedInitRef.current = true; setExpandedRowKeys(topLevelKeys); }, [flatData.length, topLevelKeys]);

    /** 搜索过滤 */
    const filteredData = useMemo(() => { if (!keyword) return treeData; const k = keyword.toLowerCase(); const visible = collectVisibleIds(flatData, item => (item.orgName ?? '').toLowerCase().includes(k) || (item.orgCode ?? '').toLowerCase().includes(k)); return buildOrgTree(flatData.filter(item => visible.has(item.id))); }, [treeData, flatData, keyword]);

    /** 关键词变化时展开命中项 */
    useEffect(() => { if (lastKeywordRef.current === keyword) return; lastKeywordRef.current = keyword; setExpandedRowKeys(keyword ? [...topLevelKeys, ...collectExpandKeys(filteredData)] : topLevelKeys); }, [keyword, filteredData, topLevelKeys]);

    /** 触发搜索 */
    const handleSearch = () => { setKeyword((searchForm.getFieldValue('keyword') || '').trim()); };

    /** 重置筛选条件并重新加载 */
    const handleReset = () => { setKeyword(''); setExpandedRowKeys(topLevelKeys); pageHandleReset(() => void loadData()); };

    /** 打开弹窗 */
    const openModal = (type: 'detail' | 'edit' | 'add', record?: OrgRecord) => pageOpenModal(type, record, type === 'add' ? { orgLevel: 1, sortOrder: 0, parentId: undefined } : type === 'edit' && record ? { parentId: record.parentId || undefined, orgLevel: calcOrgLevel(record.parentId || '', flatData) } : undefined);

    /** 父级切换自动计算层级 */
    const handleParentChange = (value: string | undefined) => editForm.setFieldsValue({ orgLevel: calcOrgLevel(value || '', flatData) });

    /** CRUD 三件套 */
    const { handleSubmit, handleDelete, handleBatchDelete } = useCrudActions(store, { add, edit, remove, batchRemove, reload: loadData, failMsg: isAdd => (isAdd ? '新增失败' : '编辑失败') });

    /** 导出数据转换 */
    const fetchExportData = async (): Promise<Record<string, unknown>[]> => { try { const res = await getList(selectedRowKeys.length > 0 ? { idIn: selectedRowKeys.map(String) } : {}); const rows = dtoRows<OrgRecord>(resData(res)); const k = keyword.toLowerCase(); const list = keyword ? rows.filter(item => (item.orgName ?? '').toLowerCase().includes(k) || (item.orgCode ?? '').toLowerCase().includes(k)) : rows; const names = new Map(rows.map(item => [item.id, item.orgName] as const)); return list.map(r => ({ orgCode: r.orgCode ?? '', orgName: r.orgName ?? '', orgLevel: r.orgLevel ?? 0, parentName: r.parentId ? names.get(r.parentId) || r.parentId : PLACEHOLDER.EMPTY_TOP, sortOrder: r.sortOrder ?? 0, ctime: formatDateTime(r.ctime), remark: r.remark ?? '' })); } catch (e) { failToast(e, '导出数据拉取失败'); return []; } };

    /** 父级可选树 */
    const parentTree = useMemo(() => { if (!isEdit || !modalRecord) return flatData; const exclude = subtreeIdsOf(treeData, modalRecord.id); return flatData.filter(item => !exclude.has(item.id)); }, [flatData, treeData, modalRecord, isEdit]);

    /** TreeSelect 数据 */
    const treeSelectData = useMemo(() => buildTreeByParent(parentTree, item => ({ title: `${item.orgName} (${item.orgCode})`, value: item.id, key: item.id })), [parentTree]);

    /** 表格列定义 */
    const columns: TableProps<OrgRecord>['columns'] = [
        { title: '名称', dataIndex: 'orgName', width: 220, ellipsis: true, render: (text, r) => (<Space><ApartmentOutlined style={ViewStyle.iconBlue} /><span style={!r.parentId ? ViewStyle.boldText : undefined}>{text}</span>{!r.parentId && <Tag color="blue">顶级组织</Tag>}</Space>) },
        { title: '编码', dataIndex: 'orgCode', width: 120, align: 'center', ellipsis: true },
        { title: '层级', dataIndex: 'orgLevel', width: 72, align: 'center', render: level => <Tag color={level <= 2 ? 'green' : level <= 4 ? 'blue' : 'purple'}>{level}</Tag> },
        { title: '父级', dataIndex: 'parentId', width: 150, align: 'center', ellipsis: true, render: pid => getParentName(flatData, pid) },
        { title: '排序', dataIndex: 'sortOrder', width: 60, align: 'center' },
        { title: '操作', width: 170, align: 'center', fixed: 'right', render: (_, r) => (<Space size={4}>{can(MENU_TAG.ORG, ACT_CODE.VIEW) && <Button type="link" size="small" onClick={() => openModal('detail', r)} style={ViewStyle.actionBtn}>查看</Button>}{can(MENU_TAG.ORG, ACT_CODE.EDIT) && <Button type="link" size="small" onClick={() => openModal('edit', r)} style={ViewStyle.actionBtn}>编辑</Button>}{can(MENU_TAG.ORG, ACT_CODE.DELETE) && <Button type="link" size="small" danger onClick={() => confirmDelete('确定删除该组织吗？', () => void handleDelete(r.id))} style={ViewStyle.actionBtn}>删除</Button>}</Space>) }
    ];

    return (<div style={ViewStyle.page}>
        {/** 查询工具栏 */}
        <Card variant="borderless" style={ViewStyle.toolbarCard}>
            <div style={ViewStyle.toolbar}>
                <Space wrap><Form form={searchForm} layout="inline" style={ViewStyle.searchFormRow}><Form.Item name="keyword" style={ViewStyle.formItemInline}><Input placeholder="搜索组织名称或编码" style={ViewStyle.searchInput} size="small" prefix={<SearchOutlined />} allowClear onPressEnter={handleSearch} /></Form.Item></Form><Button icon={<SearchOutlined />} size="small" onClick={handleSearch}>查询</Button><Button icon={<ReloadOutlined />} size="small" onClick={handleReset}>重置</Button><Button type="link" size="small" onClick={() => setExpandedRowKeys(collectExpandKeys(filteredData))}>展开全部</Button><Button type="link" size="small" onClick={() => setExpandedRowKeys([])}>折叠全部</Button></Space>
                <Space>{can(MENU_TAG.ORG, ACT_CODE.ADD) && <Button type="primary" icon={<PlusOutlined />} size="small" onClick={() => openModal('add')}>新增组织</Button>}{selectedRowKeys.length > 0 && can(MENU_TAG.ORG, ACT_CODE.DELETE) && (<Button danger icon={<DeleteOutlined />} size="small" onClick={() => confirmDelete(`确定删除选中的 ${selectedRowKeys.length} 条？`, () => void handleBatchDelete())}>批量删除</Button>)}{can(MENU_TAG.ORG, ACT_CODE.DOWNLOAD) && <Button icon={<ExportOutlined />} size="small" onClick={() => setExportOpen(true)}>导出</Button>}</Space>
            </div>
        </Card>

        {/** 树形表格 */}
        <Card variant="borderless" style={ViewStyle.tableCard} title="组织管理"><Table<OrgTreeNode> virtual size="medium" rowKey="id" columns={columns} dataSource={filteredData} loading={loading} pagination={false} scroll={{ x: 840, y: 560 }} rowSelection={{ selectedRowKeys, onChange: setSelectedRowKeys, getCheckboxProps: r => ({ disabled: parentIdSet.has(r.id) }) }} components={{ ExpandIcon: renderExpandIcon }} expandable={{ expandedRowKeys, onExpand: (expanded, r) => setExpandedRowKeys(expanded ? [...expandedRowKeys, r.id] : expandedRowKeys.filter(k => k !== r.id)) }} /></Card>

        {/** 导出弹窗 */}
        <ExportPlugin open={exportOpen} onClose={() => setExportOpen(false)} title="组织数据" columns={exportColumns} fetchData={fetchExportData} exportFn={exportFn} saveFileBoxFn={saveFileBoxFn} exportAndSaveFn={exportAndSaveFn} />

        {/** 详情弹窗 */}
        <Modal title="组织详情" open={isDetail} onCancel={closeModal} footer={DetailFooter({ onClose: closeModal })} width={600}>{modalRecord && (<Descriptions column={2} bordered size="small" items={[{ key: 'orgCode', label: '组织编码', children: modalRecord.orgCode }, { key: 'orgName', label: '组织名称', children: modalRecord.orgName }, { key: 'orgLevel', label: '层级', children: (<Tag color="blue">{modalRecord.orgLevel}</Tag>) }, { key: 'parentId', label: '父级', children: getParentName(flatData, modalRecord.parentId) }, { key: 'sortOrder', label: '排序', children: modalRecord.sortOrder }, { key: 'ctime', label: '创建时间', children: formatDateTime(modalRecord.ctime) }, { key: 'remark', label: '备注', span: 2, children: modalRecord.remark || PLACEHOLDER.NONE }]} />)}</Modal>

        {/** 新增/编辑弹窗 */}
        <Modal forceRender title={isAdd ? '新增组织' : '编辑组织'} open={isAdd || isEdit} onCancel={closeModal} footer={EditFooter({ onCancel: closeModal, onSubmit: () => void handleSubmit?.(), loading: saving })} width={600} mask={{ closable: false }}>
            <Form form={editForm} layout="vertical">
                <Row gutter={16}><Col span={12}><Form.Item name="orgCode" label="组织编码" rules={[{ required: true, message: '请输入组织编码', whitespace: true }]}><Input placeholder="如 ORG001" /></Form.Item></Col><Col span={12}><Form.Item name="orgName" label="组织名称" rules={[{ required: true, message: '请输入组织名称', whitespace: true }]}><Input placeholder="如 技术研发部" /></Form.Item></Col></Row>
                <Row gutter={16}><Col span={12}><Form.Item name="parentId" label="父级组织"><TreeSelect showSearch={{ treeNodeFilterProp: 'title' }} treeDefaultExpandAll placeholder="留空为顶级组织" allowClear treeData={treeSelectData} onChange={handleParentChange} style={ViewStyle.fullWidth} /></Form.Item></Col><Col span={6}><Form.Item name="orgLevel" label="层级" tooltip="根据父级自动计算"><InputNumber disabled style={ViewStyle.fullWidth} min={1} /></Form.Item></Col><Col span={6}><Form.Item name="sortOrder" label="排序" tooltip="自动计算"><InputNumber min={0} style={ViewStyle.fullWidth} /></Form.Item></Col></Row>
                <Row><Col span={24}><Form.Item name="remark" label="备注"><TextArea rows={2} placeholder="可选备注信息" /></Form.Item></Col></Row>
            </Form>
        </Modal>
    </div>);
}