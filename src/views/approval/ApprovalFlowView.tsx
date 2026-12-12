/** ApprovalFlowView.tsx 审批链配置页面 by:Leftyer dt:2024-08-06 */

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Card, Table, Button, Space, Modal, Form, Input, Select, Row, Col, InputNumber, Divider, message, type TableProps } from 'antd';
import { PlusOutlined, SearchOutlined, ReloadOutlined, MinusCircleOutlined } from '@ant-design/icons';
import { formatDateTime, confirmDelete, indexColumn, pagePagination, toOptions, renderTag, dtoRows, resData, queryOf, PLACEHOLDER, MENU_TAG, ACT_CODE, APPROVER_TYPE_MAP, BIZ_TYPE_MAP } from '../../util.js';
import { failToast, isFormValidateError, toastCode } from '../../notify.js';
import { usePage, EditFooter } from '../../page.js';
import { ViewStyle } from '../../styles.js';
import type { ApprovalFlow, ApprovalFlowNode, ApprovalFlowQuery, ApprovalFlowViewProps, SelectOption } from '../types.js';

/** 节点草稿 */
interface NodeDraft { nodeName: string; approverType: number; orgIds: string[]; userIds: string[]; }

/** 新增节点的默认值 */
const emptyNode = (): NodeDraft => ({ nodeName: '', approverType: 1, orgIds: [], userIds: [] });

