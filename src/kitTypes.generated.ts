/** kitTypes.generated.ts 由 Wails 绑定自动转写，禁止手改；重新生成见 more-empty\tools\gen-kit-types.ps1 by:Leftyer dt:2024-08-06 */

/**
 * * BizApprovalDto 查询模型：附加查询条件与关联补齐载荷 by:Leftyer dt:2024-08-06
 */
export interface BizApprovalDto {
    "id": string;
    "pageIndex"?: number;
    "pageSize"?: number;
    "ctime": string;
    "utime": string;
    "remark": string;
    "idIn"?: string[];
    "beginCTime"?: string;
    "endCTime"?: string;
    "sortField"?: string;
    "sortType"?: string;
    "bizId": string;
    "orgId": string;
    "roleId": string;
    "flowId": string;
    "currentNodeId": string;
    "approvalType": number;
    "approvalStatus": number;
    "bizStatus": number;
    "bizResultStatus": number;
    "operator": string;
    "bizIdIn"?: string[];
    "orgIdIn"?: string[];
    "flowIdIn"?: string[];
    "currentNodeIdIn"?: string[];
    "approvalStatusIn"?: number[];
    "bizStatusIn"?: number[];
    "bizResultStatusIn"?: number[];
    "bizIdLike"?: string;
    "operatorIn"?: string[];
    "operatorLike"?: string;
    "operatorInfo": SysUserDto;
}

/**
 * * BizApprovalFlowDto 查询模型：附加查询条件与操作人补齐载荷 by:Leftyer dt:2024-08-06
 */
export interface BizApprovalFlowDto {
    "id": string;
    "pageIndex"?: number;
    "pageSize"?: number;
    "ctime": string;
    "utime": string;
    "remark": string;
    "idIn"?: string[];
    "beginCTime"?: string;
    "endCTime"?: string;
    "sortField"?: string;
    "sortType"?: string;
    "flowName": string;
    "orgId": string;
    "bizType": number;
    "flowType": number;
    "operator": string;
    "flowNameLike"?: string;
    "operatorLike"?: string;
    "orgIdIn"?: string[];
    "operatorIn"?: string[];
    "operatorInfo": SysUserDto;
}

/**
 * * BizApprovalFlowNodeDto 查询模型：附加查询条件、LIKE/IN 过滤与操作人补齐载荷 by:Leftyer dt:2024-08-06
 */
export interface BizApprovalFlowNodeDto {
    "id": string;
    "pageIndex"?: number;
    "pageSize"?: number;
    "ctime": string;
    "utime": string;
    "remark": string;
    "idIn"?: string[];
    "beginCTime"?: string;
    "endCTime"?: string;
    "sortField"?: string;
    "sortType"?: string;
    "flowId": string;
    "nodeName": string;
    "nodeId": string;
    "nodeType": number;
    "sortOrder": number;
    "approverType": number;
    "orgIds": string;
    "userIds": string;
    "operator": string;
    "flowIdIn"?: string[];
    "nodeIdIn"?: string[];
    "nodeNameLike"?: string;
    "operatorLike"?: string;
    "operatorIn"?: string[];
    "operatorInfo": SysUserDto;
}

/**
 * * BizApprovalFlowNodeQuery 查询包装：审计字段与常用过滤字段影子声明为可选 by:Leftyer dt:2024-08-06
 */
export interface BizApprovalFlowNodeQuery {
    "pageIndex"?: number;
    "pageSize"?: number;
    "idIn"?: string[];
    "beginCTime"?: string;
    "endCTime"?: string;
    "sortField"?: string;
    "sortType"?: string;
    "orgIds": string;
    "userIds": string;
    "flowIdIn"?: string[];
    "nodeIdIn"?: string[];
    "nodeNameLike"?: string;
    "operatorLike"?: string;
    "operatorIn"?: string[];
    "operatorInfo": SysUserDto;
    "id"?: string;
    "ctime"?: string;
    "utime"?: string;
    "remark"?: string;
    "flowId"?: string;
    "nodeName"?: string;
    "nodeId"?: string;
    "nodeType"?: number;
    "sortOrder"?: number;
    "approverType"?: number;
    "operator"?: string;
}

/**
 * * BizApprovalFlowQuery 查询包装：审计字段与常用过滤字段影子声明为可选 by:Leftyer dt:2024-08-06
 */
