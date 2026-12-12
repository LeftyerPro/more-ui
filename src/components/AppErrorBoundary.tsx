/** AppErrorBoundary.tsx 错误边界 by:Leftyer dt:2024-08-06 */

import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button, Result } from 'antd';
import { NO_DRAG_CLASS, fullScreenCenterStyle } from '../tokens.js';

/** 错误边界属性 */
type ErrorBoundaryProps = { children: ReactNode };

/** 错误边界状态 */
type ErrorBoundaryState = { error?: Error };

/** 应用错误边界 */
export default class AppErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
    /** 初始状态无错误 */
    state: ErrorBoundaryState = {};

    /** 渲染异常时记录错误 */
    static getDerivedStateFromError(error: Error): ErrorBoundaryState { return { error }; }

    /** 错误留痕 */
    componentDidCatch(error: Error, info: ErrorInfo): void { console.error('[app] 渲染异常', error, info.componentStack); }

    /** 无错原样返回子树 */
    render(): ReactNode { const { error } = this.state; if (!error) return this.props.children; return (<div className={NO_DRAG_CLASS} style={fullScreenCenterStyle}><Result status="500" title="应用遇到问题" subTitle={error.message || '应用发生异常，请重新加载'} extra={<Button type="primary" onClick={() => window.location.reload()}>重新加载</Button>} /></div>); }
}