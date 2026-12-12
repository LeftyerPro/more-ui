/** LogInfoView.tsx 日志管理页面 by:Leftyer dt:2024-08-06 */

import { useCallback, useEffect, type ReactNode } from 'react';
import { Card, Table, Button, Space, Modal, Descriptions, Input, Select, Form, DatePicker, type TableProps } from 'antd';
import { DeleteOutlined, SearchOutlined, ReloadOutlined, ExportOutlined } from '@ant-design/icons';
import { formatDateTime, type ExportColumn, confirmDelete, indexColumn, pagePagination, toOptions, renderTag, dtoRows, resData, mapText, LEVEL_MAP, TYPE_MAP, MENU_TAG, ACT_CODE } from '../../util.js';
import { failToast } from '../../notify.js';
import ExportPlugin from '../../components/ExportPlugin.js';
import { usePage, useCrudActions, DetailFooter } from '../../page.js';
import { ViewStyle } from '../../styles.js';
import type { LogInfoViewProps, LogQuery, LogRecord } from '../types.js';

/** 导出列定义 */
const exportColumns: ExportColumn[] = [{ key: 'logTitle', title: '标题', width: 24 }, { key: 'logDescription', title: '描述', width: 32 }, { key: 'operator', title: '操作人', width: 14 }, { key: 'logLevel', title: '级别', width: 10 }, { key: 'logType', title: '类型', width: 10 }, { key: 'ctime', title: '时间', width: 20 }, { key: 'remark', title: '备注', width: 100 }];

