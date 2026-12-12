/** ActionInfoView.tsx 操作/权限位管理页面 by:Leftyer dt:2024-08-06 */

import { useCallback, useEffect, type ReactNode } from 'react';
import { Card, Table, Button, Space, Modal, Descriptions, Form, Input, InputNumber, Select, Row, Col, type TableProps } from 'antd';
import { PlusOutlined, DeleteOutlined, SearchOutlined, ReloadOutlined, ExportOutlined } from '@ant-design/icons';
import { formatDateTime, type ExportColumn, confirmDelete, indexColumn, pagePagination, toOptions, renderTag, dtoRows, resData, mapText, PLACEHOLDER, RES_TYPE_MAP, GROUP_TYPE_MAP, MENU_TAG, ACT_CODE } from '../../util.js';
import { failToast } from '../../notify.js';
import ExportPlugin from '../../components/ExportPlugin.js';
import { usePage, useCrudActions, DetailFooter, EditFooter } from '../../page.js';
import { ViewStyle } from '../../styles.js';
import type { ActionInfoViewProps, ActionQuery, ActionRecord } from '../types.js';

const { TextArea } = Input;

/** 导出列定义 */
const exportColumns: ExportColumn[] = [{ key: 'actCode', title: '操作编码', width: 16 }, { key: 'actName', title: '操作名称', width: 18 }, { key: 'resourceType', title: '资源类型', width: 12 }, { key: 'bitFlag', title: '权限位', width: 10 }, { key: 'groupType', title: '分组', width: 12 }, { key: 'sortOrder', title: '排序', width: 8 }, { key: 'ctime', title: '创建时间', width: 24 }, { key: 'remark', title: '备注', width: 100 }];

