/** ApprovalRecordView.tsx 审批记录页面 by:Leftyer dt:2024-08-06 */

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Card, Table, Button, Space, Form, Input, type TableProps } from 'antd';
import { SearchOutlined, ReloadOutlined } from '@ant-design/icons';
import { formatDateTime, indexColumn, pagePagination, renderTag, dtoRows, resData, queryOf, PLACEHOLDER, APPROVAL_ACTION_MAP, APPROVAL_STATUS_MAP } from '../../util.js';
import { failToast } from '../../notify.js';
import { usePage } from '../../page.js';
import { ViewStyle } from '../../styles.js';
import type { ApprovalRecord, ApprovalRecordQuery, ApprovalRecordViewProps } from '../types.js';

/** 主组件 */
export default function ApprovalRecordView({ getPage, getUserList }: ApprovalRecordViewProps): ReactNode {
    const store = usePage<ApprovalRecord>();
    const { data, total, page, pageSize, loading, searchForm, handlePageChange, handleSearch, handleReset, loadPage } = store;

    /** 用户 id 到账号的映射 */
    const [userNames, setUserNames] = useState<Record<string, string>>({});

    /** 一次性拉取用户，用于显示审批人 */
    useEffect(() => {
        let cancelled = false;
        void (async () => {
            try {
                const res = await getUserList();
                if (cancelled) return;
                const map: Record<string, string> = {};
                dtoRows<{ id: string; accountNo: string }>(resData(res)).forEach(u => { map[u.id] = u.accountNo; });
                setUserNames(map);
            } catch (e) { if (!cancelled) failToast(e, '加载用户失败'); }
        })();
        return () => { cancelled = true; };
    }, [getUserList]);

    /** 构建查询条件 */
    const buildQuery = useCallback((): ApprovalRecordQuery => { const values = searchForm.getFieldsValue(); return queryOf<ApprovalRecordQuery>({ bizIdLike: values.keyword, approvalAction: values.approvalAction, pageIndex: page, pageSize }); }, [page, pageSize, searchForm]);

    /** 加载分页列表 */
    const loadData = useCallback(() => loadPage(async () => resData<{ list?: ApprovalRecord[]; total?: number }>(await getPage(buildQuery()))), [buildQuery, getPage, loadPage]);

    /** 分页变化时重新加载 */
    useEffect(() => void loadData(), [loadData]);

    /** 审批人显示名 */
    const userName = (id?: string): string => (id ? userNames[id] ?? id.slice(0, 8) : PLACEHOLDER.UNKNOWN_USER);

    /** 表格列定义 */
    const columns: TableProps<ApprovalRecord>['columns'] = [indexColumn(page, pageSize),
    { title: '业务号', dataIndex: 'bizId', align: 'center', ellipsis: true },
    { title: '审批人', width: 130, align: 'center', ellipsis: true, render: (_, r) => userName(r.approver) },
    { title: '动作', width: 90, align: 'center', render: (_, r) => renderTag(APPROVAL_ACTION_MAP, r.approvalAction) },
    { title: '结果', width: 100, align: 'center', render: (_, r) => renderTag(APPROVAL_STATUS_MAP, r.approvalStatus) },
    { title: '审批意见', dataIndex: 'approvalComment', align: 'center', ellipsis: true, render: value => value || PLACEHOLDER.NONE },
    { title: '处理时间', width: 160, align: 'center', ellipsis: true, render: (_, r) => formatDateTime(r.ctime) }
    ];

    return (<div style={ViewStyle.page}>
        {/** 查询工具栏 */}
        <Card variant="borderless" style={ViewStyle.toolbarCard}>
            <div style={ViewStyle.toolbar}>
                <Space wrap><Form form={searchForm} layout="inline" style={ViewStyle.searchFormRow}><Form.Item name="keyword" style={ViewStyle.formItemInline}><Input placeholder="业务号" style={ViewStyle.searchInput} size="small" prefix={<SearchOutlined />} allowClear onPressEnter={() => handleSearch(loadData)} /></Form.Item></Form><Button icon={<SearchOutlined />} size="small" onClick={() => handleSearch(loadData)}>查询</Button><Button icon={<ReloadOutlined />} size="small" onClick={() => handleReset(loadData)}>重置</Button></Space>
            </div>
        </Card>

        {/** 数据表格 */}
        <Card variant="borderless" style={ViewStyle.tableCard} title="审批记录"><Table<ApprovalRecord> size="medium" rowKey="id" columns={columns} dataSource={data} loading={loading} pagination={pagePagination(page, pageSize, total, handlePageChange)} /></Card>
    </div>);
}