/** 主组件 */
export default function LogInfoView({ can, getPage, getList, remove, batchRemove, exportFn, exportAndSaveFn, saveFileBoxFn }: LogInfoViewProps): ReactNode {
    const store = usePage<LogRecord>();
    const { data, total, page, pageSize, loading, selectedRowKeys, setSelectedRowKeys, modalRecord, exportOpen, setExportOpen, searchForm, handlePageChange, handleSearch, handleReset, openModal, closeModal, isDetail, loadPage } = store;

    /** 构建查询条件 */
    const buildQuery = useCallback((isExport = false): LogQuery => { const values = searchForm.getFieldsValue(); const [start, end] = values.dateRange || []; const base = { ...(values.keyword && { keyword: values.keyword }), ...(values.logLevel && { logLevel: values.logLevel }), ...(values.logType && { logType: values.logType }), ...(start && { ctimeStart: start.format('YYYY-MM-DD HH:mm:ss') }), ...(end && { ctimeEnd: end.endOf('day').format('YYYY-MM-DD HH:mm:ss') }) }; return isExport ? base : { ...base, pageIndex: page, pageSize }; }, [page, pageSize, searchForm]);

    /** 加载分页列表 */
    const loadData = useCallback(() => loadPage(async () => resData<{ list?: LogRecord[]; total?: number }>(await getPage(buildQuery()))), [buildQuery, getPage, loadPage]);

    /** 分页变化时重新加载 */
    useEffect(() => void loadData(), [loadData]);

    /** 触发搜索（回到第一页） */
    const onSearch = () => handleSearch(loadData);

    /** 重置筛选条件 */
    const onReset = () => handleReset(loadData);

    /** 导出数据转换 */
    const fetchExportData = async (): Promise<Record<string, unknown>[]> => { try { const query = selectedRowKeys.length > 0 ? { idIn: selectedRowKeys.map(String) } : buildQuery(true); const res = await getList(query); const list = dtoRows<LogRecord>(resData(res)); return list.map(r => ({ logTitle: r.logTitle ?? '', logDescription: r.logDescription ?? '', operator: r.operatorInfo?.accountNo || '-', logLevel: mapText(LEVEL_MAP, r.logLevel), logType: mapText(TYPE_MAP, r.logType), ctime: formatDateTime(r.ctime), remark: r.remark ?? '' })); } catch (e) { failToast(e, '导出数据拉取失败'); return []; } };

    /** 单删/批删公共实现 */
    const { handleDelete, handleBatchDelete } = useCrudActions(store, { remove, batchRemove, reload: loadData });

    /** 表格列定义 */
    const columns: TableProps<LogRecord>['columns'] = [indexColumn(page, pageSize),
    { title: '标题', dataIndex: 'logTitle', align: 'center', width: 100, ellipsis: true },
    { title: '描述', dataIndex: 'logDescription', align: 'center', ellipsis: true },
    { title: '操作人', align: 'center', width: 100, ellipsis: true, render: (_, r) => r.operatorInfo?.accountNo || '-' },
    { title: '级别', width: 76, align: 'center', render: (_, r) => renderTag(LEVEL_MAP, r.logLevel) },
    { title: '类型', width: 80, align: 'center', render: (_, r) => renderTag(TYPE_MAP, r.logType) },
    { title: '时间', width: 155, align: 'center', ellipsis: true, render: (_, r) => formatDateTime(r.ctime) },
    { title: '操作', width: 110, align: 'center', fixed: 'right', render: (_, r) => (<Space size={4}>{can(MENU_TAG.LOG, ACT_CODE.VIEW) && <Button type="link" size="small" onClick={() => openModal('detail', r)} style={ViewStyle.actionBtn}>查看</Button>}{can(MENU_TAG.LOG, ACT_CODE.DELETE) && <Button type="link" size="small" danger onClick={() => confirmDelete('确定删除该日志吗？', () => void handleDelete(r.id))} style={ViewStyle.actionBtn}>删除</Button>}</Space>) }
    ];

    return (<div style={ViewStyle.page}>
        {/** 查询工具栏 */}
        <Card variant="borderless" style={ViewStyle.toolbarCard}>
            <div style={ViewStyle.toolbar}>
                <Form form={searchForm} layout="inline" style={ViewStyle.searchFormRow}><Form.Item name="keyword" style={ViewStyle.formItemInline}><Input placeholder="搜索标题/操作人" style={ViewStyle.searchInput} size="small" prefix={<SearchOutlined />} allowClear onPressEnter={onSearch} /></Form.Item><Form.Item name="logLevel" style={ViewStyle.formItemInline}><Select placeholder="日志级别" style={ViewStyle.filterSelect} size="small" options={toOptions(LEVEL_MAP)} allowClear onChange={onSearch} /></Form.Item><Form.Item name="logType" style={ViewStyle.formItemInline}><Select placeholder="日志类型" style={ViewStyle.filterSelect} size="small" options={toOptions(TYPE_MAP)} allowClear onChange={onSearch} /></Form.Item><Form.Item name="dateRange" style={ViewStyle.formItemInline}><DatePicker.RangePicker size="small" style={ViewStyle.dateRange} placeholder={['开始时间', '结束时间']} onChange={dates => { if (!dates) searchForm.setFieldsValue({ dateRange: null }); onSearch(); }} /></Form.Item></Form>
                <Space><Button icon={<SearchOutlined />} size="small" onClick={onSearch}>查询</Button><Button icon={<ReloadOutlined />} size="small" onClick={onReset}>重置</Button>{selectedRowKeys.length > 0 && can(MENU_TAG.LOG, ACT_CODE.DELETE) && (<Button danger icon={<DeleteOutlined />} size="small" onClick={() => confirmDelete(`确定删除选中的 ${selectedRowKeys.length} 条？`, () => void handleBatchDelete())}>批量删除</Button>)}{can(MENU_TAG.LOG, ACT_CODE.DOWNLOAD) && <Button icon={<ExportOutlined />} size="small" onClick={() => setExportOpen(true)}>导出</Button>}</Space>
            </div>
        </Card>

        {/** 数据表格 */}
        <Card variant="borderless" style={ViewStyle.tableCard} title="日志管理"><Table<LogRecord> size="medium" rowKey="id" columns={columns} dataSource={data} loading={loading} rowSelection={{ selectedRowKeys, onChange: setSelectedRowKeys }} pagination={pagePagination(page, pageSize, total, handlePageChange)} /></Card>

        {/** 导出弹窗 */}
        <ExportPlugin open={exportOpen} onClose={() => setExportOpen(false)} title="日志数据" columns={exportColumns} fetchData={fetchExportData} exportFn={exportFn} saveFileBoxFn={saveFileBoxFn} exportAndSaveFn={exportAndSaveFn} />

        {/** 详情弹窗 */}
        <Modal title="日志详情" open={isDetail} onCancel={closeModal} footer={DetailFooter({ onClose: closeModal })} width={600}>{modalRecord && (<Descriptions column={2} bordered size="small" items={[{ key: 'logTitle', label: '标题', span: 2, children: modalRecord.logTitle }, { key: 'operator', label: '操作人', children: modalRecord.operatorInfo?.accountNo || '-' }, { key: 'logLevel', label: '级别', children: renderTag(LEVEL_MAP, modalRecord.logLevel) }, { key: 'logType', label: '类型', children: renderTag(TYPE_MAP, modalRecord.logType) }, { key: 'ctime', label: '时间', span: 2, children: formatDateTime(modalRecord.ctime) }, { key: 'logDescription', label: '描述', span: 2, children: (<Input.TextArea value={modalRecord.logDescription || '-'} readOnly autoSize={{ minRows: 2, maxRows: 6 }} variant="borderless" style={ViewStyle.logDescArea} />) }]} />)}</Modal>
    </div>);
}