export interface BizApprovalFlowQuery {
    "pageIndex"?: number;
    "pageSize"?: number;
    "idIn"?: string[];
    "beginCTime"?: string;
    "endCTime"?: string;
    "sortField"?: string;
    "sortType"?: string;
    "flowNameLike"?: string;
    "operatorLike"?: string;
    "orgIdIn"?: string[];
    "operatorIn"?: string[];
    "operatorInfo": SysUserDto;
    "id"?: string;
    "ctime"?: string;
    "utime"?: string;
    "remark"?: string;
    "flowName"?: string;
    "orgId"?: string;
    "bizType"?: number;
    "flowType"?: number;
    "operator"?: string;
}

/**
 * * BizApprovalQuery 查询包装：审计字段与常用过滤字段影子声明为可选，前端只传需要的条件 by:Leftyer dt:2024-08-06
 */
export interface BizApprovalQuery {
    "pageIndex"?: number;
    "pageSize"?: number;
    "idIn"?: string[];
    "beginCTime"?: string;
    "endCTime"?: string;
    "sortField"?: string;
    "sortType"?: string;
    "orgId": string;
    "roleId": string;
    "bizStatus": number;
    "bizResultStatus": number;
    "bizIdIn"?: string[];
    "orgIdIn"?: string[];
    "flowIdIn"?: string[];
    "currentNodeIdIn"?: string[];
    "approvalStatusIn"?: number[];
    "bizStatusIn"?: number[];
    "bizResultStatusIn"?: number[];
    "bizIdLike"?: string;
    "operatorIn"?: string[];
    "operatorLike"?: string;
    "operatorInfo": SysUserDto;
    "id"?: string;
    "ctime"?: string;
    "utime"?: string;
    "remark"?: string;
    "bizId"?: string;
    "flowId"?: string;
    "currentNodeId"?: string;
    "approvalType"?: number;
    "approvalStatus"?: number;
    "operator"?: string;
}

/**
 * * BizApprovalRecordDto 查询模型：过滤条件、LIKE/IN 集合与操作人补齐载荷 by:Leftyer dt:2024-08-06
 */
export interface BizApprovalRecordDto {
    "id": string;
    "pageIndex"?: number;
    "pageSize"?: number;
    "ctime": string;
    "utime": string;
    "remark": string;
    "idIn"?: string[];
    "beginCTime"?: string;
    "endCTime"?: string;
    "sortField"?: string;
    "sortType"?: string;
    "bizId": string;
    "orgId": string;
    "roleId": string;
    "nodeId": string;
    "approver": string;
    "approvalStatus": number;
    "approvalAction": number;
    "approvalComment": string;
    "delegateToId": string;
    "operator": string;
    "bizIdIn"?: string[];
    "orgIdIn"?: string[];
    "nodeIdIn"?: string[];
    "approverIn"?: string[];
    "approvalStatusIn"?: number[];
    "bizIdLike"?: string;
    "approverLike"?: string;
    "approvalCommentLike"?: string;
    "operatorIn"?: string[];
    "operatorLike"?: string;
    "operatorInfo": SysUserDto;
}

/**
 * * BizApprovalRecordQuery 查询包装：审计字段与常用过滤字段影子声明为可选 by:Leftyer dt:2024-08-06
 */
export interface BizApprovalRecordQuery {
    "pageIndex"?: number;
    "pageSize"?: number;
    "idIn"?: string[];
    "beginCTime"?: string;
    "endCTime"?: string;
    "sortField"?: string;
    "sortType"?: string;
    "orgId": string;
    "roleId": string;
    "approvalComment": string;
    "delegateToId": string;
    "bizIdIn"?: string[];
    "orgIdIn"?: string[];
    "nodeIdIn"?: string[];
    "approverIn"?: string[];
    "approvalStatusIn"?: number[];
    "bizIdLike"?: string;
    "approverLike"?: string;
    "approvalCommentLike"?: string;
    "operatorIn"?: string[];
    "operatorLike"?: string;
    "operatorInfo": SysUserDto;
    "id"?: string;
    "ctime"?: string;
    "utime"?: string;
    "remark"?: string;
    "bizId"?: string;
    "nodeId"?: string;
    "approver"?: string;
    "approvalStatus"?: number;
    "approvalAction"?: number;
    "operator"?: string;
}

/**
 * * BizApprovalTaskDto 查询模型：过滤条件、办结时间区间、LIKE/IN 集合与操作人补齐载荷 by:Leftyer dt:2024-08-06
 */
