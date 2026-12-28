# 名城 Secrets キット（実ファイルは同梱しない・パス一覧のみ）

GitHub Secrets 7点の登録に使う共有資産は、既存大学のキットに実在する。
**このフォルダと zip には秘密ファイルを一切入れていない。** 登録時は
下記パスから `gh secret set --repo yasuhiro0602/MEIJO <名前> < ファイル`
の形でファイルから直接登録すること（ブラウザ貼り付け base64 化は禁止）。

## 共有資産（Team 58RP7QNSTN 共通・Sophia 系と同一）
- 配布用証明書 `distribution.p12`
  - `~/workspace/meiji-no-mikata/secrets-kit/distribution.p12`
  - 同一ファイルが `~/workspace/otsuma-no-mikata/secrets-kit/` と
    `~/workspace/kanagawa-app/secrets-kit/` にもある
- App Store Connect API キー `AuthKey_2666M3D6A3.p8`（Key ID: 2666M3D6A3）
  - `~/workspace/meiji-no-mikata/secrets-kit/AuthKey_2666M3D6A3.p8`
  - 同上、otsuma / kanagawa のキットにもある
  - **.p8 の中身は開かない・表示しない**（この README にも書かない）

## 名城で新規に必要なもの
- プロビジョニングプロファイル `Meijo Mikata App Store`
  → **2026-12-27 作成済み**（App ID `com.meijo.mikata`・Sign In with Apple 有効、
  プロファイル期限 2027-12-15 JST）。実ファイルは親がトップ側キット
  （`~/workspace/meijo-no-mikata/secrets-kit/` と `meijo-secrets-kit.zip`）に保管し、
  このリポジトリには入れない。登録はトップ側の `SECRETS-FORMULA.txt` の1行式で実施。

## Secrets 対応表（7点）
| Secret 名 | 元ファイル |
|---|---|
| BUILD_CERTIFICATE_BASE64 | distribution.p12（base64 化して登録） |
| P12_PASSWORD | 共有キットの既存値（親が管理） |
| BUILD_PROVISION_PROFILE_BASE64 | Meijo Mikata App Store.mobileprovision（新規） |
| KEYCHAIN_PASSWORD | 任意の新規値 |
| ASC_KEY_ID | 2666M3D6A3 |
| ASC_ISSUER_ID | 共有キットの既存値（親が管理） |
| ASC_API_KEY_BASE64 | AuthKey_2666M3D6A3.p8（base64 化して登録） |
