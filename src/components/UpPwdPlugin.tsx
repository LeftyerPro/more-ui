/** UpPwdPlugin.tsx 修改密码弹框 by:Leftyer dt:2024-08-06 */

import { useState, type ReactNode } from 'react';
import { Avatar, Button, Modal, Space, Form, Input, message } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import { PLACEHOLDER } from '../util.js';
import { failToast, isFormValidateError } from '../notify.js';
import { ViewStyle } from '../styles.js';
import { useAvatar } from '../store/globalState.js';
import { transport } from '../transport.js';
import type { UserInfoUser } from './UserInfoPlugin.js';

/** 修改密码用户契约：复用个人信息契约 */
export type UpPwdUser = Pick<UserInfoUser, 'id' | 'accountNo' | 'wkNo' | 'avatar'>;

/** 修改密码弹窗参数 */
interface UpPwdPluginProps {
    /** 弹窗打开开关 */
    open: boolean;
    onClose: () => void;
    user: UpPwdUser;
    /** 改密成功后回调，由宿主退出登录并跳登录页 */
    onSuccess?: () => void | Promise<void>;
}

/** 主组件 */
export default function UpPwdPlugin({ open, onClose, user, onSuccess }: UpPwdPluginProps): ReactNode {
    /** 保存中 */
    const [loading, setLoading] = useState(false);

    /** 修改密码表单实例 */
    const [form] = Form.useForm();

    /** 头像 base64 */
    const { avatarSrc } = useAvatar(user.avatar, open);

    /** 关闭并重置表单 */
    const handleCancel = () => { form.resetFields(); onClose(); };

    /** 提交修改 */
    const handleOk = async () => {
        if (!user.id) { message.error('用户信息缺失，无法修改密码'); return; } setLoading(true); try {
            const values = await form.validateFields();
            const upPwd = transport().upPwd;
            if (!upPwd) throw new Error('当前端未接入修改密码');
            const result = await upPwd(user.id, values.oldPwd, values.newPwd);
            if (result?.code !== 1) { message.error(result?.message ?? '修改密码失败'); return; }
            handleCancel(); message.success('密码修改成功，请重新登录'); await onSuccess?.();
        } catch (error) { if (isFormValidateError(error)) return; failToast(error, '修改密码失败'); } finally { setLoading(false); }
    };

    return (<Modal open={open} centered onCancel={handleCancel} width={480} mask={{ closable: false }} title={<Space><Avatar size={32} src={avatarSrc} icon={<UserOutlined />} style={ViewStyle.avatarBg(!!avatarSrc)} /><span>修改密码</span><span style={ViewStyle.userMeta}>{user.accountNo || user.wkNo || PLACEHOLDER.EMPTY}</span></Space>} footer={[<Button key="cancel" onClick={handleCancel}>取消</Button>, <Button key="ok" type="primary" loading={loading} onClick={handleOk}>保存</Button>]}>
        <Form form={form} layout="vertical">
            <Form.Item name="oldPwd" label="原密码" rules={[{ required: true, message: '请输入原密码' }]}>
                <Input.Password prefix={<LockOutlined />} placeholder="请输入原密码" />
            </Form.Item>
            <Form.Item name="newPwd" label="新密码" rules={[{ required: true, message: '请输入新密码' }]}>
                <Input.Password prefix={<LockOutlined />} placeholder="请输入新密码" />
            </Form.Item>
            <Form.Item name="confirmPwd" label="确认新密码" rules={[{ required: true, message: '请确认新密码' }, ({ getFieldValue }) => ({ validator(_, value) { if (!value || getFieldValue('newPwd') === value) return Promise.resolve(); return Promise.reject(new Error('两次输入的密码不一致')); } })]}>
                <Input.Password prefix={<LockOutlined />} placeholder="请再次输入新密码" />
            </Form.Item>
        </Form>
    </Modal>);
}