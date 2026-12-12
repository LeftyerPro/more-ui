/** ApprovalTaskView.tsx 我的待办页面 by:Leftyer dt:2024-08-06 */

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Card, Table, Button, Space, Modal, Form, Input, Select, type TableProps } from 'antd';
import { PlusOutlined, SearchOutlined, ReloadOutlined } from '@ant-design/icons';
import { formatDateTime, indexColumn, pagePagination, toOptions, renderTag, resData, queryOf, PLACEHOLDER, MENU_TAG, ACT_CODE, TASK_STATUS_MAP, APPROVAL_STATUS_MAP, BIZ_TYPE_MAP } from '../../util.js';
import { failToast, isFormValidateError, toastCode } from '../../notify.js';
import { usePage, EditFooter } from '../../page.js';
import { ViewStyle } from '../../styles.js';
import type { ApprovalBiz, ApprovalBizQuery, ApprovalTask, ApprovalTaskQuery, ApprovalTaskViewProps } from '../types.js';

const { TextArea } = Input;

/** 弹窗动作 */
type HandleMode = 'agree' | 'reject' | 'withdraw';

/** 主组件 */
export default function ApprovalTaskView({ can, currentUserId, getTaskPage, getBizPage, submit, approve, withdraw }: ApprovalTaskViewProps): ReactNode {
    const store = usePage<ApprovalTask>();
    const { data, total, page, pageSize, loading, searchForm, editForm, handlePageChange, handleSearch, handleReset, loadPage, openModal, closeModal, isAdd, isEdit, saving, setSaving } = store;

    /** 列表视图 */
    const [view, setView] = useState(1);

    /** 弹窗动作与目标 */
    const [handleMode, setHandleMode] = useState<HandleMode>('agree');
    const [handleTaskId, setHandleTaskId] = useState('');
    const [handleBizId, setHandleBizId] = useState('');

    /** 处理弹窗表单 */
    const [handleForm] = Form.useForm<{ comment?: string }>();

    /** 我发起的：审批实例列表 */
    const [mineData, setMineData] = useState<ApprovalBiz[]>([]);
    const [mineTotal, setMineTotal] = useState(0);
    const [minePage, setMinePage] = useState(1);
    const [mineLoading, setMineLoading] = useState(false);

    /** 构建待办/已办查询条件 */
    const buildQuery = useCallback((): ApprovalTaskQuery => { const values = searchForm.getFieldsValue(); return queryOf<ApprovalTaskQuery>({ bizIdLike: values.keyword, taskStatus: view, pageIndex: page, pageSize }); }, [page, pageSize, searchForm, view]);

    /** 加载待办/已办分页 */
    const loadData = useCallback(() => loadPage(async () => resData<{ list?: ApprovalTask[]; total?: number }>(await getTaskPage(buildQuery()))), [buildQuery, getTaskPage, loadPage]);

    /** 加载我发起的审批实例 */
    const loadMine = useCallback(async () => {
        setMineLoading(true);
        try {
            const res = await getBizPage(queryOf<ApprovalBizQuery>({ operator: currentUserId, pageIndex: minePage, pageSize }));
            const result = resData<{ list?: ApprovalBiz[]; total?: number }>(res) ?? {};
            setMineData(result.list ?? []);
            setMineTotal(result.total ?? 0);
        } catch (e) { failToast(e, '加载我发起的审批失败'); } finally { setMineLoading(false); }
    }, [currentUserId, minePage, pageSize, getBizPage]);

    /** 视图或分页变化重载 */
    useEffect(() => {
        if (view === 3) void loadMine();
        else void loadData();
    }, [view, loadData, loadMine]);

    /** 打开处理弹窗 */
    const openHandle = (mode: HandleMode, taskId: string, bizId: string) => {
        setHandleMode(mode);
        setHandleTaskId(taskId);
        setHandleBizId(bizId);
        handleForm.setFieldsValue({ comment: mode === 'agree' ? '同意' : mode === 'reject' ? '驳回' : '撤回' });
        openModal('edit');
    };

    /** 提交处理结果 */
    const handleApprove = async () => {
        if (!handleTaskId && !handleBizId) return;
        try {
            setSaving(true);
            const values = await handleForm.validateFields();
            const comment = values.comment ?? '';
            if (handleMode === 'withdraw') {
                const res = await withdraw(handleBizId, comment);
                if (!toastCode(res, '已撤回', '撤回失败')) return;
            } else {
                const res = await approve(handleTaskId, handleMode === 'agree', comment);
                if (!toastCode(res, handleMode === 'agree' ? '处理成功' : '已驳回', '处理失败')) return;
            }
            closeModal();
            if (view === 3) void loadMine(); else void loadData();
        } catch (e) {
            if (isFormValidateError(e)) return;
            failToast(e, '处理失败');
        } finally { setSaving(false); }
    };

    /** 提交一条业务审批 */
    const handleSubmit = async () => {
        try {
            setSaving(true);
            const values = await editForm.validateFields();
            const res = await submit(String(values.bizId).trim(), values.bizType);
            if (!toastCode(res, '提交成功', '提交失败')) return;
            closeModal();
            if (view === 3) void loadMine(); else void loadData();
        } catch (e) {
            if (isFormValidateError(e)) return;
            failToast(e, '提交失败');
        } finally { setSaving(false); }
    };

    /** 切换视图 */
    const changeView = (value: number) => { setView(value); setMinePage(1); };

    /** 待办/已办列定义 */
    const columns: TableProps<ApprovalTask>['columns'] = [indexColumn(page, pageSize),
    { title: '业务号', dataIndex: 'bizId', align: 'center', ellipsis: true },
    { title: '审批状态', width: 110, align: 'center', render: (_, r) => renderTag(APPROVAL_STATUS_MAP, r.approvalStatus) },
    { title: '任务状态', width: 100, align: 'center', render: (_, r) => renderTag(TASK_STATUS_MAP, r.taskStatus) },
    { title: '到达时间', width: 160, align: 'center', ellipsis: true, render: (_, r) => formatDateTime(r.ctime) },
    { title: '办结时间', width: 160, align: 'center', ellipsis: true, render: (_, r) => (r.taskDoneTime ? formatDateTime(r.taskDoneTime) : PLACEHOLDER.EMPTY) },
    { title: '操作', width: 150, align: 'center', fixed: 'right', render: (_, r) => (<Space size={4}>{r.taskStatus === 1 && can(MENU_TAG.TASK, ACT_CODE.EDIT) ? (<><Button type="link" size="small" onClick={() => openHandle('agree', r.id, r.bizId ?? '')} style={ViewStyle.actionBtn}>同意</Button><Button type="link" size="small" danger onClick={() => openHandle('reject', r.id, r.bizId ?? '')} style={ViewStyle.actionBtn}>驳回</Button></>) : (<Button type="link" size="small" onClick={() => openHandle('agree', r.id, r.bizId ?? '')} disabled style={ViewStyle.actionBtn}>已处理</Button>)}</Space>) }
    ];

    /** 我发起的列定义 */
    const mineColumns: TableProps<ApprovalBiz>['columns'] = [indexColumn(minePage, pageSize),
    { title: '业务号', dataIndex: 'bizId', align: 'center', ellipsis: true },
    { title: '业务类型', width: 120, align: 'center', render: (_, r) => renderTag(BIZ_TYPE_MAP, r.approvalType) },
    { title: '审批状态', width: 110, align: 'center', render: (_, r) => renderTag(APPROVAL_STATUS_MAP, r.approvalStatus) },
    { title: '提交时间', width: 160, align: 'center', ellipsis: true, render: (_, r) => formatDateTime(r.ctime) },
    { title: '操作', width: 120, align: 'center', fixed: 'right', render: (_, r) => (r.approvalStatus === 1 && can(MENU_TAG.TASK, ACT_CODE.EDIT) ? <Button type="link" size="small" danger onClick={() => openHandle('withdraw', '', r.bizId ?? '')} style={ViewStyle.actionBtn}>撤回</Button> : <span style={ViewStyle.actionBtn}>{PLACEHOLDER.NONE}</span>) }
    ];

    /** 弹窗标题 */
    const handleTitle = handleMode === 'agree' ? '同意审批' : handleMode === 'reject' ? '驳回审批' : '撤回审批';

    return (<div style={ViewStyle.page}>
        {/** 查询工具栏 */}
        <Card variant="borderless" style={ViewStyle.toolbarCard}>
            <div style={ViewStyle.toolbar}>
                <Space wrap><Form form={searchForm} layout="inline" style={ViewStyle.searchFormRow}><Form.Item name="keyword" style={ViewStyle.formItemInline}><Input placeholder="业务号" style={ViewStyle.searchInput} size="small" prefix={<SearchOutlined />} allowClear onPressEnter={() => { if (view !== 3) handleSearch(loadData); }} /></Form.Item><Form.Item style={ViewStyle.formItemInline}><Select<number> value={view} style={ViewStyle.filterSelect} size="small" options={[{ value: 1, label: '待办' }, { value: 2, label: '已办' }, { value: 3, label: '我发起的' }]} onChange={changeView} /></Form.Item></Form><Button icon={<SearchOutlined />} size="small" disabled={view === 3} onClick={() => handleSearch(loadData)}>查询</Button><Button icon={<ReloadOutlined />} size="small" onClick={() => { handleReset(loadData); void loadMine(); }}>重置</Button></Space>
                <Space>{can(MENU_TAG.TASK, ACT_CODE.ADD) && <Button type="primary" icon={<PlusOutlined />} size="small" onClick={() => openModal('add', undefined, { bizType: 1 })}>提交申请</Button>}</Space>
            </div>
        </Card>

        {/** 数据表格 */}
        <Card variant="borderless" style={ViewStyle.tableCard} title={view === 1 ? '我的待办' : view === 2 ? '我的已办' : '我发起的审批'}>
            {view === 3
                ? <Table<ApprovalBiz> size="middle" rowKey="id" columns={mineColumns} dataSource={mineData} loading={mineLoading} pagination={pagePagination(minePage, pageSize, mineTotal, p => setMinePage(p))} />
                : <Table<ApprovalTask> size="middle" rowKey="id" columns={columns} dataSource={data} loading={loading} pagination={pagePagination(page, pageSize, total, handlePageChange)} />}
        </Card>

        {/** 提交申请弹窗 */}
        <Modal forceRender title="提交审批申请" open={isAdd} onCancel={closeModal} footer={EditFooter({ onCancel: closeModal, onSubmit: () => void handleSubmit(), loading: saving })} width={560} mask={{ closable: false }}>
            <Form form={editForm} layout="vertical">
                <Form.Item name="bizId" label="业务号" rules={[{ required: true, message: '请输入业务号', whitespace: true }]}><Input maxLength={64} placeholder="如 BX-20261206-001" /></Form.Item>
                <Form.Item name="bizType" label="业务类型" rules={[{ required: true, message: '请选择业务类型' }]}><Select<number> options={toOptions(BIZ_TYPE_MAP)} /></Form.Item>
            </Form>
        </Modal>

        {/** 处理弹窗 */}
        <Modal forceRender title={handleTitle} open={isEdit} onCancel={closeModal} footer={EditFooter({ onCancel: closeModal, onSubmit: () => void handleApprove(), loading: saving })} width={560} mask={{ closable: false }}>
            <Form form={handleForm} layout="vertical">
                <Form.Item label="业务号">{handleBizId}</Form.Item>
                <Form.Item name="comment" label="审批意见"><TextArea rows={3} placeholder="请输入审批意见" /></Form.Item>
            </Form>
        </Modal>
    </div>);
}