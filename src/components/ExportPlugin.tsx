/** ExportPlugin.tsx 通用导出弹窗 by:Leftyer dt:2024-08-06 */

import { useState, useEffect, useRef, type ReactNode } from 'react';
import { Modal, Radio, Space, message, Spin, Divider, Typography, Tag, Tooltip, Alert, Button } from 'antd';
import * as Icons from '@ant-design/icons';
import { exportUtility, EXPORT_FORMAT_OPTIONS, resolveIcon, type ExportColumn, type ExportRequest, type ExportFormat, type ExportRow, type ExportApiResult } from '../util.js';
import { failToast } from '../notify.js';
import { ViewStyle } from '../styles.js';

const { Text } = Typography;

/** 另存为对话框查询 */
export interface SaveFileBoxQuery { Message: string; FileName: string; Filter: Record<string, string>; }

/** 文案覆盖，Web 与桌面端措辞不同 */
export interface ExportTexts {
    /** 默认保存项标题 */
    downloadLabel?: string;
    /** 默认保存项说明前缀 */
    downloadHint?: string;
    /** 自定义保存项标题 */
    pickLabel?: string;
    /** 自定义保存项说明 */
    pickHint?: string;
}

/** 导出弹窗参数 */
interface ExportPluginProps {
    /** 弹窗是否可见 */
    open: boolean;
    /** 关闭弹窗回调 */
    onClose: () => void;
    /** 导出文件名 */
    title: string;
    /** 列定义 */
    columns: ExportColumn[];
    /** 拉取全量数据的异步函数 */
    fetchData: () => Promise<ExportRow[]>;
    /** 后端导出函数 */
    exportFn: (request: ExportRequest) => Promise<ExportApiResult>;
    /** 后端"另存为"对话框，缺省则隐藏自定义保存方式 */
    saveFileBoxFn?: (query: SaveFileBoxQuery) => Promise<string>;
    /** 导出到路径 */
    exportAndSaveFn?: (request: ExportRequest, destPath: string) => Promise<ExportApiResult>;
    /** 文案覆盖 */
    texts?: ExportTexts;
}

