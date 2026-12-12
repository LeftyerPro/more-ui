/** UserInfoView.tsx 用户管理页面 by:Leftyer dt:2024-08-06 */

import { useState, useEffect, useCallback, useRef, type ReactNode } from 'react';
import { message, Card, Row, Col, Table, Tag, Select, Button, Space, Modal, Descriptions, Form, Input, Typography, Avatar, Alert, Spin, Tree, Checkbox, Upload, Tooltip, type TableProps } from 'antd';
import { UserOutlined, PlusOutlined, DeleteOutlined, SearchOutlined, ReloadOutlined, ExportOutlined, PlusSquareOutlined, MinusSquareOutlined, CameraOutlined } from '@ant-design/icons';
import { formatDateTime, type ExportColumn, confirmDelete, indexColumn, pagePagination, toOptions, getAvatar, readFileAsBase64, DOMAIN_ENUMS, PLACEHOLDER, renderTag, avatarExt, validateAvatar, AVATAR_ACCEPT, MAX_AVATAR_SIZE, buildTreeByParent, dtoRows, resData, MENU_TAG, ACT_CODE, type UserOrgRoleRecord, type UserFormValues, type UserRecord, type TreeOption } from '../../util.js';
import ExportPlugin from '../../components/ExportPlugin.js';
import { failToast, isFormValidateError, toastCode } from '../../notify.js';
import { usePage, useCrudActions, DetailFooter, EditFooter } from '../../page.js';
import { ViewStyle } from '../../styles.js';
import type { UserInfoViewProps } from '../types.js';

const { TextArea } = Input; const { Text } = Typography;

/** 导出列定义 */
const exportColumns: ExportColumn[] = [{ key: 'accountNo', title: '账号', width: 14 }, { key: 'wkNo', title: '工号', width: 12 }, { key: 'phone', title: '手机号', width: 14 }, { key: 'accountType', title: '类型', width: 12 }, { key: 'isActive', title: '状态', width: 8 }, { key: 'ctime', title: '创建时间', width: 24 }, { key: 'remark', title: '备注', width: 100 }];

/** 关联项去重 */
const distinctOf = (list: UserOrgRoleRecord[], key: 'orgId' | 'roleId' | 'orgName' | 'roleName'): string[] => [...new Set(list.map(item => item[key]).filter((value): value is string => typeof value === 'string' && value.length > 0))];

/** 导出拉取上限 */
const EXPORT_PAGE_SIZE = 100000;

/** 过滤组织树 */
const filterOrgTree = (nodes: TreeOption[], kw: string): TreeOption[] => nodes.reduce<TreeOption[]>((acc, node) => { const children = node.children ? filterOrgTree(node.children, kw) : []; if (node.title.toLowerCase().includes(kw.toLowerCase()) || children.length) { acc.push({ ...node, children: children.length ? children : undefined }); } return acc; }, []);

