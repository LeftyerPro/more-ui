/** DictInfoView.tsx 字典管理页面 by:Leftyer dt:2024-08-06 */

import { useCallback, useEffect, type ReactNode } from 'react';
import { Card, Table, Button, Space, Modal, Descriptions, Form, Input, Select, Row, Col, InputNumber, message, type TableProps } from 'antd';
import { PlusOutlined, DeleteOutlined, SearchOutlined, ReloadOutlined, ExportOutlined } from '@ant-design/icons';
import { formatDateTime, type ExportColumn, confirmDelete, indexColumn, pagePagination, toOptions, renderTag, dtoRows, resData, mapText, PLACEHOLDER, DIC_TYPE_MAP, MENU_TAG, ACT_CODE } from '../../util.js';
import { failToast } from '../../notify.js';
import ExportPlugin from '../../components/ExportPlugin.js';
import { usePage, useCrudActions, DetailFooter, EditFooter } from '../../page.js';
import { useMenuReload } from '../../store/globalState.js';
import { ViewStyle } from '../../styles.js';
import type { DictInfoViewProps, DictQuery, DictRecord } from '../types.js';

const { TextArea } = Input;

/** 导出列定义 */
const exportColumns: ExportColumn[] = [{ key: 'dickey', title: '字典键', width: 18 }, { key: 'dicVal', title: '字典值', width: 22 }, { key: 'dicType', title: '类型', width: 12 }, { key: 'sortOrder', title: '排序', width: 8 }, { key: 'ctime', title: '创建时间', width: 24 }, { key: 'remark', title: '备注', width: 100 }];

