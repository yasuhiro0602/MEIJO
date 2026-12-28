# 名城アカウント側セットアップ仕様（親エージェントがブラウザで実施）

## 0. 進捗（2026-12-27 夜更新）
- ✅ Firebase プロジェクト `meijo-no-mikata` 作成済み（a2023001、番号 547356489746、Spark、Analytics OFF）
- ✅ iOS アプリ（com.meijo.mikata）＋ Web アプリ登録済み、Google プロバイダ有効、承認ドメイン追加済み、Firestore（asia-northeast1・production mode）作成済み
- ✅ 実 GoogleService-Info.plist 統合済み（native 配置＋pbxproj 登録＋Info.plist へ REVERSED_CLIENT_ID 反映、監査・prereq PASS）
- ✅ Web 実 config 統合済み（index.html / firebase-config.js）。Identity Toolkit プローブ: 5オリジン全て受理
- ⬜ Firestore ルール公開（貼付用: `account-setup/firestore-rules-paste.txt`）
- ⬜ announce/appVersion { latest: 1, min: 0 } 作成（仕様: `account-setup/announce-appVersion.md`）
- ⬜ Apple プロバイダの Team ID / Key ID / .p8 保存（Apple 側作業後）
- ⬜ Apple: App ID / プロファイル / ASC アプリ作成 → UPD_STORE_URL へ App Store ID 反映
- ⬜ GitHub Secrets 7点登録（資産パス一覧: `secrets-kit/README.md`）→ push は v2 パッケージの PUSH-BLOCK.txt

## 1. Firebase（新規・a2023001softbank0602@gmail.com で作成。カード登録は fukukitarru 側では絶対にしない）
- プロジェクトID: `meijo-no-mikata`（取得済みの場合は `meijo-no-mikata-XXXXX` 等の実IDを index.html / firebase-config.js / 本書に反映）
- Authentication: Google 有効化 / Apple 有効化（Team ID・Key ID・秘密鍵の「保存」まで確認。チェックリスト B7）
- Firestore: データベース作成（東京リージョン）、ルールは repo ルート `firestore.rules` の全文を貼って公開
- 承認済みドメイン: meijo-no-mikata.sophianlife.workers.dev / meijo-no-mikata-preview.sophianlife.workers.dev / localhost
- iOS アプリ登録: Bundle ID `com.meijo.mikata` → GoogleService-Info.plist をダウンロード
  → `native/ios/App/App/GoogleService-Info.plist` に配置、PLACEHOLDER.txt を削除、
    plist の REVERSED_CLIENT_ID を Info.plist の CFBundleURLSchemes へ追加
- Web アプリ登録 → 実 config（apiKey/authDomain/projectId/storageBucket/messagingSenderId/appId）を
  index.html 内 firebaseConfig と firebase-config.js の両方へ反映（MEIJO_FIREBASE_NOT_CONFIGURED を置換）
- API キー（ブラウザキー）HTTP リファラ許可リスト:
  https://meijo-no-mikata.sophianlife.workers.dev/* / https://meijo-no-mikata-preview.sophianlife.workers.dev/*
  https://meijo-no-mikata.firebaseapp.com/* / capacitor://localhost/* / https://localhost/* / http://localhost/*
  → Identity Toolkit プローブで Capacitor オリジンが受理されることを実測（チェックリスト B5）
- Firestore 初期ドキュメント: announce/appVersion = { latest: 1, min: 0 } を作成
  （アプリ内アップデート告知の初期値。実リリース後に latest を上げる）

## 2. Apple（Team 58RP7QNSTN）
- App ID: `com.meijo.mikata`（Sign in with Apple 有効）
- App Store プロビジョニングプロファイル: 名前 `Meijo Mikata App Store`
- App Store Connect アプリ: 名前「名城生のミカタ」（短いまま）、SKU `meijo-mikata`、日本のみ・無料
  - Copyright 表記: AOKI YASUHIRO
  - 輸出コンプライアンス: 上から2番目（標準暗号化）→ フランス配信「いいえ」
  - デモアカウント: yasuhiroaoki92@gmail.com（パスワードは Secure Vault 経由のみ）
  - 作成後: App Store ID を Web の UPD_STORE_URL に反映

## 3. GitHub
- リポジトリ: `yasuhiro0602/MEIJO`（public = macOS ビルド無料枠）
- push 後は main の blob で index.html / capacitor.config.ts の反映をサーバー側確認してから Run 案内

## 4. Secrets（7点・ファイルから直接登録。ブラウザ貼り付けの base64 化は禁止）
BUILD_CERTIFICATE_BASE64（配布用 .p12）/ P12_PASSWORD / BUILD_PROVISION_PROFILE_BASE64（Meijo プロファイル）
KEYCHAIN_PASSWORD（任意の新規）/ ASC_KEY_ID / ASC_ISSUER_ID / ASC_API_KEY_BASE64（.p8）
登録は gh secret set --repo yasuhiro0602/MEIJO <名前> < ファイル の形（ファイルから直接）を推奨。
共有キット（Sophia 系と同一の配布証明書・ASC キー）が使える場合はそれを流用し、
プロファイルだけ Meijo のものを新規に使う。