export interface BizApprovalTaskDto {
    "id": string;
    "pageIndex"?: number;
    "pageSize"?: number;
    "ctime": string;
    "utime": string;
    "remark": string;
    "idIn"?: string[];
    "beginCTime"?: string;
    "endCTime"?: string;
    "sortField"?: string;
    "sortType"?: string;
    "approvalId": string;
    "bizId": string;
    "orgId": string;
    "roleId": string;
    "nodeId": string;
    "approver": string;
    "approvalStatus": number;
    "taskStatus": number;
    "taskDoneTime": string;
    "operator": string;
    "approvalIdIn"?: string[];
    "bizIdIn"?: string[];
    "nodeIdIn"?: string[];
    "approverIn"?: string[];
    "taskStatusIn"?: number[];
    "approvalStatusIn"?: number[];
    "beginTaskDoneTime"?: string;
    "endTaskDoneTime"?: string;
    "bizIdLike"?: string;
    "approverLike"?: string;
    "operatorIn"?: string[];
    "operatorLike"?: string;
    "operatorInfo": SysUserDto;
}

/**
 * * BizApprovalTaskQuery 查询包装：审计字段与常用过滤字段影子声明为可选 by:Leftyer dt:2024-08-06
 */
export interface BizApprovalTaskQuery {
    "pageIndex"?: number;
    "pageSize"?: number;
    "idIn"?: string[];
    "beginCTime"?: string;
    "endCTime"?: string;
    "sortField"?: string;
    "sortType"?: string;
    "orgId": string;
    "roleId": string;
    "taskDoneTime": string;
    "approvalIdIn"?: string[];
    "bizIdIn"?: string[];
    "nodeIdIn"?: string[];
    "approverIn"?: string[];
    "taskStatusIn"?: number[];
    "approvalStatusIn"?: number[];
    "beginTaskDoneTime"?: string;
    "endTaskDoneTime"?: string;
    "bizIdLike"?: string;
    "approverLike"?: string;
    "operatorIn"?: string[];
    "operatorLike"?: string;
    "operatorInfo": SysUserDto;
    "id"?: string;
    "ctime"?: string;
    "utime"?: string;
    "remark"?: string;
    "approvalId"?: string;
    "bizId"?: string;
    "nodeId"?: string;
    "approver"?: string;
    "approvalStatus"?: number;
    "taskStatus"?: number;
    "operator"?: string;
}

/**
 * * SysActionDto 查询模型：过滤条件、动作码/动作名 IN 集合与模糊匹配字段 by:Leftyer dt:2024-08-06
 */
export interface SysActionDto {
    "id": string;
    "pageIndex"?: number;
    "pageSize"?: number;
    "ctime": string;
    "utime": string;
    "remark": string;
    "idIn"?: string[];
    "beginCTime"?: string;
    "endCTime"?: string;
    "sortField"?: string;
    "sortType"?: string;
    "actCode": string;
    "actName": string;
    "resourceType": number;
    "bitFlag": number;
    "groupType": number;
    "sortOrder": number;
    "actNameIn"?: string[];
    "actCodeIn"?: string[];
    "actCodeLike"?: string;
    "actNameLike"?: string;
}

/**
 * * SysActionQuery 查询包装：过滤字段用 omitempty 影子声明，绑定层生成为可选参数 零值仍表示不过滤 by:Leftyer dt:2024-08-06
 */
export interface SysActionQuery {
    "pageIndex"?: number;
    "pageSize"?: number;
    "idIn"?: string[];
    "beginCTime"?: string;
    "endCTime"?: string;
    "sortField"?: string;
    "sortType"?: string;
    "actNameIn"?: string[];
    "actCodeIn"?: string[];
    "actCodeLike"?: string;
    "actNameLike"?: string;
    "id"?: string;
    "ctime"?: string;
    "utime"?: string;
    "remark"?: string;
    "actCode"?: string;
    "actName"?: string;
    "resourceType"?: number;
    "bitFlag"?: number;
    "groupType"?: number;
    "sortOrder"?: number;
}

/**
 * * SysCategoryDto 查询模型：模糊匹配字段、分类类型 IN 与父级 IN 批量过滤 by:Leftyer dt:2024-08-06
 */