/** 主组件 */
export default function ActionInfoView({ can, getPage, getList, remove, batchRemove, add, edit, exportFn, exportAndSaveFn, saveFileBoxFn }: ActionInfoViewProps): ReactNode {
    const store = usePage<ActionRecord>();
    const { data, total, page, pageSize, loading, selectedRowKeys, setSelectedRowKeys, modalRecord, exportOpen, setExportOpen, searchForm, editForm, handlePageChange, handleSearch, handleReset, openModal: pageOpenModal, closeModal, isDetail, isAdd, isEdit, saving, loadPage } = store;

    /** 打开弹窗 */
    const openActionModal = (type: 'detail' | 'edit' | 'add', record?: ActionRecord) => pageOpenModal(type, record, type === 'add' ? { resourceType: 1, groupType: 1, sortOrder: 0 } : undefined);

    /** 构建查询条件 */
    const buildQuery = useCallback((isExport = false): ActionQuery => { const values = searchForm.getFieldsValue(); const base = { ...(values.keyword && { actNameLike: values.keyword, actCodeLike: values.keyword }), ...(values.resType && { resourceType: values.resType }), ...(values.groupType && { groupType: values.groupType }) }; return isExport ? base : { ...base, pageIndex: page, pageSize }; }, [page, pageSize, searchForm]);

    /** 加载分页列表 */
    const loadData = useCallback(() => loadPage(async () => resData<{ list?: ActionRecord[]; total?: number }>(await getPage(buildQuery()))), [buildQuery, getPage, loadPage]);

    /** 分页变化时重新加载 */
    useEffect(() => void loadData(), [loadData]);

    /** 触发搜索（回到第一页） */
    const onSearch = () => handleSearch(loadData);

    /** 重置筛选条件 */
    const onReset = () => handleReset(loadData);

    /** 导出数据转换 */
    const fetchExportData = async (): Promise<Record<string, unknown>[]> => { try { const query = selectedRowKeys.length > 0 ? { idIn: selectedRowKeys.map(String) } : buildQuery(true); const res = await getList(query); const list = dtoRows<ActionRecord>(resData(res)); return list.map(r => ({ ...r, resourceType: mapText(RES_TYPE_MAP, r.resourceType), groupType: mapText(GROUP_TYPE_MAP, r.groupType), ctime: formatDateTime(r.ctime) })); } catch (e) { failToast(e, '导出数据拉取失败'); return []; } };

    /** CRUD 三件套 */
    const { handleSubmit, handleDelete, handleBatchDelete } = useCrudActions(store, { add, edit, remove, batchRemove, reload: loadData });

    /** 表格列定义 */
    const columns: TableProps<ActionRecord>['columns'] = [indexColumn(page, pageSize),
    { title: '操作编码', dataIndex: 'actCode', align: 'center', ellipsis: true },
    { title: '操作名称', dataIndex: 'actName', align: 'center', ellipsis: true },
    { title: '资源类型', width: 90, align: 'center', render: (_, r) => renderTag(RES_TYPE_MAP, r.resourceType) },
    { title: '权限位', dataIndex: 'bitFlag', width: 72, align: 'center' },
    { title: '分组', width: 76, align: 'center', render: (_, r) => renderTag(GROUP_TYPE_MAP, r.groupType) },
    { title: '排序', dataIndex: 'sortOrder', width: 60, align: 'center' },
    { title: '创建时间', width: 160, align: 'center', ellipsis: true, render: (_, r) => formatDateTime(r.ctime) },
    { title: '操作', width: 168, align: 'center', fixed: 'right', render: (_, r) => (<Space size={4}>{can(MENU_TAG.ACTION, ACT_CODE.VIEW) && <Button type="link" size="small" onClick={() => openActionModal('detail', r)} style={ViewStyle.actionBtn}>查看</Button>}{can(MENU_TAG.ACTION, ACT_CODE.EDIT) && <Button type="link" size="small" onClick={() => openActionModal('edit', r)} style={ViewStyle.actionBtn}>编辑</Button>}{can(MENU_TAG.ACTION, ACT_CODE.DELETE) && <Button type="link" size="small" danger onClick={() => confirmDelete('确定删除该操作吗？', () => void handleDelete(r.id))} style={ViewStyle.actionBtn}>删除</Button>}</Space>) }
    ];

    return (<div style={ViewStyle.page}>
        {/** 查询工具栏 */}
        <Card variant="borderless" style={ViewStyle.toolbarCard}>
            <div style={ViewStyle.toolbar}>
                <Space wrap><Form form={searchForm} layout="inline" style={ViewStyle.searchFormRow}><Form.Item name="keyword" style={ViewStyle.formItemInline}><Input placeholder="搜索操作名称/编码" style={ViewStyle.searchInput} size="small" prefix={<SearchOutlined />} allowClear onPressEnter={onSearch} /></Form.Item><Form.Item name="resType" style={ViewStyle.formItemInline}><Select placeholder="资源类型" style={ViewStyle.filterSelect} size="small" options={toOptions(RES_TYPE_MAP)} allowClear onChange={onSearch} /></Form.Item><Form.Item name="groupType" style={ViewStyle.formItemInline}><Select placeholder="分组类型" style={ViewStyle.filterSelect} size="small" options={toOptions(GROUP_TYPE_MAP)} allowClear onChange={onSearch} /></Form.Item></Form><Button icon={<SearchOutlined />} size="small" onClick={onSearch}>查询</Button><Button icon={<ReloadOutlined />} size="small" onClick={onReset}>重置</Button></Space>
                <Space>{can(MENU_TAG.ACTION, ACT_CODE.ADD) && <Button type="primary" icon={<PlusOutlined />} size="small" onClick={() => openActionModal('add')}>新增操作</Button>}{selectedRowKeys.length > 0 && can(MENU_TAG.ACTION, ACT_CODE.DELETE) && (<Button danger icon={<DeleteOutlined />} size="small" onClick={() => confirmDelete(`确定删除选中的 ${selectedRowKeys.length} 条？`, () => void handleBatchDelete())}>批量删除</Button>)}{can(MENU_TAG.ACTION, ACT_CODE.DOWNLOAD) && <Button icon={<ExportOutlined />} size="small" onClick={() => setExportOpen(true)}>导出</Button>}</Space>
            </div>
        </Card>

        {/** 数据表格 */}
        <Card variant="borderless" style={ViewStyle.tableCard} title="操作/权限位管理"><Table<ActionRecord> size="medium" rowKey="id" columns={columns} dataSource={data} loading={loading} rowSelection={{ selectedRowKeys, onChange: setSelectedRowKeys }} pagination={pagePagination(page, pageSize, total, handlePageChange)} /></Card>

        {/** 导出弹窗 */}
        <ExportPlugin open={exportOpen} onClose={() => setExportOpen(false)} title="操作权限" columns={exportColumns} fetchData={fetchExportData} exportFn={exportFn} saveFileBoxFn={saveFileBoxFn} exportAndSaveFn={exportAndSaveFn} />

        {/** 详情弹窗 */}
        <Modal title="操作详情" open={isDetail} onCancel={closeModal} footer={DetailFooter({ onClose: closeModal })} width={520}>{modalRecord && (<Descriptions column={2} bordered size="small" items={[{ key: 'actCode', label: '操作编码', children: modalRecord.actCode }, { key: 'actName', label: '操作名称', children: modalRecord.actName }, { key: 'resourceType', label: '资源类型', children: renderTag(RES_TYPE_MAP, modalRecord.resourceType) }, { key: 'groupType', label: '分组', children: renderTag(GROUP_TYPE_MAP, modalRecord.groupType) }, { key: 'bitFlag', label: '权限位', children: modalRecord.bitFlag }, { key: 'sortOrder', label: '排序', children: modalRecord.sortOrder }, { key: 'ctime', label: '创建时间', span: 2, children: formatDateTime(modalRecord.ctime) }, { key: 'remark', label: '备注', span: 2, children: modalRecord.remark || PLACEHOLDER.NONE }]} />)}</Modal>

        {/** 新增/编辑弹窗 */}
        <Modal forceRender title={isAdd ? '新增操作' : '编辑操作'} open={isAdd || isEdit} onCancel={closeModal} footer={EditFooter({ onCancel: closeModal, onSubmit: () => void handleSubmit?.(), loading: saving })} width={600} mask={{ closable: false }}>
            <Form form={editForm} layout="vertical">
                <Row gutter={16}><Col span={12}><Form.Item name="actCode" label="操作编码" rules={[{ required: true, message: '请输入操作编码', whitespace: true }]}><Input placeholder="如 VIEW/ADD/EDIT/DELETE" /></Form.Item></Col><Col span={12}><Form.Item name="actName" label="操作名称" rules={[{ required: true, message: '请输入操作名称', whitespace: true }]}><Input placeholder="如 查看/新增/编辑/删除" /></Form.Item></Col></Row>
                <Row gutter={16}><Col span={8}><Form.Item name="resourceType" label="资源类型" rules={[{ required: true }]} style={ViewStyle.formItemFlex}><Select<number> options={toOptions(RES_TYPE_MAP)} /></Form.Item></Col><Col span={8}><Form.Item name="groupType" label="分组类型" rules={[{ required: true }]} style={ViewStyle.formItemFlex}><Select<number> options={toOptions(GROUP_TYPE_MAP)} /></Form.Item></Col><Col span={8}><Form.Item name="sortOrder" label="排序" tooltip="自动计算"><InputNumber min={0} style={ViewStyle.fullWidth} /></Form.Item></Col></Row>
                <Row gutter={16}><Col span={24}><Form.Item name="remark" label="备注"><TextArea rows={2} placeholder="可选备注信息" /></Form.Item></Col></Row>
            </Form>
        </Modal>
    </div>);
}