/** 主组件 */
export default function UserInfoView({ can, currentUserId, getPage, add, edit, remove, batchRemove, getOrgRole, getOrgList, getRoleList, bindOrgRoles, upAvatar, exportFn, exportAndSaveFn, saveFileBoxFn }: UserInfoViewProps): ReactNode {
    const store = usePage<UserRecord>();
    const { data, setData, total, page, pageSize, loading, selectedRowKeys, setSelectedRowKeys, exportOpen, setExportOpen, searchForm, editForm, handlePageChange, handleSearch, handleReset, openModal, closeModal, isDetail, isAdd, isEdit, modalRecord, setSaving, saving, loadPage } = store;

    /** 详情弹窗的组织名称列表 */
    const [detailOrgs, setDetailOrgs] = useState<string[]>([]);

    /** 详情弹窗的角色名称列表 */
    const [detailRoles, setDetailRoles] = useState<string[]>([]);

    /** 组织设置请求序号 */
    const orgSeqRef = useRef(0);

    /** 详情请求序号 */
    const detailSeqRef = useRef(0);

    /** 组织设置弹窗开关 */
    const [orgModalVisible, setOrgModalVisible] = useState(false);

    /** 组织设置弹窗当前用户 */
    const [orgModalUser, setOrgModalUser] = useState<UserRecord | null>(null);

    /** 组织设置弹窗加载中 */
    const [orgModalLoading, setOrgModalLoading] = useState(false);

    /** 已选组织 keys */
    const [targetOrgKeys, setTargetOrgKeys] = useState<string[]>([]);

    /** 组织搜索词 */
    const [orgSearchText, setOrgSearchText] = useState('');

    /** 组织树数据 */
    const [orgTreeData, setOrgTreeData] = useState<TreeOption[]>([]);

    /** 全部角色 */
    const [allRoles, setAllRoles] = useState<{ id: string; roleName?: string; roleCode?: string }[]>([]);

    /** 勾选角色 ids */
    const [selectedRoleIds, setSelectedRoleIds] = useState<string[]>([]);

    /** 头像编辑弹窗开关 */
    const [avatarModalVisible, setAvatarModalVisible] = useState(false);

    /** 头像编辑弹窗当前用户 */
    const [avatarUser, setAvatarUser] = useState<UserRecord | null>(null);

    /** 头像 base64 */
    const [avatarSrc, setAvatarSrc] = useState<string | undefined>(undefined);

    /** 头像上传中 */
    const [avatarUploading, setAvatarUploading] = useState(false);

    /** 头像悬停遮罩 */
    const [avatarHover, setAvatarHover] = useState(false);

    /** 用户头像原始路径 */
    const avatarPathsRef = useRef(new Map<string, string>());

    /** 头像缓存 */
    const avatarSrcCacheRef = useRef(new Map<string, string>());

    /** 读取头像 */
    const resolveAvatar = async (path?: string): Promise<string> => {
        if (!path) return '';
        const cached = avatarSrcCacheRef.current.get(path);
        if (cached !== undefined) return cached;
        const src = (await getAvatar(path)) || '';
        avatarSrcCacheRef.current.set(path, src);
        return src;
    };

    /** 头像上传 */
    const handleAvatarUpload = async (file: File) => {
        if (!avatarUser) return;
        setAvatarUploading(true);
        try {
            const ext = avatarExt(file);
            const base64 = await readFileAsBase64(file);
            const res = await upAvatar(avatarUser.id, base64, ext);
            if (res?.code === 1 && typeof res.data === 'string' && res.data) {
                const path = res.data;
                avatarPathsRef.current.set(avatarUser.id, path);
                const url = await getAvatar(path);
                avatarSrcCacheRef.current.set(path, url || '');
                setAvatarSrc(url || undefined);
                setData(prev => prev.map(u => (u.id === avatarUser.id ? { ...u, avatar: url || u.avatar } : u)));
                message.success('头像修改成功');
            } else message.error(res?.message ?? '头像上传失败');
        } catch (e) {
            failToast(e, '头像上传失败');
        } finally {
            setAvatarUploading(false);
        }
    };

    /** 构建查询条件 */
    const buildQuery = useCallback((isExport = false): Record<string, unknown> => {
        const values = searchForm.getFieldsValue();
        const keyword = (values.keyword || '').trim();
        const base = { ...(values.statusFilter !== undefined && { isActive: values.statusFilter }), ...(values.roleFilter !== undefined && { accountType: values.roleFilter }), ...(keyword && { accountLike: keyword, phoneLike: keyword, wkNoLike: keyword }) };
        return isExport ? base : { ...base, pageIndex: page, pageSize };
    }, [page, pageSize, searchForm]);

    /** 加载列表 */
    const loadData = useCallback(() => loadPage(async () => {
        const res = await getPage(buildQuery());
        if (res?.code !== 1 || !res.data) { message.error(res?.message || '加载用户列表失败'); return undefined; }
        const payload = res.data as { list?: unknown; total?: number };
        const list = dtoRows<UserRecord>(payload.list);
        avatarPathsRef.current = new Map(list.map(r => [r.id, r.avatar ?? '']));
        return { total: payload.total, list: await Promise.all(list.map(async r => ({ ...r, avatar: await resolveAvatar(r.avatar) }))) };
    }), [buildQuery, getPage, loadPage]);

    /** 分页变化时重新加载 */
    useEffect(() => void loadData(), [loadData]);

    /** 触发搜索（回到第一页） */
    const onSearch = () => handleSearch(loadData);

    /** 重置筛选条件 */
    const onReset = () => handleReset(loadData);

    /** 导出数据转换 */
    const fetchExportData = async (): Promise<Record<string, unknown>[]> => {
        try {
            const res = await getPage(selectedRowKeys.length > 0 ? { idIn: selectedRowKeys.map(String) } : { ...buildQuery(true), pageIndex: 1, pageSize: EXPORT_PAGE_SIZE });
            const payload = res?.code === 1 ? (res.data as { list?: unknown } | undefined) : undefined;
            const list = dtoRows<UserRecord>(payload?.list);
            return list.map(r => ({ accountNo: r.accountNo ?? '', wkNo: r.wkNo ?? '', phone: r.phone ?? '', accountType: DOMAIN_ENUMS.USER_ROLE_FULL[r.accountType ?? 0]?.text || PLACEHOLDER.EMPTY, isActive: DOMAIN_ENUMS.USER_STATUS[r.isActive ?? 0]?.text || PLACEHOLDER.EMPTY, ctime: formatDateTime(r.ctime), remark: r.remark ?? '' }));
        } catch (e) {
            failToast(e, '导出数据拉取失败');
            return [];
        }
    };

    /** 提交新增/编辑 */
    const handleSubmit = async () => {
        try {
            setSaving(true);
            const v: UserFormValues = await editForm.validateFields();
            const dto: UserRecord = { id: isAdd ? '' : (modalRecord?.id ?? ''), accountNo: v.accountNo, wkNo: v.wkNo ?? '', phone: v.phone, accountPwd: v.password || '', avatar: isAdd ? '' : (avatarPathsRef.current.get(modalRecord?.id ?? '') ?? ''), accountType: v.accountType, isActive: v.isActive, remark: v.remark ?? '', ctime: modalRecord?.ctime ?? '', utime: modalRecord?.utime ?? '', IgnoreRoot: false, protected: modalRecord?.protected ?? false, orgList: [] };
            const res = isAdd ? await add(dto) : await edit(dto);
            if (!toastCode(res, '保存成功', '保存失败')) return;
            closeModal();
            void loadData();
            if (isAdd) message.warning('账号已创建，请点【设组织】为其分配组织与角色，否则该账号无法登录');
        } catch (e) {
            if (isFormValidateError(e)) return;
            failToast(e, '保存失败');
        } finally {
            setSaving(false);
        }
    };

    /** 单删/批删公共实现 */
    const { handleDelete, handleBatchDelete } = useCrudActions(store, { remove, batchRemove, reload: loadData });

    /** 加载组织树 */
    const loadOrgTree = async () => {
        try {
            const res = await getOrgList(); const list = dtoRows<{ id: string; orgName?: string; orgCode?: string; sortOrder?: number }>(resData(res));
            const ordered = list.slice().sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
            setOrgTreeData(buildTreeByParent(ordered, item => ({ key: item.id, value: item.id, title: `${item.orgName} (${item.orgCode})` })));
        } catch (e) { failToast(e, '加载组织树失败'); setOrgTreeData([]); }
    };

    /** 加载全部角色 */
    const loadAllRoles = async () => { try { const res = await getRoleList(); setAllRoles(dtoRows<{ id: string; roleName?: string; roleCode?: string }>(resData(res))); } catch (e) { failToast(e, '加载角色失败'); setAllRoles([]); } };

    /** 打开组织设置弹窗 */
    const showOrgSetting = async (record: UserRecord) => {
        const seq = ++orgSeqRef.current;
        setOrgModalUser(record);
        setOrgModalVisible(true);
        setOrgModalLoading(true);
        setTargetOrgKeys([]);
        setSelectedRoleIds([]);
        setOrgSearchText('');
        try {
            const [res] = await Promise.all([getOrgRole(record.id), loadOrgTree(), loadAllRoles()]);
            if (seq !== orgSeqRef.current) return;
            const list = dtoRows<UserOrgRoleRecord>(resData(res));
            setTargetOrgKeys(distinctOf(list, 'orgId'));
            setSelectedRoleIds(distinctOf(list, 'roleId'));
        } catch (e) {
            if (seq !== orgSeqRef.current) return;
            failToast(e, '加载用户组织角色失败');
        } finally {
            if (seq === orgSeqRef.current) setOrgModalLoading(false);
        }
    };

    /** 保存组织角色绑定 */
    const handleOrgSave = async () => {
        if (!orgModalUser) return;
        if (!targetOrgKeys.length || !selectedRoleIds.length) { message.warning('请至少选择一个组织和一个角色'); return; }
        setOrgModalLoading(true);
        try {
            const res = await bindOrgRoles(orgModalUser.id, targetOrgKeys, selectedRoleIds);
            if (res?.code === 1) { message.success(res?.message || '保存成功'); setOrgModalVisible(false); void loadData(); }
            else message.error(res?.message || '保存失败');
        } catch (e) {
            failToast(e, '保存失败');
        } finally {
            setOrgModalLoading(false);
        }
    };

    /** 获取组织标题 */
    const getOrgTitle = (key: string): string => {
        const find = (nodes: TreeOption[]): string => {
            for (const n of nodes) {
                if (n.key === key) return n.title;
                const r = n.children ? find(n.children) : '';
                if (r) return r;
            }
            return '';
        };
        return find(orgTreeData);
    };

    /** 获取角色名称 */
    const getRoleName = (id: string): string => allRoles.find(r => r.id === id)?.roleName || id;

    /** 打开详情 */
    const showDetail = async (record: UserRecord) => {
        const seq = ++detailSeqRef.current;
        openModal('detail', record);
        setDetailOrgs([]);
        setDetailRoles([]);
        try {
            const [res, orgRes, roleRes] = await Promise.all([getOrgRole(record.id), getOrgList(), getRoleList()]);
            const list = dtoRows<UserOrgRoleRecord>(resData(res));
            if (seq !== detailSeqRef.current) return;
            const orgNames = new Map(dtoRows<{ id: string; orgName?: string }>(resData(orgRes)).map(o => [o.id, o.orgName]));
            const roleNames = new Map(dtoRows<{ id: string; roleName?: string }>(resData(roleRes)).map(r => [r.id, r.roleName]));
            setDetailOrgs(distinctOf(list, 'orgId').map(id => orgNames.get(id) || '').filter(Boolean));
            setDetailRoles(distinctOf(list, 'roleId').map(id => roleNames.get(id) || '').filter(Boolean));
        } catch (e) {
            if (seq !== detailSeqRef.current) return;
            failToast(e, '加载详情组织角色失败');
        }
    };

    /** 表格列定义 */
    const columns: TableProps<UserRecord>['columns'] = [indexColumn(page, pageSize),
    { title: '头像', width: 52, align: 'center', render: (_, r) => (<Tooltip title={currentUserId === r.id ? '点击修改头像' : '仅可修改自己的头像'}><div onClick={() => { if (currentUserId !== r.id) { message.warning('暂无权限修改'); return; } setAvatarUser(r); setAvatarSrc(r.avatar || undefined); setAvatarModalVisible(true); setAvatarHover(false); }} style={ViewStyle.userAvatarCell(currentUserId === r.id)}><Avatar size={32} src={r.avatar || undefined} icon={<UserOutlined />} style={ViewStyle.avatarBg(!!r.avatar)} /></div></Tooltip>) },
    { title: '账号', dataIndex: 'accountNo', align: 'center', ellipsis: true, render: t => <strong>{t}</strong> },
    { title: '工号', dataIndex: 'wkNo', width: 92, align: 'center', ellipsis: true },
    { title: '手机号', dataIndex: 'phone', width: 122, align: 'center', ellipsis: true },
    { title: '类型', dataIndex: 'accountType', align: 'center', ellipsis: true, render: (v: number) => renderTag(DOMAIN_ENUMS.USER_ROLE_FULL, v, PLACEHOLDER.EMPTY) },
    { title: '状态', dataIndex: 'isActive', width: 68, align: 'center', render: (v: number) => renderTag(DOMAIN_ENUMS.USER_STATUS, v, PLACEHOLDER.EMPTY) },
    { title: '创建时间', width: 158, align: 'center', ellipsis: true, render: (_, r) => formatDateTime(r.ctime) },
    { title: '操作', width: 200, fixed: 'right', align: 'center', render: (_, r) => (<Space size={4}>{can(MENU_TAG.USER, ACT_CODE.VIEW) && <Button type="link" size="small" onClick={() => void showDetail(r)} style={ViewStyle.actionBtn}>查看</Button>}{can(MENU_TAG.USER, ACT_CODE.EDIT) && <Button type="link" size="small" onClick={() => openModal('edit', r)} style={ViewStyle.actionBtn}>编辑</Button>}{!r.protected && can(MENU_TAG.USER, ACT_CODE.EDIT) && <Button type="link" size="small" onClick={() => void showOrgSetting(r)} style={ViewStyle.actionBtn}>设组织</Button>}{!r.protected && can(MENU_TAG.USER, ACT_CODE.DELETE) && <Button type="link" size="small" danger onClick={() => confirmDelete('确定删除该用户吗？', () => void handleDelete(r.id))} style={ViewStyle.actionBtn}>删除</Button>}</Space>) }
    ];

    return (<div style={ViewStyle.page}>
        {/** 查询工具栏 */}
        <Card variant="borderless" style={ViewStyle.toolbarCard}>
            <div style={ViewStyle.toolbar}>
                <Space wrap><Form form={searchForm} layout="inline" style={ViewStyle.searchFormRow}><Form.Item name="keyword" style={ViewStyle.formItemInline}><Input placeholder="搜索账号、工号或手机号" style={ViewStyle.searchInput} size="small" prefix={<SearchOutlined />} allowClear onPressEnter={onSearch} /></Form.Item><Form.Item name="roleFilter" style={ViewStyle.formItemInline}><Select placeholder="类型" style={ViewStyle.filterSelect} size="small" options={toOptions(DOMAIN_ENUMS.USER_ROLE_FULL)} allowClear onChange={onSearch} /></Form.Item><Form.Item name="statusFilter" style={ViewStyle.formItemInline}><Select placeholder="状态" style={ViewStyle.filterSelect} size="small" options={toOptions(DOMAIN_ENUMS.USER_STATUS)} allowClear onChange={onSearch} /></Form.Item></Form><Button icon={<SearchOutlined />} size="small" onClick={onSearch}>查询</Button><Button icon={<ReloadOutlined />} size="small" onClick={onReset}>重置</Button></Space>
                <Space>{can(MENU_TAG.USER, ACT_CODE.ADD) && <Button type="primary" icon={<PlusOutlined />} size="small" onClick={() => openModal('add', undefined, { accountType: 3, isActive: 1 })}>添加用户</Button>}{selectedRowKeys.length > 0 && can(MENU_TAG.USER, ACT_CODE.DELETE) && (<Button danger icon={<DeleteOutlined />} size="small" onClick={() => confirmDelete(`确定删除选中的 ${selectedRowKeys.length} 个用户吗？`, () => void handleBatchDelete())}>批量删除</Button>)}{can(MENU_TAG.USER, ACT_CODE.DOWNLOAD) && <Button icon={<ExportOutlined />} size="small" onClick={() => setExportOpen(true)}>导出</Button>}</Space>
            </div>
        </Card>

        {/** 数据表格 */}
        <Card variant="borderless" style={ViewStyle.tableCard} title="用户管理"><Table<UserRecord> size="medium" columns={columns} dataSource={data} loading={loading} rowKey="id" pagination={pagePagination(page, pageSize, total, handlePageChange)} rowSelection={{ selectedRowKeys, onChange: setSelectedRowKeys, getCheckboxProps: r => ({ disabled: !!r.protected }) }} /></Card>

        {/** 导出弹窗 */}
        <ExportPlugin open={exportOpen} onClose={() => setExportOpen(false)} title="用户数据" columns={exportColumns} fetchData={fetchExportData} exportFn={exportFn} saveFileBoxFn={saveFileBoxFn} exportAndSaveFn={exportAndSaveFn} />

        {/** 详情弹窗 */}
        <Modal title="用户详情" open={isDetail} onCancel={closeModal} footer={DetailFooter({ onClose: closeModal })} width={700} mask={{ closable: false }}>{modalRecord && (<Descriptions column={2} bordered size="small" items={[{ key: 'avatar', label: '头像', span: 2, children: (<Avatar size={48} src={modalRecord.avatar || undefined} icon={<UserOutlined />} />) }, { key: 'accountNo', label: '账号', children: modalRecord.accountNo }, { key: 'wkNo', label: '工号', children: modalRecord.wkNo || PLACEHOLDER.EMPTY }, { key: 'phone', label: '手机号', children: modalRecord.phone }, { key: 'accountType', label: '类型', children: renderTag(DOMAIN_ENUMS.USER_ROLE_FULL, modalRecord.accountType, PLACEHOLDER.EMPTY) }, { key: 'isActive', label: '状态', children: renderTag(DOMAIN_ENUMS.USER_STATUS, modalRecord.isActive, PLACEHOLDER.EMPTY) }, { key: 'ctime', label: '创建时间', children: formatDateTime(modalRecord.ctime) }, { key: 'utime', label: '更新时间', children: formatDateTime(modalRecord.utime) }, { key: 'remark', label: '备注', span: 2, children: modalRecord.remark || PLACEHOLDER.NONE }, { key: 'orgs', label: '所属组织', span: 2, children: detailOrgs.length ? detailOrgs.join('，') : PLACEHOLDER.EMPTY }, { key: 'roles', label: '继承角色', span: 2, children: detailRoles.length ? detailRoles.join('，') : PLACEHOLDER.EMPTY }]} />)}</Modal>

        {/** 新增/编辑弹窗 */}
        <Modal forceRender title={isAdd ? '新增用户' : '编辑用户'} open={isAdd || isEdit} onCancel={closeModal} footer={EditFooter({ onCancel: closeModal, onSubmit: () => void handleSubmit(), loading: saving })} width={600} mask={{ closable: false }}>
            <Form form={editForm} layout="vertical">
                <Row gutter={16}><Col span={12}><Form.Item name="accountNo" label="账号" rules={[{ required: true, message: '请输入账号', whitespace: true }, { pattern: /^[A-Za-z0-9_]{4,20}$/, message: '账号为 4-20 位字母、数字或下划线' }]}><Input /></Form.Item></Col><Col span={12}><Form.Item name="wkNo" label="工号" rules={[{ pattern: /^[A-Za-z0-9_-]{2,20}$/, message: '工号为 2-20 位字母、数字、下划线或短横线' }]}><Input /></Form.Item></Col></Row>
                <Row gutter={16}><Col span={12}><Form.Item name="phone" label="手机号" rules={[{ required: true, message: '请输入手机号', whitespace: true }, { pattern: /^1[3-9]\d{9}$/, message: '请输入 11 位有效手机号' }]}><Input maxLength={11} /></Form.Item></Col><Col span={12}><Form.Item name="password" label={isAdd ? '密码' : '密码(留空不修改)'} rules={isAdd ? [{ required: true, message: '请输入密码' }, { min: 6, max: 32, message: '密码为 6-32 位' }] : [{ min: 6, max: 32, message: '密码为 6-32 位' }]}><Input.Password /></Form.Item></Col></Row>
                <Row gutter={16}><Col span={12}><Form.Item name="accountType" label="用户类型" rules={[{ required: true }]}><Select<number> options={toOptions(DOMAIN_ENUMS.USER_ROLE_EDITABLE)} /></Form.Item></Col><Col span={12}><Form.Item name="isActive" label="状态" rules={[{ required: true }]}><Select<number> options={toOptions(DOMAIN_ENUMS.USER_STATUS)} /></Form.Item></Col></Row>
                <Form.Item name="remark" label="备注"><TextArea rows={3} placeholder="请输入备注信息..." /></Form.Item>
            </Form>
        </Modal>

        {/** 组织与角色绑定弹窗 */}
        <Modal title={`设置组织与角色 - ${orgModalUser?.accountNo || ''}`} open={orgModalVisible} onCancel={() => setOrgModalVisible(false)} onOk={() => void handleOrgSave()} confirmLoading={orgModalLoading} width={900} okText="保存" cancelText="取消" mask={{ closable: false }}>
            <Spin spinning={orgModalLoading}>
                <Row gutter={16}>
                    <Col span={15}><Card title={`选择组织 (${orgTreeData.length})`} size="small" styles={ViewStyle.bodyStyles(ViewStyle.cardBodyFlush)}><div style={ViewStyle.orgSearchBox}><Input.Search placeholder="搜索组织" allowClear value={orgSearchText} onChange={e => setOrgSearchText(e.target.value)} /></div>{!orgTreeData.length ? (<div style={ViewStyle.orgEmpty}>{orgModalLoading ? '加载中...' : '暂无组织数据，请先到「组织管理」添加组织'}</div>) : (<Tree key={`org-tree-${orgTreeData.length}`} checkable checkStrictly defaultExpandAll showLine checkedKeys={targetOrgKeys} onCheck={checked => { const keys = Array.isArray(checked) ? checked : checked.checked; setTargetOrgKeys(keys.filter((k): k is string => typeof k === 'string')); }} treeData={orgSearchText ? filterOrgTree(orgTreeData, orgSearchText) : orgTreeData} switcherIcon={({ expanded, isLeaf }) => isLeaf ? null : expanded ? <MinusSquareOutlined style={ViewStyle.treeIcon} /> : <PlusSquareOutlined style={ViewStyle.treeIcon} />} />)}</Card></Col>
                    <Col span={9}><Card title="分配角色" size="small" styles={ViewStyle.bodyStyles(ViewStyle.roleCardBody)}><div style={ViewStyle.orgSearchBox}><Checkbox checked={selectedRoleIds.length === allRoles.length && !!allRoles.length} indeterminate={!!selectedRoleIds.length && selectedRoleIds.length < allRoles.length} onChange={e => setSelectedRoleIds(e.target.checked ? allRoles.map(r => r.id) : [])}><strong>全选</strong></Checkbox></div><div style={ViewStyle.roleListBox}><Checkbox.Group value={selectedRoleIds} onChange={val => setSelectedRoleIds(val)} style={ViewStyle.fullWidth}><Space orientation="vertical" style={ViewStyle.fullWidth}>{allRoles.map(r => (<Checkbox key={r.id} value={r.id}><Tag color="blue">{r.roleName || r.id}</Tag><Text type="secondary" style={ViewStyle.roleCode}>{r.roleCode || ''}</Text></Checkbox>))}{!allRoles.length && <Text type="secondary">暂无角色数据</Text>}</Space></Checkbox.Group></div></Card></Col>
                </Row>
                <Alert type="info" style={ViewStyle.bindPreview} title="绑定预览" description={!targetOrgKeys.length ? ('请先在左侧选择组织') : (<div>{targetOrgKeys.map(k => (<div key={k} style={ViewStyle.bindRow}><Tag color="purple">{getOrgTitle(k) || k}</Tag><span style={ViewStyle.bindArrow}>→</span>{selectedRoleIds.length ? (selectedRoleIds.map(rid => (<Tag key={rid} color="green">{getRoleName(rid)}</Tag>))) : (<Text type="warning">（未选择角色）</Text>)}</div>))}</div>)} />
            </Spin>
        </Modal>

        {/** 头像上传弹窗 */}
        <Modal open={avatarModalVisible} onCancel={() => setAvatarModalVisible(false)} width={480} footer={[<Button key="close" type="primary" onClick={() => setAvatarModalVisible(false)}>关闭</Button>]} title="修改头像" mask={{ closable: false }}>
            <div style={ViewStyle.avatarModalBody}>
                <Row gutter={24} align="middle">
                    <Col span={10} style={ViewStyle.avatarPreviewCol}><div style={ViewStyle.avatarPreviewBox}><Avatar size={120} src={avatarSrc} icon={<UserOutlined />} style={ViewStyle.avatarBig(!!avatarSrc)} /></div>{avatarUser && (<div style={ViewStyle.avatarUserBox}><Text strong style={ViewStyle.avatarName}>{avatarUser.accountNo}</Text>{avatarUser.wkNo && (<div><Text type="secondary" style={ViewStyle.roleCode}>工号：{avatarUser.wkNo}</Text></div>)}</div>)}</Col>
                    <Col span={14}><Upload showUploadList={false} accept={AVATAR_ACCEPT} beforeUpload={f => {
                            const error = validateAvatar(f);
                            if (error) { message.warning(error); return false; }
                            void handleAvatarUpload(f);
                            return false;
                        }}><div onMouseEnter={() => setAvatarHover(true)} onMouseLeave={() => setAvatarHover(false)} style={ViewStyle.uploadZone(avatarHover)}><Spin spinning={avatarUploading}>{avatarUploading ? (<div><Text type="secondary">上传中...</Text></div>) : (<><CameraOutlined style={ViewStyle.uploadIcon} /><div><Text strong style={ViewStyle.uploadLink}>点击上传新头像</Text></div><div style={ViewStyle.uploadHint}><Text type="secondary" style={ViewStyle.roleCode}>支持 PNG / JPG / GIF / WebP<br />大小不超过 {MAX_AVATAR_SIZE / 1024 / 1024}MB</Text></div></>)}</Spin></div></Upload></Col>
                </Row>
            </div>
        </Modal>
    </div>);
}