export interface SysCategoryDto {
    "id": string;
    "pageIndex"?: number;
    "pageSize"?: number;
    "ctime": string;
    "utime": string;
    "remark": string;
    "idIn"?: string[];
    "beginCTime"?: string;
    "endCTime"?: string;
    "sortField"?: string;
    "sortType"?: string;
    "title": string;
    "icon": string;
    "tag": string;
    "categoryType": number;
    "categoryStatus": number;
    "sortOrder": number;
    "parentId": string;
    "titleLike"?: string;
    "tagLike"?: string;
    "categoryTypeIn"?: number[];
    "parentIdIn"?: string[];
}

/**
 * * SysCategoryQuery 查询包装 by:Leftyer dt:2024-08-06
 */
export interface SysCategoryQuery {
    "pageIndex"?: number;
    "pageSize"?: number;
    "idIn"?: string[];
    "beginCTime"?: string;
    "endCTime"?: string;
    "sortField"?: string;
    "sortType"?: string;
    "titleLike"?: string;
    "tagLike"?: string;
    "categoryTypeIn"?: number[];
    "parentIdIn"?: string[];
    "id"?: string;
    "ctime"?: string;
    "utime"?: string;
    "remark"?: string;
    "title"?: string;
    "icon"?: string;
    "tag"?: string;
    "parentId"?: string;
    "categoryType"?: number;
    "categoryStatus"?: number;
    "sortOrder"?: number;
    "roles"?: string[];
    "orgId"?: string;
}

/**
 * * SysDictDto 查询模型：批量取键的 IN 集合与模糊匹配字段 by:Leftyer dt:2024-08-06
 */
export interface SysDictDto {
    "id": string;
    "pageIndex"?: number;
    "pageSize"?: number;
    "ctime": string;
    "utime": string;
    "remark": string;
    "idIn"?: string[];
    "beginCTime"?: string;
    "endCTime"?: string;
    "sortField"?: string;
    "sortType"?: string;
    "dickey": string;
    "dicVal": string;
    "dicType": number;
    "sortOrder": number;
    "dickeyIn"?: string[];
    "dickeyLike"?: string;
    "dicValLike"?: string;
}

/**
 * * SysDictQuery 查询包装，形式与 SysAction/SysCategory 一致 过滤字段用 omitempty 影子声明，绑定层生成为可选参数；零值仍表示不过滤 by:Leftyer dt:2024-08-06
 */
export interface SysDictQuery {
    "pageIndex"?: number;
    "pageSize"?: number;
    "idIn"?: string[];
    "beginCTime"?: string;
    "endCTime"?: string;
    "sortField"?: string;
    "sortType"?: string;
    "dickeyIn"?: string[];
    "dickeyLike"?: string;
    "dicValLike"?: string;
    "id"?: string;
    "ctime"?: string;
    "utime"?: string;
    "remark"?: string;
    "dickey"?: string;
    "dicVal"?: string;
    "dicType"?: number;
    "sortOrder"?: number;
}

/**
 * * SysLogDto 查询模型：过滤条件与操作人信息，查询后补齐、永不落库 by:Leftyer dt:2024-08-06
 */
export interface SysLogDto {
    "id": string;
    "pageIndex"?: number;
    "pageSize"?: number;
    "ctime": string;
    "utime": string;
    "remark": string;
    "idIn"?: string[];
    "beginCTime"?: string;
    "endCTime"?: string;
    "sortField"?: string;
    "sortType"?: string;
    "logTitle": string;
    "logDescription": string;
    "operator": string;
    "logLevel": number;
    "logType": number;
    "ctimeStart"?: string;
    "ctimeEnd"?: string;
    "logTitleLike"?: string;
    "operatorLike"?: string;
    "keyword"?: string;
    "operatorIn"?: string[];
    "operatorInfo": SysUserDto;
}

/**
 * * SysLogQuery 查询包装 by:Leftyer dt:2024-08-06
 */
export interface SysLogQuery {
    "pageIndex"?: number;
    "pageSize"?: number;
    "idIn"?: string[];
    "beginCTime"?: string;
    "endCTime"?: string;
    "sortField"?: string;
    "sortType"?: string;
    "ctimeStart"?: string;
    "ctimeEnd"?: string;
    "logTitleLike"?: string;
    "operatorLike"?: string;
    "keyword"?: string;
    "operatorIn"?: string[];
    "id"?: string;
    "ctime"?: string;
    "utime"?: string;
    "remark"?: string;
    "logTitle"?: string;
    "logDescription"?: string;
    "operator"?: string;
    "logLevel"?: number;
    "logType"?: number;
    "operatorInfo"?: SysUserDto | null;
}