/** 主组件 */
export default function DictInfoView({ can, getPage, getList, remove, batchRemove, add, edit, exportFn, exportAndSaveFn, saveFileBoxFn }: DictInfoViewProps): ReactNode {
    const store = usePage<DictRecord>();
    const { data, total, page, pageSize, loading, selectedRowKeys, setSelectedRowKeys, modalRecord, exportOpen, setExportOpen, searchForm, editForm, handlePageChange, handleSearch, handleReset, openModal: pageOpenModal, closeModal, isDetail, isAdd, isEdit, saving, loadPage } = store;

    /** 打开弹窗 */
    const openModal = (type: 'detail' | 'edit' | 'add', record?: DictRecord) => pageOpenModal(type, record, type === 'add' ? { dicType: 1, sortOrder: 0 } : undefined);

    /** 菜单重载句柄 */
    const reloadMenu = useMenuReload();

    /** 构建查询条件 */
    const buildQuery = useCallback((isExport = false): DictQuery => { const values = searchForm.getFieldsValue(); const base = { ...(values.keyword && { dickeyLike: values.keyword, dicValLike: values.keyword }), ...(values.dicType && { dicType: values.dicType }) }; return isExport ? base : { ...base, pageIndex: page, pageSize }; }, [page, pageSize, searchForm]);

    /** 加载分页列表 */
    const loadData = useCallback(() => loadPage(async () => resData<{ list?: DictRecord[]; total?: number }>(await getPage(buildQuery()))), [buildQuery, getPage, loadPage]);

    /** 分页变化时重新加载 */
    useEffect(() => void loadData(), [loadData]);

    /** 触发搜索（回到第一页） */
    const onSearch = () => handleSearch(loadData);

    /** 重置筛选条件 */
    const onReset = () => handleReset(loadData);

    /** 导出数据转换 */
    const fetchExportData = async (): Promise<Record<string, unknown>[]> => { try { const query = selectedRowKeys.length > 0 ? { idIn: selectedRowKeys.map(String) } : buildQuery(true); const res = await getList(query); const list = dtoRows<DictRecord>(resData(res)); return list.map(r => ({ ...r, dicType: mapText(DIC_TYPE_MAP, r.dicType), ctime: formatDateTime(r.ctime) })); } catch (e) { failToast(e, '导出数据拉取失败'); return []; } };

    /** CRUD 三件套 */
    const { handleSubmit, handleDelete, handleBatchDelete } = useCrudActions(store, { add, edit, remove, batchRemove, reload: loadData, onSaved: onDictSaved });

    /** 审批开关落库后即时重载菜单，避免用户以为要重启 */
    function onDictSaved(r: DictRecord) { if (r.dickey !== 'approval_enabled') return; message.success('审批开关已即时生效，菜单已刷新'); reloadMenu?.(); }

    /** 表格列定义 */
    const columns: TableProps<DictRecord>['columns'] = [indexColumn(page, pageSize),
    { title: '字典键', dataIndex: 'dickey', align: 'center', ellipsis: true },
    { title: '字典值', dataIndex: 'dicVal', align: 'center', ellipsis: true },
    { title: '类型', width: 90, align: 'center', render: (_, r) => renderTag(DIC_TYPE_MAP, r.dicType) },
    { title: '排序', dataIndex: 'sortOrder', width: 60, align: 'center' },
    { title: '创建时间', width: 160, align: 'center', ellipsis: true, render: (_, r) => formatDateTime(r.ctime) },
    { title: '操作', width: 168, align: 'center', fixed: 'right', render: (_, r) => (<Space size={4}>{can(MENU_TAG.DICT, ACT_CODE.VIEW) && <Button type="link" size="small" onClick={() => openModal('detail', r)} style={ViewStyle.actionBtn}>查看</Button>}{can(MENU_TAG.DICT, ACT_CODE.EDIT) && <Button type="link" size="small" onClick={() => openModal('edit', r)} style={ViewStyle.actionBtn}>编辑</Button>}{can(MENU_TAG.DICT, ACT_CODE.DELETE) && <Button type="link" size="small" danger onClick={() => confirmDelete('确定删除该字典吗？', () => void handleDelete(r.id))} style={ViewStyle.actionBtn}>删除</Button>}</Space>) }
    ];

    return (<div style={ViewStyle.page}>
        {/** 查询工具栏 */}
        <Card variant="borderless" style={ViewStyle.toolbarCard}>
            <div style={ViewStyle.toolbar}>
                <Space wrap><Form form={searchForm} layout="inline" style={ViewStyle.searchFormRow}><Form.Item name="keyword" style={ViewStyle.formItemInline}><Input placeholder="搜索键/值" style={ViewStyle.searchInput} size="small" prefix={<SearchOutlined />} allowClear onPressEnter={onSearch} /></Form.Item><Form.Item name="dicType" style={ViewStyle.formItemInline}><Select placeholder="类型" style={ViewStyle.filterSelect} size="small" options={toOptions(DIC_TYPE_MAP)} allowClear onChange={onSearch} /></Form.Item></Form><Button icon={<SearchOutlined />} size="small" onClick={onSearch}>查询</Button><Button icon={<ReloadOutlined />} size="small" onClick={onReset}>重置</Button></Space>
                <Space>{can(MENU_TAG.DICT, ACT_CODE.ADD) && <Button type="primary" icon={<PlusOutlined />} size="small" onClick={() => openModal('add')}>新增字典</Button>}{selectedRowKeys.length > 0 && can(MENU_TAG.DICT, ACT_CODE.DELETE) && (<Button danger icon={<DeleteOutlined />} size="small" onClick={() => confirmDelete(`确定删除选中的 ${selectedRowKeys.length} 条？`, () => void handleBatchDelete())}>批量删除</Button>)}{can(MENU_TAG.DICT, ACT_CODE.DOWNLOAD) && <Button icon={<ExportOutlined />} size="small" onClick={() => setExportOpen(true)}>导出</Button>}</Space>
            </div>
        </Card>

        {/** 数据表格 */}
        <Card variant="borderless" style={ViewStyle.tableCard} title="字典管理"><Table<DictRecord> size="medium" rowKey="id" columns={columns} dataSource={data} loading={loading} rowSelection={{ selectedRowKeys, onChange: setSelectedRowKeys }} pagination={pagePagination(page, pageSize, total, handlePageChange)} /></Card>

        {/** 导出弹窗 */}
        <ExportPlugin open={exportOpen} onClose={() => setExportOpen(false)} title="字典数据" columns={exportColumns} fetchData={fetchExportData} exportFn={exportFn} saveFileBoxFn={saveFileBoxFn} exportAndSaveFn={exportAndSaveFn} />

        {/** 详情弹窗 */}
        <Modal title="字典详情" open={isDetail} onCancel={closeModal} footer={DetailFooter({ onClose: closeModal })} width={520}>{modalRecord && (<Descriptions column={2} bordered size="small" items={[{ key: 'dickey', label: '键', children: modalRecord.dickey }, { key: 'dicType', label: '类型', children: renderTag(DIC_TYPE_MAP, modalRecord.dicType) }, { key: 'dicVal', label: '值', span: 2, children: modalRecord.dicVal }, { key: 'sortOrder', label: '排序', children: modalRecord.sortOrder }, { key: 'ctime', label: '创建时间', children: formatDateTime(modalRecord.ctime) }, { key: 'remark', label: '备注', span: 2, children: modalRecord.remark || PLACEHOLDER.NONE }]} />)}</Modal>

        {/** 新增/编辑弹窗 */}
        <Modal forceRender title={isAdd ? '新增字典' : '编辑字典'} open={isAdd || isEdit} onCancel={closeModal} footer={EditFooter({ onCancel: closeModal, onSubmit: () => void handleSubmit?.(), loading: saving })} width={600} mask={{ closable: false }}>
            <Form form={editForm} layout="vertical"><Row gutter={16}><Col span={12}><Form.Item name="dickey" label="键" rules={[{ required: true, message: '请输入键', whitespace: true }]}><Input placeholder="如 SYS_STATUS" /></Form.Item></Col><Col span={12}><Form.Item name="dicVal" label="值" rules={[{ required: true, message: '请输入值', whitespace: true }]}><Input placeholder="如 正常/禁用" /></Form.Item></Col></Row><Row gutter={16}><Col span={12}><Form.Item name="dicType" label="类型" rules={[{ required: true }]}><Select<number> options={toOptions(DIC_TYPE_MAP)} /></Form.Item></Col><Col span={12}><Form.Item name="sortOrder" label="排序" tooltip="自动计算"><InputNumber min={0} style={ViewStyle.fullWidth} /></Form.Item></Col></Row><Form.Item name="remark" label="备注"><TextArea rows={2} placeholder="可选备注信息" /></Form.Item></Form>
        </Modal>
    </div>);
}