/** 主组件 */
export default function ExportPlugin({ open, onClose, title, columns, fetchData, exportFn, saveFileBoxFn, exportAndSaveFn, texts }: ExportPluginProps): ReactNode {
    /** 当前选中格式 */
    const [format, setFormat] = useState<ExportFormat>('excel');

    /** 导出进行中 */
    const [exporting, setExporting] = useState(false);

    /** 保存方式 */
    const [saveMode, setSaveMode] = useState<'download' | 'pick'>('download');

    /** 导出成功后文件完整路径 */
    const [exportedPath, setExportedPath] = useState<string | null>(null);

    /** 导出行快照 */
    const [rowsCache, setRowsCache] = useState<ExportRow[] | null>(null);

    /** 稳定引用 */
    const fetchRef = useRef(fetchData);

    /** 保持 fetchRef 最新 */
    useEffect(() => { fetchRef.current = fetchData; }, [fetchData]);

    /** 弹窗拉取 Promise */
    const fetchPromiseRef = useRef<Promise<ExportRow[]> | null>(null);

    /** 弹窗开合序号 */
    const openSeqRef = useRef(0);

    /** 导出执行在飞守卫 */
    const inFlightRef = useRef(false);

    /** 弹窗开合时预取导出行 */
    useEffect(() => { const seq = ++openSeqRef.current; if (!open) { fetchPromiseRef.current = null; setRowsCache(null); return; } setRowsCache(null); fetchPromiseRef.current = fetchRef.current(); void fetchPromiseRef.current.then(rows => { if (seq !== openSeqRef.current) return; setRowsCache(rows); }).catch(() => { if (seq !== openSeqRef.current) return; fetchPromiseRef.current = null; setRowsCache(null); }); }, [open]);

    /** 取导出行 */
    const takeRows = async (): Promise<ExportRow[]> => { if (rowsCache) return rowsCache; const pending = fetchPromiseRef.current ?? fetchRef.current(); const rows = await pending; setRowsCache(rows); return rows; };

    /** 当前格式元数据 */
    const currentMeta = EXPORT_FORMAT_OPTIONS.find(o => o.value === format) ?? EXPORT_FORMAT_OPTIONS[0];

    /** 默认文件名 */
    const fileName = `${title}.${currentMeta.ext}`;

    /** 是否支持自定义保存位置 */
    const canPick = !!saveFileBoxFn && !!exportAndSaveFn;

    /** 执行"直接下载" */
    const handleExportDownload = async () => { if (inFlightRef.current) return; inFlightRef.current = true; setExporting(true); setExportedPath(null); try { const rows = await takeRows(); if (!rows.length) { message.warning('当前没有可导出的数据'); return; } await exportUtility.exportToFile({ format, title, columns, rows, exportFn }); message.success({ content: `导出成功（${rows.length} 条）`, duration: 3 }); onClose(); } catch (error) { failToast(error, '导出失败'); } finally { inFlightRef.current = false; setExporting(false); } };

    /** 执行"选择保存位置" */
    const handleExportPickPath = async () => { if (inFlightRef.current) return; if (!saveFileBoxFn || !exportAndSaveFn) { message.warning('当前端不支持自定义保存位置'); return; } inFlightRef.current = true; setExporting(true); setExportedPath(null); try { const filter = { [`${currentMeta.ext.toUpperCase()} 文件`]: `*.${currentMeta.ext}` }; const destPath = await saveFileBoxFn({ Message: '选择保存位置', FileName: fileName, Filter: filter }); if (!destPath) { message.info('已取消保存'); return; } const rows = await takeRows(); if (!rows.length) { message.warning('当前没有可导出的数据'); return; } const response = await exportUtility.exportAndSave({ format, title, columns, rows, exportAndSaveFn, destPath }); if (response?.ok && response.path) { setExportedPath(response.path); message.success({ content: `已保存到：${response.path}`, duration: 5 }); } else if (response?.message) message.info(response.message); } catch (error) { failToast(error, '导出失败'); } finally { inFlightRef.current = false; setExporting(false); } };

    /** 选择路径模式是否生效 */
    const isPickMode = canPick && saveMode === 'pick';

    /** 主按钮动作 */
    const handleOk = isPickMode ? handleExportPickPath : handleExportDownload;

    return (<Modal title={<Space><Icons.ExportOutlined style={ViewStyle.exportIcon} /><span>导出 · {title}</span></Space>} open={open} onCancel={onClose} mask={{ closable: !exporting }} footer={[<Button key="cancel" onClick={onClose} disabled={exporting}>取消</Button>, <Button key="ok" type="primary" loading={exporting} onClick={handleOk}>{isPickMode ? '自定义文件名并导出' : '导出'}</Button>]} width={540} destroyOnHidden>
        <Spin spinning={exporting} description="正在生成文件，请稍候...">
            <Space orientation="vertical" size={0} style={ViewStyle.exportSpinSpace}>
                <div style={ViewStyle.exportStepTitle}><Text strong style={ViewStyle.exportStepTitleText}>① 选择导出格式</Text></div>
                <div style={ViewStyle.exportCardGrid}>{EXPORT_FORMAT_OPTIONS.map(opt => { const checked = format === opt.value; return (<Tooltip key={opt.value} title={opt.desc} placement="top"><div onClick={() => setFormat(opt.value)} style={ViewStyle.exportCard(opt.color, checked)}><div style={ViewStyle.formatIcon(opt.color)}>{resolveIcon(Icons, opt.iconName)}</div><div style={ViewStyle.formatLabel}>{opt.label}</div><div style={ViewStyle.formatExt}>.{opt.ext}</div></div></Tooltip>); })}</div>

                <Divider style={ViewStyle.dividerTop} />

                <div style={ViewStyle.exportStepTitle}><Text strong style={ViewStyle.exportStepTitleText}>② 保存方式</Text></div>
                <Radio.Group value={saveMode} onChange={e => setSaveMode(e.target.value)} style={ViewStyle.fullWidth}><Space orientation="vertical" size={8} style={ViewStyle.fullWidth}><Radio value="download"><Space><span>{texts?.downloadLabel ?? '直接下载'}</span><Tag color="blue" style={ViewStyle.tagMarginLeft}>默认</Tag></Space><div style={ViewStyle.exportDownloadDesc}>{texts?.downloadHint ?? '文件将下载到浏览器默认目录：'}<Text code style={ViewStyle.exportFileNameCode}>{fileName}</Text></div></Radio>{canPick && (<Radio value="pick"><Space><Icons.FolderOpenOutlined /><span>{texts?.pickLabel ?? '自定义文件名…'}</span><Tag color="green" style={ViewStyle.tagMarginLeft}>推荐</Tag></Space><div style={ViewStyle.exportDownloadDesc}>{texts?.pickHint ?? '先输入文件名，再由浏览器下载，可覆盖默认名称'}</div></Radio>)}</Space></Radio.Group>

                <Divider style={ViewStyle.dividerMid} />

                <Alert type="info" showIcon icon={<Icons.InfoCircleOutlined />} style={ViewStyle.exportInfoAlert} title={<Space size={6} wrap><Text>导出数据</Text><Tag color="blue">{rowsCache?.length ?? 0} 条</Tag><Tag>{columns.length} 列</Tag><Text type="secondary">格式：</Text><Tag color={currentMeta.color} style={ViewStyle.tagStrong}>{currentMeta.ext.toUpperCase()}</Tag></Space>} />

                {exportedPath && (<Alert type="success" showIcon icon={<Icons.CheckCircleFilled />} style={ViewStyle.exportSuccessAlert} title={<Text> 已保存： <Text code copyable>{exportedPath}</Text> </Text>} />)}
            </Space>
        </Spin>
    </Modal>);
}