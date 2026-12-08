# @leftyer/ui

more 系列（more-web / more-empty / more-daily）共用的前端 UI 基座，单一真源。

## 内容

- `notify`：`errMsg` / `failToast` / `toastCode` / `isFormValidateError`，统一异常与 code 提示
- `page`：`usePage` / `DetailFooter` / `EditFooter` / `useCrudActions`，分页列表与弹窗基座

## 用法

三端直接引用公共 registry 上的最新版本，不再使用本地 tarball：

```json
{
  "dependencies": {
    "@leftyer/ui": "latest"
  }
}
```

## 发版

1. 修改 `package.json` 的 `version`
2. 提交并推送 `master`
3. 打 tag 并推送：`git tag -a vX.Y.Z -m "..."` + `git push github vX.Y.Z`

`v*` tag 会触发 `.github/workflows/publish.yml`，由 GitHub Actions 通过 OIDC 可信发布直接发到 npm，附 Sigstore provenance。全程不需要 token，也不需要先 `npm pack` 再覆盖各端 `vendor/`。

`tools/check-sync.ps1` 的第 [4] 组校验三端 `@leftyer/ui` 声明为 `latest` 且一致。