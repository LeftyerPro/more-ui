/** UpgradeVersionPlugin.tsx 检查更新弹框 by:Leftyer dt:2024-08-06 */

import { useState, useEffect, type ReactNode } from 'react';
import { Modal, Spin, Button, message } from 'antd';
import { CloudDownloadOutlined, CheckCircleFilled, CloseCircleFilled } from '@ant-design/icons';
import { errMsg } from '../notify.js';
import { ViewStyle } from '../styles.js';
import { transport } from '../transport.js';

/** 检查更新弹窗参数 */
interface UpgradeVersionPluginProps {
    /** 弹窗打开开关 */
    open: boolean;
    onClose: () => void;
    currentVersion: string;
}

/** 主组件 */
export default function UpgradeVersionPlugin({ open, onClose, currentVersion }: UpgradeVersionPluginProps): ReactNode {
    /** 检查中 */
    const [checking, setChecking] = useState(false);

    /** 是否有新版本 */
    const [hasUpdate, setHasUpdate] = useState(false);

    /** 最新版本号 */
    const [latestVersion, setLatestVersion] = useState('');

    /** 展示的当前版本 */
    const [displayVersion, setDisplayVersion] = useState(currentVersion);

    /** 检查是否失败 */
    const [failed, setFailed] = useState(false);

    /** 失败原因 */
    const [failReason, setFailReason] = useState('');

    /** 重试计数 */
    const [retrySeq, setRetrySeq] = useState(0);

    /** 弹窗打开时检查更新 */
    useEffect(() => {
        if (!open) return;
        let cancelled = false;
        setChecking(true); setHasUpdate(false); setLatestVersion(''); setDisplayVersion(currentVersion); setFailed(false); setFailReason('');
        void (async () => {
            try {
                const check = transport().checkLatestVersion;
                if (!check) throw new Error('当前端未接入版本检查');
                const res = await check();
                if (cancelled) return;
                if (res?.code === 1 && res.data) {
                    setHasUpdate(res.data.hasUpdate ?? false); setLatestVersion(res.data.latestVersion ?? '');
                    if (res.data.currentVersion) setDisplayVersion(res.data.currentVersion);
                } else { setFailed(true); setFailReason(res?.message || '未知错误'); message.error(res?.message || '检查更新失败'); }
            } catch (e) {
                if (cancelled) return;
                setFailed(true); setFailReason(errMsg(e)); message.error(`检查更新异常：${errMsg(e)}`);
            } finally { if (!cancelled) setChecking(false); }
        })();
        return () => { cancelled = true; };
    }, [open, currentVersion, retrySeq]);

    /** 检查中 */
    const checkingView = (<div style={ViewStyle.upgradeCheckingBox}><Spin size="large" /><p style={ViewStyle.upgradeCheckingText}>正在检查新版本...</p></div>);

    /** 检查失败 */
    const failView = (<div style={ViewStyle.upgradeResultBox}><div style={ViewStyle.upgradeFailIcon}><CloseCircleFilled /></div><div style={ViewStyle.upgradeFailText}>检查更新失败</div><div style={ViewStyle.upgradeFailReason}>{failReason}</div><div style={ViewStyle.upgradeBtnRow}><Button onClick={onClose} style={ViewStyle.upgradeCloseBtn}>关闭</Button><Button type="primary" onClick={() => setRetrySeq(n => n + 1)} style={ViewStyle.upgradeCloseBtn}>重试</Button></div></div>);

    /** 检查完成视图 */
    const resultView = (<div style={ViewStyle.upgradeResultBox}><div style={ViewStyle.upgradeIcon(hasUpdate)}>{hasUpdate ? <CloudDownloadOutlined /> : <CheckCircleFilled />}</div><div style={ViewStyle.upgradeStatusText(hasUpdate)}>{hasUpdate ? '发现新版本可用' : '当前已是最新版本'}</div><div style={ViewStyle.upgradeVersionRow}><div style={ViewStyle.upgradeVersionCard}><div style={ViewStyle.upgradeVersionLabel}>当前版本</div><div style={ViewStyle.upgradeVersionValue}>{displayVersion}</div></div><span style={ViewStyle.upgradeArrow}>→</span><div style={ViewStyle.upgradeVersionCard}><div style={ViewStyle.upgradeVersionLabel}>最新版本</div><div style={ViewStyle.upgradeVersionValueColor(hasUpdate)}>{latestVersion || displayVersion}</div></div></div>{hasUpdate && <p style={ViewStyle.upgradeHint}>建议尽快更新以获得最佳体验</p>}<div style={ViewStyle.upgradeBtnRow}><Button type="primary" onClick={onClose} style={ViewStyle.upgradeCloseBtn}>知道了</Button></div></div>);

    return (<Modal open={open} centered onCancel={onClose} footer={null} width={400} styles={ViewStyle.bodyStyles(ViewStyle.upgradeModalBody)} mask={{ closable: false }}>{checking ? checkingView : failed ? failView : resultView}</Modal>);
}