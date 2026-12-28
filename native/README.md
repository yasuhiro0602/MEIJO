# 名城生のミカタ — ネイティブ土台（初回 TestFlight 用）

2026-12-27、MIKATA flight checklist に沿って生成コマンド（Capacitor 8.6.3）から
新規構築した。他大学のネイティブファイルのコピーではなく、生成→値監査
（audit_native_vs_sophia.py）で上智の確定値に合わせた土台。
監査の hard な食い違いは1件だけ：GoogleService-Info.plist 未配置（下記ブロッカー）。

## 確定値
- Bundle ID: `com.meijo.mikata` / アプリ名: 名城生のミカタ / バージョン 1.0
- Team: 58RP7QNSTN（HYUTA MIWA）
- プロビジョニングプロファイル名（想定）: `Meijo Mikata App Store`
- Firebase: 名城専用プロジェクト `meijo-no-mikata`（新規作成・a2023001 アカウント）
- スプラッシュ背景 / WebView 背景: #782030（名城クラレット）
- skipNativeAuth: true、CapacitorHttp は無効のまま（有効化はログイン破壊）
- launchShowDuration は未設定（0 にするとスプラッシュ保持が無効化される）

## ブロッカー（アカウント側・親エージェントが実施）
1. Firebase プロジェクト `meijo-no-mikata` 作成（a2023001softbank0602@gmail.com）
   → iOS アプリ登録（com.meijo.mikata）→ GoogleService-Info.plist を
   `native/ios/App/App/` に配置し、REVERSED_CLIENT_ID を Info.plist の
   CFBundleURLSchemes へ追加。あわせて Web 実値（apiKey 等）を
   index.html の firebaseConfig と firebase-config.js に反映する。
2. Apple Developer: App ID（com.meijo.mikata、Sign in with Apple 有効）と
   App Store プロビジョニングプロファイル（名前: Meijo Mikata App Store）作成。
3. App Store Connect: アプリ作成（名前は短く「名城生のミカタ」、SKU: meijo-mikata）。
   作成後に Web の UPD_STORE_URL へ App Store ID を反映する。
4. GitHub リポジトリ `yasuhiro0602/MEIJO`（public）作成 → 本パッケージを push。
5. リポジトリ Secrets 7点（ファイルから直接登録）:
   BUILD_CERTIFICATE_BASE64 / P12_PASSWORD / BUILD_PROVISION_PROFILE_BASE64 /
   KEYCHAIN_PASSWORD / ASC_KEY_ID / ASC_ISSUER_ID / ASC_API_KEY_BASE64

## ビルド
GitHub Actions の「iOS release (signed IPA)」を手動実行（workflow_dispatch）。
ビルド番号は実行番号。Re-run は旧ファイルを使うので、修正後は必ず新規 Run。
ログイン（Google＋Apple）は実機確認まで「未検証」。
