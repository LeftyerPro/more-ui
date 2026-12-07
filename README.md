# @more/ui

more 系列（more-web / more-empty / more-daily）共用的前端 UI 基座，单一真源。

## 内容

- `notify`：`errMsg` / `failToast` / `toastCode` / `isFormValidateError`，统一异常与 code 提示
- `page`：`usePage` / `DetailFooter` / `EditFooter` / `useCrudActions`，分页列表与弹窗基座

## 用法

各端以本地 tarball 引入，不锁版本号：

```json
{
  "dependencies": {
    "@more/ui": "file:vendor/more-ui-0.1.0.tgz"
  }
}
```

## 出包

```powershell
npm install
npm run pack:local
Copy-Item pack\more-ui-0.1.0.tgz ..\more-web\frontend\vendor\ -Force
Copy-Item pack\more-ui-0.1.0.tgz ..\more-empty\frontend\vendor\ -Force
Copy-Item pack\more-ui-0.1.0.tgz ..\more-daily\frontend\vendor\ -Force
```

改完包必须重新 `pack:local` 并覆盖三端 `vendor/`，否则各端仍在用旧实现——`tools/check-sync.ps1` 会校验 tarball 与 `node_modules` 内版本一致。