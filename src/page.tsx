/** page.tsx 分页列表与弹窗基座 by:Leftyer dt:2024-08-06 */

import { useCallback, useRef, useState, type Key } from 'react';
import { Button, Form } from 'antd';
import { failToast, isFormValidateError, toastCode } from './notify.js';

/** 弹窗类型 */
type ModalType = 'detail' | 'edit' | 'add' | null;

/** 分页列表 Hook */
export function usePage<T extends { id: string }>() {
    /** 列表数据 */
    const [data, setData] = useState<T[]>([]);

    /** 服务端返回的总条数 */
    const [total, setTotal] = useState(0);

    /** 当前页码，从 1 开始 */
    const [page, setPage] = useState(1);

    /** 每页条数 */
    const [pageSize, setPageSize] = useState(12);

    /** 列表加载中 */
    const [loading, setLoading] = useState(true);

    /** 当前选中行键值 */
    const [selectedRowKeys, setSelectedRowKeys] = useState<Key[]>([]);

    /** 当前弹窗类型 */
    const [modalType, setModalType] = useState<ModalType>(null);

    /** 当前弹窗关联记录 */
    const [modalRecord, setModalRecord] = useState<T | undefined>(undefined);

    /** 表单提交中 */
    const [saving, setSaving] = useState(false);

    /** 导出弹窗可见性 */
    const [exportOpen, setExportOpen] = useState(false);

    /** 搜索表单实例 */
    const [searchForm] = Form.useForm();

    /** 编辑表单实例 */
    const [editForm] = Form.useForm();

    /** 每页条数镜像 */
    const pageSizeRef = useRef(pageSize);

    /** 竞态守卫 */
    const requestIdRef = useRef(0);

    /** 分页切换 */
    const handlePageChange = useCallback((newPage: number, newPageSize: number) => { if (newPageSize !== pageSize) { pageSizeRef.current = newPageSize; setPageSize(newPageSize); setPage(1); } else setPage(newPage); }, [pageSize]);

    /** 搜索 */
    const handleSearch = useCallback((loadFn: () => void) => { if (page !== 1) setPage(1); else loadFn(); }, [page]);

    /** 重置搜索 */
    const handleReset = useCallback((loadFn: () => void) => { searchForm.resetFields(); setSelectedRowKeys([]); if (page !== 1) setPage(1); else loadFn(); }, [page, searchForm]);

    /** 打开弹窗 */
    const openModal = useCallback((type: Exclude<ModalType, null>, record?: T, initValues?: Record<string, unknown>) => { setModalType(type); setModalRecord(record); editForm.resetFields(); const values = { ...(type === 'edit' && record ? record : {}), ...initValues }; if (Object.keys(values).length > 0) editForm.setFieldsValue(values); }, [editForm]);

    /** 关闭弹窗 */
    const closeModal = useCallback(() => { setModalType(null); setModalRecord(undefined); editForm.resetFields(); }, [editForm]);

    /** 加载列表 */
    const loadPage = useCallback(async (loader: () => Promise<{ list?: T[]; total?: number } | undefined>) => { const requestId = ++requestIdRef.current; setLoading(true); try { const result = await loader(); if (requestId !== requestIdRef.current) return; const total = result?.total ?? 0; setData(result?.list ?? []); setTotal(total); setSelectedRowKeys([]); setPage(current => Math.min(current, Math.max(1, Math.ceil(total / pageSizeRef.current)))); } catch (error) { if (requestId !== requestIdRef.current) return; failToast(error, '加载列表失败'); setData([]); setTotal(0); setPage(1); } finally { if (requestId === requestIdRef.current) setLoading(false); } }, []);

    return { data, setData, total, page, pageSize, loading, selectedRowKeys, setSelectedRowKeys, modalType, modalRecord, saving, setSaving, exportOpen, setExportOpen, searchForm, editForm, handlePageChange, handleSearch, handleReset, openModal, closeModal, loadPage, isDetail: modalType === 'detail', isAdd: modalType === 'add', isEdit: modalType === 'edit' };
}

/** 详情弹窗底部按钮 */
export const DetailFooter = ({ onClose }: { onClose: () => void }) => [<Button key="close" type="primary" onClick={onClose}>关闭</Button>];

/** 编辑弹窗底部按钮 */
export const EditFooter = ({ onCancel, onSubmit, loading }: { onCancel: () => void; onSubmit: () => void; loading?: boolean }) => [<Button key="cancel" onClick={onCancel}>取消</Button>, <Button key="ok" type="primary" loading={loading} onClick={onSubmit}>保存</Button>];

/** 页面状态集合 */
type PageHandle<T extends { id: string }> = ReturnType<typeof usePage<T>>;

/** 服务端通用返回结构 */
type ApiRes = { code?: number; message?: string };

/** CRUD 接口集 */
interface CrudApi<T extends { id: string }> {
    remove: (id: string) => Promise<ApiRes>;
    batchRemove: (ids: string[]) => Promise<ApiRes>;
    reload: () => void;
    add?: (dto: T) => Promise<ApiRes>;
    edit?: (dto: T) => Promise<ApiRes>;
    failMsg?: (isAdd: boolean) => string;
    /** 保存成功后的回调，用于开关类字典即时同步菜单 */
    onSaved?: (dto: T) => void;
}

/** CRUD 三件套 */
export function useCrudActions<T extends { id: string }>(page: PageHandle<T>, api: CrudApi<T>) {
    const { add, edit } = api;
    /** 提交新增/编辑 */
    const handleSubmit = add && edit ? async () => { try { page.setSaving(true); const values = await page.editForm.validateFields(); const dto = { ...values, id: page.isAdd ? '' : (page.modalRecord?.id ?? '') } as T; const res = page.isAdd ? await add(dto) : await edit(dto); if (!toastCode(res, '保存成功', api.failMsg ? api.failMsg(page.isAdd) : '保存失败')) return; page.closeModal(); api.onSaved?.(dto); void api.reload(); } catch (e) { if (isFormValidateError(e)) return; failToast(e, '保存失败'); } finally { page.setSaving(false); } } : undefined;
    /** 单条删除 */
    const handleDelete = async (id: string) => { try { const res = await api.remove(id); if (toastCode(res, '删除成功', '删除失败')) void api.reload(); } catch (e) { failToast(e, '删除失败'); } };
    /** 批量删除 */
    const handleBatchDelete = async () => { const ids = page.selectedRowKeys.map(String); if (!ids.length) return; try { const res = await api.batchRemove(ids); if (!toastCode(res, '删除成功', '删除失败')) return; page.setSelectedRowKeys([]); void api.reload(); } catch (e) { failToast(e, '批量删除失败'); } };
    return { handleSubmit, handleDelete, handleBatchDelete };
}