/** 主组件 */
export default function ApprovalFlowView({ can, getPage, getNodeList, save, remove, getOrgList, getUserList }: ApprovalFlowViewProps): ReactNode {
    const store = usePage<ApprovalFlow>();
    const { data, total, page, pageSize, loading, searchForm, editForm, handlePageChange, handleSearch, handleReset, loadPage, openModal: pageOpenModal, closeModal, isAdd, isEdit, saving, setSaving, modalRecord } = store;

    /** 节点草稿 */
    const [nodes, setNodes] = useState<NodeDraft[]>([]);

    /** 组织与人员下拉 */
    const [orgOptions, setOrgOptions] = useState<SelectOption[]>([]);
    const [userOptions, setUserOptions] = useState<SelectOption[]>([]);

    /** 下拉数据只拉一次 */
    useEffect(() => {
        let cancelled = false;
        void (async () => {
            try {
                const [orgRes, userRes] = await Promise.all([getOrgList(), getUserList()]);
                if (cancelled) return;
                setOrgOptions(dtoRows<{ id: string; orgName: string }>(resData(orgRes)).map(o => ({ value: o.id, label: o.orgName })));
                setUserOptions(dtoRows<{ id: string; accountNo: string }>(resData(userRes)).map(u => ({ value: u.id, label: u.accountNo })));
            } catch (e) { if (!cancelled) failToast(e, '加载组织与人员失败'); }
        })();
        return () => { cancelled = true; };
    }, [getOrgList, getUserList]);

    /** 构建查询条件 */
    const buildQuery = useCallback((): ApprovalFlowQuery => { const values = searchForm.getFieldsValue(); return queryOf<ApprovalFlowQuery>({ flowNameLike: values.keyword, bizType: values.bizType, pageIndex: page, pageSize }); }, [page, pageSize, searchForm]);

    /** 加载分页列表 */
    const loadData = useCallback(() => loadPage(async () => resData<{ list?: ApprovalFlow[]; total?: number }>(await getPage(buildQuery()))), [buildQuery, getPage, loadPage]);

    /** 分页变化时重新加载 */
    useEffect(() => void loadData(), [loadData]);

    /** 打开新增/编辑弹窗并载入节点 */
    const openEdit = async (record?: ApprovalFlow) => {
        pageOpenModal(record ? 'edit' : 'add', record, record ? undefined : { bizType: 1, flowType: 1 });
        if (!record) { setNodes([emptyNode()]); return; }
        try {
            const res = await getNodeList(record.id);
            const list = dtoRows<ApprovalFlowNode>(resData(res));
            setNodes(list.map(n => ({ nodeName: n.nodeName ?? '', approverType: n.approverType || 1, orgIds: n.orgIds ? n.orgIds.split(',') : [], userIds: n.userIds ? n.userIds.split(',') : [] })));
            if (list.length === 0) setNodes([emptyNode()]);
        } catch (e) { failToast(e, '加载审批节点失败'); setNodes([emptyNode()]); }
    };

    /** 修改节点某一字段 */
    const patchNode = (index: number, patch: Partial<NodeDraft>) => setNodes(prev => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));

    /** 保存审批链与全部节点 */
    const handleSave = async () => {
        try {
            setSaving(true);
            const values = await editForm.validateFields();
            if (nodes.length === 0) { message.warning('至少配置一个审批节点'); return; }
            if (nodes.some(n => !n.nodeName.trim())) { message.warning('节点名称不能为空'); return; }
            const dto = { ...values, id: isAdd ? '' : (modalRecord?.id ?? '') } as ApprovalFlow;
            const payload = nodes.map(n => queryOf<ApprovalFlowNode>({ nodeName: n.nodeName.trim(), nodeType: 2, approverType: n.approverType, orgIds: n.orgIds.join(','), userIds: n.userIds.join(',') }));
            const res = await save(dto, payload);
            if (!toastCode(res, '保存成功', '保存失败')) return;
            closeModal();
            void loadData();
        } catch (e) {
            if (isFormValidateError(e)) return;
            failToast(e, '保存失败');
        } finally { setSaving(false); }
    };

    /** 单条删除 */
    const handleDelete = async (id: string) => { try { const res = await remove(id); if (toastCode(res, '删除成功', '删除失败')) void loadData(); } catch (e) { failToast(e, '删除失败'); } };

    /** 组织名映射 */
    const orgName = (id?: string): string => orgOptions.find(o => o.value === id)?.label ?? PLACEHOLDER.EMPTY;

    /** 表格列定义 */
    const columns: TableProps<ApprovalFlow>['columns'] = [indexColumn(page, pageSize),
    { title: '审批链名称', dataIndex: 'flowName', align: 'center', ellipsis: true },
    { title: '业务类型', width: 130, align: 'center', render: (_, r) => renderTag(BIZ_TYPE_MAP, r.bizType) },
    { title: '所属组织', width: 160, align: 'center', ellipsis: true, render: (_, r) => orgName(r.orgId) },
    { title: '创建时间', width: 160, align: 'center', ellipsis: true, render: (_, r) => formatDateTime(r.ctime) },
    { title: '操作', width: 150, align: 'center', fixed: 'right', render: (_, r) => (<Space size={4}>{can(MENU_TAG.FLOW, ACT_CODE.EDIT) && <Button type="link" size="small" onClick={() => void openEdit(r)} style={ViewStyle.actionBtn}>编辑</Button>}{can(MENU_TAG.FLOW, ACT_CODE.DELETE) && <Button type="link" size="small" danger onClick={() => confirmDelete('确定删除该审批链吗？', () => void handleDelete(r.id))} style={ViewStyle.actionBtn}>删除</Button>}</Space>) }
    ];

    return (<div style={ViewStyle.page}>
        {/** 查询工具栏 */}
        <Card variant="borderless" style={ViewStyle.toolbarCard}>
            <div style={ViewStyle.toolbar}>
                <Space wrap><Form form={searchForm} layout="inline" style={ViewStyle.searchFormRow}><Form.Item name="keyword" style={ViewStyle.formItemInline}><Input placeholder="审批链名称" style={ViewStyle.searchInput} size="small" prefix={<SearchOutlined />} allowClear onPressEnter={() => handleSearch(loadData)} /></Form.Item><Form.Item name="bizType" style={ViewStyle.formItemInline}><Select placeholder="业务类型" style={ViewStyle.filterSelect} size="small" options={toOptions(BIZ_TYPE_MAP)} allowClear onChange={() => handleSearch(loadData)} /></Form.Item></Form><Button icon={<SearchOutlined />} size="small" onClick={() => handleSearch(loadData)}>查询</Button><Button icon={<ReloadOutlined />} size="small" onClick={() => handleReset(loadData)}>重置</Button></Space>
                <Space>{can(MENU_TAG.FLOW, ACT_CODE.ADD) && <Button type="primary" icon={<PlusOutlined />} size="small" onClick={() => void openEdit()}>新增审批链</Button>}</Space>
            </div>
        </Card>

        {/** 数据表格 */}
        <Card variant="borderless" style={ViewStyle.tableCard} title="审批链配置"><Table<ApprovalFlow> size="medium" rowKey="id" columns={columns} dataSource={data} loading={loading} pagination={pagePagination(page, pageSize, total, handlePageChange)} /></Card>

        {/** 新增/编辑弹窗 */}
        <Modal forceRender title={isAdd ? '新增审批链' : '编辑审批链'} open={isAdd || isEdit} onCancel={closeModal} footer={EditFooter({ onCancel: closeModal, onSubmit: () => void handleSave(), loading: saving })} width={820} mask={{ closable: false }}>
            <Form form={editForm} layout="vertical">
                <Row gutter={16}>
                    <Col span={12}><Form.Item name="flowName" label="审批链名称" rules={[{ required: true, message: '请输入审批链名称', whitespace: true }]}><Input placeholder="如 通用申请审批" /></Form.Item></Col>
                    <Col span={12}><Form.Item name="orgId" label="所属组织" rules={[{ required: true, message: '请选择组织' }]}><Select showSearch optionFilterProp="label" options={orgOptions} placeholder="选择组织" /></Form.Item></Col>
                </Row>
                <Row gutter={16}>
                    <Col span={12}><Form.Item name="bizType" label="业务类型" rules={[{ required: true, message: '请选择业务类型' }]}><Select<number> options={toOptions(BIZ_TYPE_MAP)} /></Form.Item></Col>
                    <Col span={12}><Form.Item name="flowType" label="审批链类型" tooltip="1 通用"><InputNumber min={1} style={ViewStyle.fullWidth} /></Form.Item></Col>
                </Row>
                <Divider style={ViewStyle.dividerCompact}>审批节点</Divider>
                {nodes.map((node, index) => (
                    <div key={index} style={ViewStyle.approvalNodeRow}>
                        <div style={ViewStyle.approvalNodeName}><Input style={ViewStyle.fullWidth} placeholder={`第 ${index + 1} 个节点名称`} value={node.nodeName} onChange={e => patchNode(index, { nodeName: e.target.value })} /></div>
                        <div style={ViewStyle.approvalNodeType}><Select<number> style={ViewStyle.fullWidth} value={node.approverType} options={toOptions(APPROVER_TYPE_MAP)} onChange={v => patchNode(index, { approverType: v })} /></div>
                        <div style={ViewStyle.approvalNodeApprover}><Select style={ViewStyle.fullWidth} mode="multiple" allowClear placeholder="组织" optionFilterProp="label" value={node.orgIds} options={orgOptions} onChange={v => patchNode(index, { orgIds: v })} disabled={node.approverType === 2} maxTagCount="responsive" /></div>
                        <div style={ViewStyle.approvalNodeApprover}><Select style={ViewStyle.fullWidth} mode="multiple" allowClear placeholder="人员" optionFilterProp="label" value={node.userIds} options={userOptions} onChange={v => patchNode(index, { userIds: v })} disabled={node.approverType === 1} maxTagCount="responsive" /></div>
                        <Button type="text" danger icon={<MinusCircleOutlined />} onClick={() => setNodes(prev => prev.filter((_, i) => i !== index))} />
                    </div>
                ))}
                <Button type="dashed" icon={<PlusOutlined />} onClick={() => setNodes(prev => [...prev, emptyNode()])} style={ViewStyle.fullWidth}>添加节点</Button>
            </Form>
        </Modal>
    </div>);
}