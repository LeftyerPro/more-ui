/** UserInfoPlugin.tsx 个人信息弹框 by:Leftyer dt:2024-08-06 */

import { useState, type ReactNode } from 'react';
import { Avatar, Button, Modal, Space, Descriptions, Upload, Spin, message } from 'antd';
import { UserOutlined, CameraOutlined } from '@ant-design/icons';
import { formatDateTime, renderTag, getAvatar, readFileAsBase64, DOMAIN_ENUMS, PLACEHOLDER, avatarExt, validateAvatar, AVATAR_ACCEPT } from '../util';
import { failToast } from '../notify';
import { ViewStyle } from '../styles';
import { useAvatar } from '../store/globalState';
import { transport } from '../transport';

/** 个人信息用户契约 */
export interface UserInfoUser { id?: string; accountNo?: string; phone?: string; wkNo?: string; avatar?: string; accountType?: number; isActive?: number; ctime?: string; utime?: string; orgNames?: string[] | null; roleNames?: string[] | null; remark?: string | null; }

/** 个人信息弹窗参数 */
interface UserInfoPluginProps {
    /** 弹窗打开开关 */
    open: boolean;
    onClose: () => void;
    user: UserInfoUser;
    /** 头像变更后回调，由宿主写回登录缓存 */
    onAvatarChange?: (path: string) => void;
}

/** 主组件 */
export default function UserInfoPlugin({ open, onClose, user, onAvatarChange }: UserInfoPluginProps): ReactNode {
    /** 头像上传中 */
    const [uploading, setUploading] = useState(false);

    /** 头像悬停遮罩 */
    const [hover, setHover] = useState(false);

    /** 头像 base64 */
    const { avatarSrc, setAvatarSrc } = useAvatar(user.avatar, open);

    /** 上传前校验 */
    const beforeUpload = (file: File) => { const error = validateAvatar(file); if (error) { message.warning(error); return false; } return true; };

    /** 头像上传 */
    const handleUpload = async (file: File) => {
        if (!user.id) { message.error('用户信息缺失，无法上传头像'); return false; } setUploading(true); try {
            const upAvatar = transport().upAvatar;
            if (!upAvatar) throw new Error('当前端未接入头像上传');
            const res = await upAvatar(user.id, await readFileAsBase64(file), avatarExt(file));
            if (res?.code !== 1) { message.error(res?.message ?? '头像上传失败'); return; }
            /** 新头像文件名 */
            const nextAvatar = typeof res.data === 'string' ? res.data : undefined;
            if (nextAvatar) { setAvatarSrc(await getAvatar(nextAvatar) || undefined); onAvatarChange?.(nextAvatar); }
            message.success('头像修改成功');
        } catch (error) { failToast(error, '头像上传失败'); } finally { setUploading(false); }
    };

    return (<Modal open={open} centered onCancel={onClose} width={600} mask={{ closable: false }} title={<Space><Upload showUploadList={false} accept={AVATAR_ACCEPT} beforeUpload={beforeUpload} customRequest={o => { if (o.file instanceof File) void handleUpload(o.file); }}><div onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} style={ViewStyle.avatarUploadBox}><Spin spinning={uploading}><Avatar size={32} src={avatarSrc} icon={<UserOutlined />} style={ViewStyle.avatarBg(!!avatarSrc)} /></Spin>{hover && (<div style={ViewStyle.avatarHoverMask}><CameraOutlined style={ViewStyle.cameraIcon} /></div>)}</div></Upload><span>个人信息</span><span style={ViewStyle.userMeta}>工号：{user.wkNo || PLACEHOLDER.EMPTY}</span></Space>} footer={[<Button key="close" type="primary" onClick={onClose}>关闭</Button>]}>
        <Descriptions column={2} bordered size="small" styles={ViewStyle.descriptionStyles()} items={[{ key: 'accountNo', label: '账号', children: user.accountNo || PLACEHOLDER.EMPTY }, { key: 'phone', label: '手机号', children: user.phone || PLACEHOLDER.EMPTY }, { key: 'accountType', label: '角色', children: renderTag(DOMAIN_ENUMS.USER_ROLE_FULL, user.accountType, PLACEHOLDER.EMPTY) }, { key: 'isActive', label: '状态', children: renderTag(DOMAIN_ENUMS.USER_STATUS, user.isActive, PLACEHOLDER.EMPTY) }, { key: 'ctime', label: '创建时间', children: formatDateTime(user.ctime) }, { key: 'utime', label: '更新时间', children: formatDateTime(user.utime) }, { key: 'orgs', label: '所属组织', span: 2, children: user.orgNames?.length ? user.orgNames.join('，') : PLACEHOLDER.EMPTY }, { key: 'roles', label: '继承角色', span: 2, children: user.roleNames?.length ? user.roleNames.join('，') : PLACEHOLDER.EMPTY }, { key: 'remark', label: '备注', span: 2, children: user.remark || PLACEHOLDER.NONE }]} />
    </Modal>);
}