/**
 * * SysOrgDto 查询模型：按 orgcode/parentid 批量取的 IN 集合与模糊匹配字段 by:Leftyer dt:2024-08-06
 */
export interface SysOrgDto {
    "id": string;
    "pageIndex"?: number;
    "pageSize"?: number;
    "ctime": string;
    "utime": string;
    "remark": string;
    "idIn"?: string[];
    "beginCTime"?: string;
    "endCTime"?: string;
    "sortField"?: string;
    "sortType"?: string;
    "orgCode": string;
    "orgName": string;
    "orgLevel": number;
    "parentId": string;
    "sortOrder": number;
    "orgCodeIn"?: string[];
    "orgCodeLike"?: string;
    "orgNameLike"?: string;
    "parentIdIn"?: string[];
}

/**
 * * SysOrgQuery 查询包装：过滤字段用 omitempty 影子声明，绑定层生成为可选参数 零值仍表示不过滤 by:Leftyer dt:2024-08-06
 */
export interface SysOrgQuery {
    "pageIndex"?: number;
    "pageSize"?: number;
    "idIn"?: string[];
    "beginCTime"?: string;
    "endCTime"?: string;
    "sortField"?: string;
    "sortType"?: string;
    "orgCodeIn"?: string[];
    "orgCodeLike"?: string;
    "orgNameLike"?: string;
    "parentIdIn"?: string[];
    "id"?: string;
    "ctime"?: string;
    "utime"?: string;
    "remark"?: string;
    "orgCode"?: string;
    "orgName"?: string;
    "orgLevel"?: number;
    "parentId"?: string;
    "sortOrder"?: number;
}

/**
 * * SysRoleDto 查询模型：批量 IN 集合、模糊匹配字段与 IgnoreRoot 标记（控制是否排除超管角色） by:Leftyer dt:2024-08-06
 */
export interface SysRoleDto {
    "id": string;
    "pageIndex"?: number;
    "pageSize"?: number;
    "ctime": string;
    "utime": string;
    "remark": string;
    "idIn"?: string[];
    "beginCTime"?: string;
    "endCTime"?: string;
    "sortField"?: string;
    "sortType"?: string;
    "roleCode": string;
    "roleName": string;
    "sortOrder": number;
    "roleCodeIn"?: string[];
    "roleCodeLike"?: string;
    "roleNameLike"?: string;
    "IgnoreRoot": boolean;
}

/**
 * * SysRolePermisDto 查询模型：按 RoleId/ActionId/MenuId 批量取；无模糊匹配，矩阵只做精确匹配 by:Leftyer dt:2024-08-06
 */
export interface SysRolePermisDto {
    "id": string;
    "pageIndex"?: number;
    "pageSize"?: number;
    "ctime": string;
    "utime": string;
    "remark": string;
    "idIn"?: string[];
    "beginCTime"?: string;
    "endCTime"?: string;
    "sortField"?: string;
    "sortType"?: string;
    "roleId": string;
    "menuId": string;
    "resourceType": number;
    "actionId": string;
    "dataScope": number;
    "extensions": string;
    "roleIdIn"?: string[];
    "actionIdIn"?: string[];
    "menuIdIn"?: string[];
}

/**
 * * SysRolePermisQuery 查询包装：过滤字段用 omitempty 影子声明，绑定层生成为可选参数 零值仍表示不过滤，矩阵只做精确匹配 by:Leftyer dt:2024-08-06
 */
export interface SysRolePermisQuery {
    "pageIndex"?: number;
    "pageSize"?: number;
    "idIn"?: string[];
    "beginCTime"?: string;
    "endCTime"?: string;
    "sortField"?: string;
    "sortType"?: string;
    "roleIdIn"?: string[];
    "actionIdIn"?: string[];
    "menuIdIn"?: string[];
    "id"?: string;
    "ctime"?: string;
    "utime"?: string;
    "remark"?: string;
    "roleId"?: string;
    "menuId"?: string;
    "resourceType"?: number;
    "actionId"?: string;
    "dataScope"?: number;
    "extensions"?: string;
}

/**
 * * SysRoleQuery 查询包装：过滤字段用 omitempty 影子声明，绑定层生成为可选参数 IgnoreRoot 沿用 DTO 层字段名（不加标签），为 false 时不过滤根角色 by:Leftyer dt:2024-08-06
 */
export interface SysRoleQuery {
    "pageIndex"?: number;
    "pageSize"?: number;
    "idIn"?: string[];
    "beginCTime"?: string;
    "endCTime"?: string;
    "sortField"?: string;
    "sortType"?: string;
    "roleCodeIn"?: string[];
    "roleCodeLike"?: string;
    "roleNameLike"?: string;
    "id"?: string;
    "ctime"?: string;
    "utime"?: string;
    "remark"?: string;
    "roleCode"?: string;
    "roleName"?: string;
    "sortOrder"?: number;
    "IgnoreRoot"?: boolean;
}

/**
 * * SysUserDto 查询模型：承载补齐后的角色与组织（查询后填充，不进 SQL），IgnoreRoot 控制应用层排除根用户 by:Leftyer dt:2024-08-06
 */
export interface SysUserDto {
    "id": string;
    "pageIndex"?: number;
    "pageSize"?: number;
    "ctime": string;
    "utime": string;
    "remark": string;
    "idIn"?: string[];
    "beginCTime"?: string;
    "endCTime"?: string;
    "sortField"?: string;
    "sortType"?: string;
    "accountNo": string;
    "phone": string;
    "accountPwd"?: string;
    "avatar": string;
    "isActive": number;
    "accountType": number;
    "wkNo": string;
    "accountLike"?: string;
    "phoneLike"?: string;
    "wkNoLike"?: string;
    "roles"?: string[];
    "roleNames"?: string[];
    "orgs"?: string[];
    "orgNames"?: string[];
    "IgnoreRoot": boolean;
    "protected": boolean;
    "orgList": SysOrgDto[];
}

/**
 * * SysUserOrgRoleDto 查询模型：三向 IN 集合加补齐用的视图对象，UserInfo/RoleInfo/OrgInfo 只由 EnrichInfo 填充 by:Leftyer dt:2024-08-06
 */
export interface SysUserOrgRoleDto {
    "id": string;
    "pageIndex"?: number;
    "pageSize"?: number;
    "ctime": string;
    "utime": string;
    "remark": string;
    "idIn"?: string[];
    "beginCTime"?: string;
    "endCTime"?: string;
    "sortField"?: string;
    "sortType"?: string;
    "userId": string;
    "orgId": string;
    "roleId": string;
    "userIdIn"?: string[];
    "orgIdIn"?: string[];
    "roleIdIn"?: string[];
    "userInfo": SysUserDto;
    "roleInfo": SysRoleDto;
    "orgInfo": SysOrgDto;
}

/**
 * * SysUserOrgRoleQuery 查询包装 by:Leftyer dt:2024-08-06
 */
export interface SysUserOrgRoleQuery {
    "pageIndex"?: number;
    "pageSize"?: number;
    "idIn"?: string[];
    "beginCTime"?: string;
    "endCTime"?: string;
    "sortField"?: string;
    "sortType"?: string;
    "userIdIn"?: string[];
    "orgIdIn"?: string[];
    "roleIdIn"?: string[];
    "id"?: string;
    "ctime"?: string;
    "utime"?: string;
    "remark"?: string;
    "userId"?: string;
    "orgId"?: string;
    "roleId"?: string;
    "userInfo"?: SysUserDto | null;
    "roleInfo"?: SysRoleDto | null;
    "orgInfo"?: SysOrgDto | null;
}

/**
 * * SysUserQuery 查询包装 by:Leftyer dt:2024-08-06
 */
export interface SysUserQuery {
    "pageIndex"?: number;
    "pageSize"?: number;
    "idIn"?: string[];
    "beginCTime"?: string;
    "endCTime"?: string;
    "sortField"?: string;
    "sortType"?: string;
    "accountPwd"?: string;
    "accountLike"?: string;
    "phoneLike"?: string;
    "wkNoLike"?: string;
    "roles"?: string[];
    "roleNames"?: string[];
    "orgs"?: string[];
    "orgNames"?: string[];
    "id"?: string;
    "ctime"?: string;
    "utime"?: string;
    "remark"?: string;
    "accountNo"?: string;
    "phone"?: string;
    "avatar"?: string;
    "wkNo"?: string;
    "isActive"?: number;
    "accountType"?: number;
    "IgnoreRoot"?: boolean;
    "orgList"?: SysOrgDto[];
    "protected"?: boolean;
    "lastLoginTime"?: string;
}

