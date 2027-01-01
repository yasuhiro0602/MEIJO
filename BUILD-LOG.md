# 名城大学（名城生のミカタ）BUILD-LOG — 2026-12-27 初回 TestFlight 準備

状態: 机上検証まで完了。**ログイン（Google＋Apple）は未検証**（Firebase 未作成のため。
「動く」とは言わない）。パッケージは「リポジトリにそのまま push できる完成形」だが、
CI は GoogleService-Info.plist 配置まで check-native-prereqs で正しく止まる（意図したゲート）。

## 1. Web 実測（本番 https://meijo-no-mikata.sophianlife.workers.dev/ ・全ファイル 200 実測）
- index.html 1,587,185 B（タイトル「名城生のミカタ」、テーマ #AF1D3B / クラレット #782030）
- courses-light.js 5,112,446 B = **6,646件**（教室あり 5,511件、キャンパス内訳: 天白4,498 / ナゴヤドーム前1,202 / 八事825 / 不明121、春3,389・秋3,257）
- courses-rich-1〜4.js 各約2.0MB = 1,697/1,596/1,696/1,657件、**合計6,646件で light と完全一致 → rich は4ファイルで完結（正常）**。rich-5/6 は 404 だが index の richState は {1,2,3,4} のみで参照なし
- deferred-i18n.js / deferred-regplan.js / plan-meta.js / splash.jpg / map-info.png / icons(180/192/512) / manifest（theme #AF1D3B, bg #FBEDEF）/ terms.html / privacy.html すべて取得済み
- 時限: 1限9:10–10:40 / 2限10:50–12:20 / 3限13:10–14:40 / 4限14:50–16:20 / 5限16:30–18:00 / 6限18:10–19:40 / 7限19:50–21:20（7限まで確認）
- **plan-meta.js は `window.__PLANMETA = {};` のみの空（24B）**。名城の授業計画データは存在しないため空のまま（モックで埋めていない）。授業計画表示はデータがある範囲でのみ動く
- favicon.ico / sw.js / firebase-config.js は本番 404（sw.js は Capacitor では不使用のため問題なし）

## 2. 見つけた欠陥（粗）— 本パッケージで修正済み（机上）
1. **ジオ判定座標が上智・四谷のまま**: GEO_BLDGS（全24棟）と FENCES が東京（35.68/139.73）で、
   GEO_CAMPUS は 0/0/0 無効値。東京・四谷にいる名城生が「在校」と誤判定される状態だった。
   → 名城3キャンパスの中心円に置換: 天白（35.1356,136.9761・公開地図値、名古屋市天白区塩釜口1-501）r650 /
     八事（35.1400,136.9750 概略）r550 / ナゴヤドーム前（35.1845,136.9465 概略）r500、FENCES も3円に置換。
     **概略座標・建物単位の精密座標は未整備。自動出席は実機未検証**（従来どおり断定しない）。
     MAP_GEO_BOX は本番時点で無効値（0..1）のまま = 地図ピン投影は元々オフ。変更していない。
2. **collectAttRec の tombstone 旧パターン**: 材料が揃わない保存で自動記録を含む全記録が attDel 化する
   （2026-12-25 に全大学で問題化した OFF 記録消失と同型）。
   → src:"auto" の記録は carry-over（削除しない）、明示削除のみ attDel、に修正。
3. **OFF 表示ゲート**: isAutoSess と回一覧・詳細の表示経路3か所が geoEnabled/geoPerCourse を見ていた
   → 表示は記録の存在のみに変更。生成側ゲート（maybeAutoRecordAttendance 等）は不変更。

## 3. バックエンド移植（Web: web/ = repo ルートが正）
- 移植元: 大妻の Firebase モジュール（上智バックエンドの実働形）を名城専用に分離移植
  （initializeAuth + browserLocalPersistence、Google/Apple、signInWithCredential、users/reviews 共有・
   口コミ一括取得経路、friends/requests/sent、private/state 同期、announce、adminLogs、feedback、stats、
   通報 __fbReportReview / ブロック基盤、announce/appVersion → アップデート告知連携を含む）
- mj-firebase-off スタブは除去。config は **プレースホルダ**（apiKey: MEIJO_FIREBASE_NOT_CONFIGURED）で、
  未設定時は初期化ガードが止めてプレビュー動作（ログイン無し表示）を維持する。他大学のプロジェクトには一切接続しない
- アプリ内アップデート告知を追加（共通仕様文言そのまま、__APP_VER_NUM=1、後で=24時間スヌーズ、min 未満は強制。
  UPD_STORE_URL は ASC アプリ作成後に App Store ID へ差し替え要。初期サーバー値 latest=1 の間は発火しない）
- 利用規約 terms.html は A 12条＋第4条10項に 1.2 条項（通報/ブロック/24時間確認）を含むことを確認済み（本文無変更）。
  ログインの規約チェックボックスゲートは無し（ボタン直通＋みなし同意文の形を維持）
- SEGCOLORS v3（#00B8A9/#8358F5/#F0408C/#FF9F1C/#34A853…）は本番時点で導入済みを確認
- firestore.rules（共通 v10 系＋activity/stats 追加分、名城表記に変更）と firebase-config.js / version.json（1.0.0）を同梱
- **除外（名前を挙げる）**: Guideline 1.2 の通報/ブロック **UI**（口コミメニュー・単体表示ボタン）は名城の
  レビュー UI 構造が他大学と異なり、本モジュール側の受け口（__fbReportReview 等）とルール側（reports 想定）は
  用意したが、UI ボタンの移植は未完。レビュー表示系に手を入れて壊すリスクを避けたためで、次回 Web 更新での移植が残件。
  iCal 連携は名城に発行経路の確認が無いため未追加（課題タブは既存の手入力経路のまま）。

## 4. 机上検証（verify_web.py・全項目 PASS）
- JS 構文: index 内全スクリプト node --check PASS（モジュール含む）
- firebase-off 除去 / モジュール存在 / config ガード / 他大学文字列の残留なし / 東京座標の実行コード残留なし
- データ件数: light 6,646・rich 合計 6,646 一致、教室 5,511
- OFF 保全: carry-over コード・表示ゲート除去・生成ゲート残置を文字列レベルで確認
  （実データでの出席判定・OFF→ON 表示の実機確認は未実施 = 未検証）

## 5. ネイティブ（repo/native/・生成コマンドから新規構築、他大学コピーではない）
- Capacitor 8.6.3 / appId com.meijo.mikata / 名城生のミカタ / webDir www
- backgroundColor #782030、SplashScreen launchAutoHide:false（launchShowDuration キー無し）、
  FirebaseAuthentication skipNativeAuth:true + google/apple、**CapacitorHttp は入れていない（OFF）**
- CampusFence プラグインは上智の CI 実績系統（plugins/campus-fence）を追加部品として移植し、
  CapApp-SPM に MikataCampusFence 登録済み（cap sync で packageClassList に CampusFencePlugin を確認）
- Info.plist: region ja / localizations [ja,en] / カメラ・位置情報（使用中・常時）説明文は日本語（上智確定文言）/
  UIBackgroundModes location+remote-notification、ja/en InfoPlist.strings 配置、entitlements に Sign in with Apple
- pbxproj: Release のみ Manual / "Apple Distribution" / Team 58RP7QNSTN /
  PROVISIONING_PROFILE_SPECIFIER "Meijo Mikata App Store"（署名は pbxproj 側のみ。workflow に xcodebuild 上書き無し、Node 22、macos-latest、pod install 無し）
- アイコン/スプラッシュ: 本番 icons/splash から @capacitor/assets で生成（アイコン元は 512px を 1024px 化した
  仮アイコン — 本番 Web のアイコン自体が簡易版のため、正式アイコンが来たら差し替え要）
- sync-www.sh: index が読む全ファイル（rich 1〜4 含む）を列挙し、欠けたら abort。www 実生成済み
- **監査（audit_native_vs_sophia.py）: hard 差分は1件のみ = GoogleService-Info.plist 未配置**（下記ブロッカー）。
  WARN なし（プラグイン Swift は上智系統と一致）。「照合済み」はこの監査範囲だけの話で、コード層クラッシュの否定ではない
- check-native-prereqs.sh: 現状は plist 欠落で FAIL = 意図どおりのゲート（配置後に OK になる）

## 6. ブロッカー（アカウント側・親エージェントがブラウザで実施。詳細: account-setup/ACCOUNT-SETUP.md）
1. Firebase プロジェクト meijo-no-mikata 新規作成（a2023001）→ プロバイダ有効化・ルール公開・
   承認ドメイン・リファラ許可（Capacitor オリジン含む）・iOS/Web アプリ登録 → 実 plist 配置＋REVERSED_CLIENT_ID 反映、
   実 config を index.html と firebase-config.js へ反映、announce/appVersion {latest:1,min:0} 作成、Identity Toolkit プローブ実測
2. Apple: App ID / プロファイル "Meijo Mikata App Store" / ASC アプリ「名城生のミカタ」(SKU meijo-mikata) 作成
3. GitHub: yasuhiro0602/MEIJO（public）作成 → PUSH-BLOCK.txt で push → Secrets 7点をファイルから直接登録
   （Secrets キットは Sophia 系共有の配布証明書・ASC キーが流用可。Meijo プロファイルだけ新規。
    実ファイルの同梱はしていない — 親がキットを組むこと）
4. その後: workflow 新規 Run（Re-run 禁止）→ TestFlight → 実機で Google＋Apple ログインと出席を確認するまで未検証

## 7. Web デプロイ判断
- バックエンド移植後の Web は repo ルート（= zip ルート）に deploy-ready で置いたが、**本番へは未デプロイ**。
  理由: Firebase 実値が入る前に本番へ出すと、現在公開中のプレビューを「ログイン準備中」表示に変えるだけで
  利益が無く、実値反映と同時に出す方が安全。デプロイ先 Worker: meijo-no-mikata（フルアセット一式で出すこと。
  部分マニフェスト禁止）。デプロイ時に index.html の MD5 を本番と突合すること。

## 8. パッケージ
- meijo-native-first-20261227.zip（本書・PUSH-BLOCK.txt・account-setup/ 同梱、node_modules 除外）
- 康裕の作業: なし（検証コード・承認のみ）。push は PUSH-BLOCK.txt の1行ブロック（MEIJO1 ALL SUCCESS が成功印）

## 9. アカウント側の進捗（2026-12-27 夜・ジュリアン実施）
- GitHub リポジトリ作成完了: https://github.com/yasuhiro0602/MEIJO （public、空、README等なし）。サインイン済みアカウントで作成、検証ステップ不要だった。
- Firebase 新規プロジェクト作成はブラウザ作業中。
- Firebase 作成完了 (2026-12-27 21:52-22:02 JST, a2023001): project meijo-no-mikata (number 547356489746, Spark, Analytics OFF), iOS app com.meijo.mikata + Web app 登録済み (web appId 1:547356489746:web:19de8357d1cc249ee400cb), Google provider ON, Apple provider ON (Team/Key/.p8 は未保存 = Apple側作業と合わせて後で保存), authorized domains に prod/preview 追加済み, Firestore asia-northeast1 production mode 作成済み (ルール未デプロイ). 実plist (CLIENT_ID/REVERSED_CLIENT_ID 入り最新版) を account-setup/GoogleService-Info.plist に保管。

## 10. 実 plist / 実 config 統合（2026-12-27 夜・v2 パッケージ）
作業スクリプト: `work/integrate_firebase.py`（plist から値を読み、画面・ログに API キーを出さない）。

### 10.1 ネイティブ統合（native/ と repo/native/ の両ツリーに同一適用）
- 実 `GoogleService-Info.plist` を `ios/App/App/GoogleService-Info.plist` に配置。
  配置コピーは保管原本（account-setup/GoogleService-Info.plist）と **MD5 一致**（5115eaea…）。
  `GoogleService-Info.plist.PLACEHOLDER.txt` は両ツリーから削除済み。
  grep 検証: 配置 plist 内の REPLACE-ME は 0 件。
- Info.plist に CFBundleURLTypes を追加（明治パターン: CFBundleTypeRole=Editor、
  CFBundleURLSchemes = plist の REVERSED_CLIENT_ID `com.googleusercontent.apps.547356489746-lb34faklfls36ul02e10njb15dguk5m7`）。
  plistlib でパース検証済み（スキーム一致）。
- pbxproj に GoogleService-Info.plist を登録（明治パターン4か所: PBXBuildFile /
  PBXFileReference / App グループ children / Resources ビルドフェーズ。
  fileRef B7C100012E5A000100000A01、buildFile B7C100012E5A000100000A02）。
  grep 件数: 両ツリーとも 4 件。

### 10.2 Web 実 config 統合
- 対象: web/index.html・web/firebase-config.js・repo/index.html・repo/firebase-config.js・
  両 native の www/index.html と ios/App/App/public/index.html（全6コピーの index が同一 MD5 で更新）。
- 実値: projectId `meijo-no-mikata` / authDomain `meijo-no-mikata.firebaseapp.com` /
  storageBucket `meijo-no-mikata.firebasestorage.app`（plist 値）/
  messagingSenderId `547356489746`（plist GCM_SENDER_ID）/
  appId `1:547356489746:web:19de8357d1cc249ee400cb`（Web アプリ）/ apiKey は plist の実値（本ログには書かない）。
- プレースホルダ3種（MEIJO_FIREBASE_NOT_CONFIGURED / MEIJO_SENDER_ID_NOT_CONFIGURED /
  MEIJO_APP_ID_NOT_CONFIGURED）は出荷コードから **残留ゼロ** を grep で確認。
- 初期化ガードは「apiKey が空の場合のみ止める」形に変更（`if (!firebaseConfig.apiKey)`、
  catch 側の表示分岐も同条件）。config がある通常経路はそのまま初期化される。
- firestore.rules のヘッダ注記を「プロジェクト作成済み・ルール未デプロイ」に更新（本文無変更）。

### 10.3 Identity Toolkit プローブ（work/probe_identity_toolkit.py、accounts:lookup＋不正トークン）
全オリジンで「リファラ受理」（HTTP 400 INVALID_ID_TOKEN = キー制限ゲート通過後に落ちる想定どおりの応答）:
- capacitor://localhost → 400 ACCEPTED
- https://localhost → 400 ACCEPTED
- http://localhost → 400 ACCEPTED
- https://meijo-no-mikata.sophianlife.workers.dev → 400 ACCEPTED
- https://meijo-no-mikata-preview.sophianlife.workers.dev → 400 ACCEPTED
→ リファラ起因のブロッカーは無し。API キーのローテーションはしていない。

### 10.4 再検証（全て実測）
- 監査 `audit_native_vs_sophia.py repo/native`: **「OK: 上智の確定値と一致」exit 0（hard 差分ゼロ・WARN なし）**。
  参考: トップ側 native/ 単体では workflow 探索先の関係で WARN 1件（workflow yml が native/ にも親にも見つからない）
  が出るが hard 差分はゼロ（.github は repo ルートにあるためで、判定対象は repo/native が正）。
- `check-native-prereqs.sh`: repo/native・native の両ツリーで **OK（exit 0）**。v1 の意図した FAIL ゲートは解消。
- `verify_web.py`: 全14項目 true（config_guard を実値前提の config_real に差し替え済み）。
  JS 構文 ALL PASS、courses-light 6,646・rich 合計 6,646・教室 5,511（v1 と不変）。

### 10.5 残ブロッカー（すべて親エージェントのブラウザ作業。康裕の作業は検証コード・承認のみ）
1. Firestore ルール公開: 貼付用ファイル `account-setup/firestore-rules-paste.txt`
   （= repo ルート firestore.rules と同一、13,036 B）をコンソールへ全文貼って公開。
2. Firestore 初期ドキュメント `announce/appVersion` = { latest: 1, min: 0 }（number 型）を作成。
   仕様は `account-setup/announce-appVersion.md`（ルール公開と同一パスで実施できる形に用意済み）。
3. Authentication の Apple プロバイダに Team ID / Key ID / .p8 を保存（有効化だけでは不足・B7）。
   Apple 側で App ID を作った後に値が揃う。
4. Apple: App ID `com.meijo.mikata`（Sign in with Apple）/ プロファイル `Meijo Mikata App Store` /
   ASC アプリ「名城生のミカタ」(SKU meijo-mikata) 作成 → 作成後に Web の UPD_STORE_URL へ App Store ID を反映。
5. GitHub Secrets 7点登録: 共有資産の実在パスは `secrets-kit/README.md` に一覧化
   （共有 distribution.p12 と AuthKey_2666M3D6A3.p8 は明治・大妻・神奈川の各 secrets-kit に実在。
   .p8 の中身は開いていない。Meijo プロファイルだけ新規作成待ち。秘密ファイルは zip に入れていない）。
6. その後: PUSH-BLOCK.txt（v2）で push → workflow は新規 Run（Re-run 禁止）→ TestFlight。
   **ログイン（Google＋Apple）は実機確認まで未検証**（机上・プローブ証拠のみ）。

### 10.6 パッケージ v2
- **現行: `meijo-native-first-20261227-v2.zip`**（repo/ の内容そのまま、MD5 は §10.7 に記録）
- **旧 `meijo-native-first-20261227.zip`（v1 / MEIJO1）は do-not-use**（plist 未配置・config プレースホルダのまま）。
- PUSH-BLOCK.txt は v2 用に更新済み（ファイル名 v2、commit master2、成功マーカー MEIJO2 ALL SUCCESS、
  remote は作成済みの https://github.com/yasuhiro0602/MEIJO.git）。
- Web 本番デプロイ判断は v1 の §7 のまま: 実 config が入ったので、ルール公開＋announce 作成と
  同時にフルアセットで出すのが安全（部分マニフェスト禁止）。デプロイ自体は未実施。

### 10.7 v2 検証値
- ファイル: `~/workspace/meijo-no-mikata/meijo-native-first-20261227-v2.zip`
- **MD5: 9e9ecb783c1f1e22d2d752d7a3456024** / サイズ: 6,456,414 B / エントリ数: 122（unzip -l、ディレクトリ含む）
- zip を展開したコピーで再検証済み: check-native-prereqs OK、
  audit_native_vs_sophia「OK: 上智の確定値と一致」、
  zip 内 index.html に NOT_CONFIGURED 残留 0・Web appId 実値あり、
  zip 内 GoogleService-Info.plist はパース可（PROJECT_ID/BUNDLE_ID/REVERSED_CLIENT_ID 一致）、
  PLACEHOLDER.txt は zip 内に無し、秘密ファイル（.p8/.p12/.mobileprovision）は zip 内に無し。
- zip 内の本書（repo/BUILD-LOG.md）はパッケージ作成直前の版で、本節の数値だけトップ側が新しい。
  （2026-12-27 v3 作業時にトップ側へ §11 を同期する際、本節が repo 側スタブで一時上書きされたため、
  v2 zip 実ファイルの MD5・サイズ・エントリ数を再実測して復元した。値は実ファイルと一致。）

## 11. Apple 側完了＋Secrets キット＋v3 パッケージ（2026-12-27 夜）
### 11.1 Apple 側（親エージェントがブラウザで実施・確認済み）
- App ID `com.meijo.mikata` 登録済み（HYUTA MIWA / Team 58RP7QNSTN、Sign In with Apple を primary で有効化）。
- プロファイル `Meijo Mikata App Store` 作成済み（他大学と同一の Apple Distribution 証明書・HYUTA MIWA・2027-12-14 期限）。
  実ファイルを `account-setup/Meijo_Mikata_App_Store.mobileprovision` に保管。
- App Store Connect アプリ「名城生のミカタ」作成済み: **Apple ID 6852742431** / SKU meijo-mikata /
  日本語 / Full Access / 状態 Prepare for Submission。

### 11.2 UPD_STORE_URL 設定
- 形式は大妻・神奈川の実績形に一致: `UPD_STORE_URL = "https://apps.apple.com/app/id6852742431"`
  （旧プレースホルダ `https://apps.apple.com/jp/` から差し替え、案内コメントも設定済みに更新）。
- 対象は出荷6コピー全部（web/index.html・repo/index.html・両 native の www/index.html と
  ios/App/App/public/index.html）。差し替え後の index.html は全コピー同一 MD5 `63d67a366a0bbe56151dbf2b63012030`。
- `verify_web.py` に store_url チェックを追加し再実行: **全15項目 true**（JS 構文 ALL PASS、
  courses-light 6,646・rich 合計 6,646・教室 5,511 は不変）。

### 11.3 Secrets キット組み立て（トップ側 `secrets-kit/`・リポジトリには入れない）
- 実ファイル3点をファイルコピーのみで集約（中身は開いていない。コピー元と MD5 一致を確認）:
  `Meijo_Mikata_App_Store.mobileprovision`（名城新規）/ `distribution.p12`（共有）/
  `AuthKey_2666M3D6A3.p8`（共有・Key ID 2666M3D6A3）。
- プロファイルの公開 plist 部分のみ検証（秘密の抜き出しではない）: Name = "Meijo Mikata App Store" /
  application-identifier = `58RP7QNSTN.com.meijo.mikata` / AppIDName = "Meijo Mikata" /
  TeamName = HYUTA MIWA / ExpirationDate = 2027-12-14 19:13 UTC（= **2027-12-15 JST**・親報告と一致）/
  get-task-allow = false・ProvisionedDevices 無し（App Store 配布用として正）。
- `meijo-secrets-kit.zip` を作成（上記3ファイル＋README の exactly 4 エントリ、
  MD5 `3f8cfacd9589165cc6686672127136bd`）。**パッケージ zip 側には秘密ファイルを一切含めない**（§11.7 で再検証）。

### 11.4 SECRETS-FORMULA.txt（Secrets 登録の1行式）
- P12_PASSWORD / ASC_ISSUER_ID（と KEYCHAIN_PASSWORD）の実値は、このマシン上の
  `~/workspace/otsuma-no-mikata/secrets-kit/register-secrets.ps1` と
  `~/workspace/kanagawa-app/secrets-kit/register-secrets.ps1` に記録されており、**両者の値が一致**することを確認した。
  値は本ログ・チャットには書かない（所在のみ）。
- `SECRETS-FORMULA.txt` は、その記録ファイルから値を機械抽出して生成した1行式
  （fail-fast、gh auth チェック付き、ファイル系3点はキット内ファイルから直接 base64 化、
  成功印 `MEIJO SECRETS ALL DONE`）。プレースホルダは無し = 親／康裕が追加で用意する値は無い。
  キット zip を展開したフォルダで1回貼るだけで7点すべて登録される。

### 11.5 PUSH-BLOCK v3
- PUSH-BLOCK.txt（トップ・repo 両方）を v3 用に更新: ファイル名 v3、commit master3、
  成功マーカー `MEIJO3 ALL SUCCESS`、remote は作成済み https://github.com/yasuhiro0602/MEIJO.git（不変）。

### 11.6 パッケージ v3
- **現行: `meijo-native-first-20261227-v3.zip`**（repo/ の内容そのまま。MD5・サイズ・エントリ数は §11.8 に記録）
- **旧 v2（MEIJO2）・v1（MEIJO1）は do-not-use**（v2 は UPD_STORE_URL がプレースホルダのまま）。
- v3 ツリー（repo/native）再検証: `audit_native_vs_sophia.py` = **「OK: 上智の確定値と一致」exit 0**、
  `check-native-prereqs.sh` = **OK（exit 0）**。

### 11.7 v3 後の残ステップ（すべて名城チャット／親側で進行）
1. Firestore ルール公開＋`announce/appVersion` { latest: 1, min: 0 } 作成 — 親のブラウザで実施中
   （貼付用は `account-setup/firestore-rules-paste.txt` / 仕様は `account-setup/announce-appVersion.md`）。
2. Firebase Authentication の Apple プロバイダへ Team ID / Key ID / .p8 を保存 —
   **オーナーのみの秘密ステップとして未了**（有効化だけでは不足・チェックリスト B7）。
3. push: PUSH-BLOCK.txt（v3）を貼る → `MEIJO3 ALL SUCCESS` が成功印。
4. Secrets: キット zip 展開フォルダで SECRETS-FORMULA.txt の1行式を貼る → `MEIJO SECRETS ALL DONE` が成功印。
5. workflow は新規 Run（Re-run 禁止）→ TestFlight 配信。
6. **実機で Google＋Apple ログイン確認までログインは未検証**（机上・プローブ証拠のみ）。
7. Web 本番デプロイは未実施のまま（ルール公開＋announce 作成と同時にフルアセットで出す判断・§7/§10.6）。

### 11.8 v3 検証値（トップ側のみに記録。zip 内の本書は §11.7 まで）
- ファイル: `~/workspace/meijo-no-mikata/meijo-native-first-20261227-v3.zip`
- **MD5: d8f6e7ac936646864609c492087dc659** / サイズ: 6,458,195 B / エントリ数: 122（unzip -l、ディレクトリ含む）
- zip を展開したコピーで再検証済み: check-native-prereqs OK、
  audit_native_vs_sophia「OK: 上智の確定値と一致」（パス指定を `./native` 形で実行。
  素の相対指定だと workflow 探索先の関係で WARN が出るが hard 差分ゼロ・exit 0 は同一）、
  zip 内 index.html の MD5 = `63d67a366a0bbe56151dbf2b63012030`（UPD_STORE_URL 実値・NOT_CONFIGURED 残留 0）、
  秘密ファイル（.p8/.p12/.mobileprovision）と PLACEHOLDER.txt は zip 内に無し。
- 併せて交付: `meijo-secrets-kit.zip`（MD5 `3f8cfacd9589165cc6686672127136bd`・4エントリ）、
  `SECRETS-FORMULA.txt`（1行式）、`PUSH-BLOCK.txt`（v3 版）。

## 12. 訂正・確定 (2026-12-27 22:13)
- §11 の残ステップ1 (ルール公開+announce) は完了済みに訂正: ルール公開 22:09 JST 確認、announce/appVersion {latest:1,min:0} 作成確認済み。
- 現行パッケージは v3 のみ (v2・v1 は do-not-use)。

## 13. Web 本番＋プレビュー デプロイ完了（2026-12-27 22:15–22:16 JST・実測）
§7／§10.6／§11.7-7 で保留していた Web デプロイを実施した。保留条件（Firebase 実値＋ルール公開＋announce）は §12 で充足済み。

### 13.1 デプロイ方式（兄弟大学の確立ルート）
- スクリプト: `deploy_meijo.py`（白百合 `deploy_shirayuri.py`／明治パターンを名城用に適合）。
  Cloudflare Workers Assets API: assets-upload-session → assets/upload → POST versions
  （設定は現行ライブ版の script_runtime から読取・再利用）→ POST deployments 100% → workers.dev subdomain 有効化。
- アカウント: Hyuhyu（abf2216f…、workers.dev サブドメイン sophianlife）。トークンは connector 経由（値は記録しない）。
- マニフェストは **フルアセット 19ファイル**（部分マニフェスト無し）。deploy-src は `work/deploy-src/`
  （repo ルートの Web 一式から組立: index / courses-light / rich-1〜4 / deferred-i18n / deferred-regplan /
  plan-meta / firebase-config.js / manifest / splash.jpg / map-info.png / icons 180・192・512 / terms / privacy / version.json）。
- 安全装置: 実行前に throwaway セッションで認証プローブ（401/403/429 なら無変更で停止）。
  index の MD5 が v3 パッケージ値と一致しない場合・禁止文字列（mj-firebase-off / __mjFirebaseOff /
  MEIJO_FIREBASE_NOT_CONFIGURED）を含む場合はスクリプトがデプロイ前に abort する。

### 13.2 プレビュー（meijo-no-mikata-preview）
- デプロイ時刻: 2026-12-27 22:15:08 JST（deployment 789c8ab8-0a0d-498b-a2ff-81ab4c2d54c9）
- 新バージョン: **8b86bba8-867e-477c-a969-322079fa7025**（version #7）@100%
- 検証: GET / 200・index MD5 = v3 と一致。下記 13.4 の全アセットが 200＋MD5 一致（初回パスで全通過）。

### 13.3 本番（meijo-no-mikata）
- デプロイ時刻: 2026-12-27 22:16:05 JST（deployment 5b8cab02-52ce-4ec4-8607-0390a4f06dfb）
- 新バージョン: **bd217a43-2b83-4e7f-973b-885e8be38ad8** @100%
- 検証（全てライブ実測）:
  - GET / 200、index MD5 `63d67a366a0bbe56151dbf2b63012030` = v3 パッケージ index と一致。
  - ライブ index に **mj-firebase-off / __mjFirebaseOff は無し**、実 Firebase config
    （projectId `meijo-no-mikata`・firebaseConfig）を含むことをマーカー検査で確認。
  - ライブ `/firebase-config.js` は 200 で `projectId: "meijo-no-mikata"` を含む（MD5 もローカルと一致）。
  - ライブ `/courses-light.js` を取得して件数実測: **6,646件**（教室あり 5,511件）= ローカルと一致。
  - 全アセット 200＋MD5 一致（13.4）。本番の初回アセット検査で courses-rich-1.js が1回だけ
    MD5 不一致（伝播途中）→ 6秒後の再検査で一致。以後の検査は全通過。

### 13.4 アセット別ステータス（preview・prod 共通: 全て GET 200 ＋ MD5 一致）
| パス | サイズ | MD5 |
|---|---|---|
| /index.html | 1,724,555 B | 63d67a366a0bbe56151dbf2b63012030 |
| /firebase-config.js | 573 B | 442dcdfa9fd670b0e4f8b1cec6300b3a |
| /courses-light.js | 5,112,446 B | b6023de354174accd6214e90c3b255ec |
| /courses-rich-1.js | 2,068,854 B | ef9222d6afacd772fdb681d63cff3c47 |
| /courses-rich-2.js | 1,939,659 B | 3be50cde22bc1b65ca1a12d6c6ff8f6b |
| /courses-rich-3.js | 2,055,497 B | 65c7205ede2f364de169725847a298e8 |
| /courses-rich-4.js | 2,002,808 B | 6676cd4936bfeecb6b1cd216ca9f0d2f |
| /deferred-i18n.js | 1,246,923 B | 5a4878765270db5c5e4acf08e6e301c4 |
| /deferred-regplan.js | 2,787,655 B | e6b0f3d48a74a11b17c309539fd1ceef |
| /plan-meta.js | 24 B | 4bd57f680d64b12037854ada8d677183 |
| /manifest.webmanifest | 486 B | efffdab69ba188dbe237d8f5aec6cb06 |
| /splash.jpg | 33,305 B | ec88269dfa717fbe6f5b73c341b43eaa |
| /map-info.png | 36,235 B | dc54a3797ca8ec96c228ec3ce6cc3b35 |
| /version.json | 42 B | 0e4725ffbaab38554606042e1f2bd394 |
| /icons/icon-180.png | 2,472 B | 424ac4948c9efb5ddfdbc79fd25991e6 |
| /icons/icon-192.png | 2,622 B | 92ee80585451041e64ffbb5ef57b6251 |
| /icons/icon-512.png | 7,311 B | 33e652683abc3ff808ac26c0fb6e2cef |
| /privacy.html | 4,261 B | de69e7c9a8c1f17d3da56fc8e6e9df22（リダイレクト追従で取得） |
| /terms.html | 18,173 B | 4162d059e917190796e2666c40ab0709（リダイレクト追従で取得） |

### 13.5 ロールバック情報
- ロールバックは手動（自動では行わない）: 旧バージョンを 100% で再デプロイする。
  - 本番の旧バージョン: **61c1fbeb-7592-461b-ac76-e4b7a5eb38d9**（2026-12-27 22:01 JST デプロイの firebase-off 版。
    §1 計測時（12:45 JST）の本番 index とは別物で、本番は本デプロイ前に一度更新されていた。
    その実物コピーを `prod-src/index-prev-prod-20261227.html`（MD5 e91d5fe3d4b585a8d6e1e116e0d65cd9、1,719,317 B）に保管）
  - プレビューの旧バージョン: **06b70206-60bf-4261-82af-5a353252b334**（2026-12-20 デプロイ。
    index 実物は `prod-src/index.html` = `prod-src/index-prev-preview-20261227.html`（MD5 95fbe6446864a27e254d7736fdac9e5d、1,587,185 B）に保管）
- 注意: ログイン（Google＋Apple）は本デプロイで Web 上は可能になったが、**実機・実ブラウザでの
  ログイン確認までは未検証**（机上・ライブ配信の証拠のみ）。

## 13. pushブロックに run まで含める形へ変更 (2026-12-28 康裕指示)
- 康裕の指示 (2026-12-28 20:41): 「これから、runまではうってるコードにしてよ」— 今後は push 用ブロックに `gh workflow run ios-release.yml` まで含める (PUSH-BLOCK.txt を更新済み、成功印は "MEIJO3 ALL SUCCESS + RUN STARTED")。
- 名城の今回分は push 済み (main 84589002, 2026-12-28 20:40 JST) のため、この改訂ブロックの再貼り付けは不要。run はブラウザ側で実施中。

## 14. Secrets キット改訂 (2026-12-28)
- 2026-12-28 20:43 JST の GitHub UI 確認で、yasuhiro0602/MEIJO の Secrets は 0 件だった（康裕は push ブロックのみ実行、SECRETS-FORMULA.txt の貼り付けは未実施）。このため workflow は実行できない状態だった。
- 対応: キットを大妻・神奈川と同型の入力なしスクリプト方式に改訂。secrets-kit/register-secrets.ps1 を新規作成（大妻テンプレートから生成、対象 repo = yasuhiro0602/MEIJO、プロファイル名 = Meijo_Mikata_App_Store.mobileprovision、成功印 "MEIJO SECRETS ALL DONE"、gh auth チェック付き、Read-Host なし、失敗時は Secret 名を出して停止）。値系3点はテンプレート記録からファイル間コピーで引き継ぎ（値は本ログに書かない）。KEYCHAIN_PASSWORD は共有キットの既存慣例値を踏襲。旧 SECRETS-FORMULA.txt 方式は廃止。
- meijo-secrets-kit.zip 再構築: MD5 d4ca45ce358989912e56ef420c3723ae、5エントリ (distribution.p12 / AuthKey_2666M3D6A3.p8 / Meijo_Mikata_App_Store.mobileprovision / register-secrets.ps1 / README.md)。旧キット zip (3f8cfacd…) は do-not-use。
- 照合: workflow (repo/.github/workflows/ios-release.yml) が参照する secrets は7点 (ASC_API_KEY_BASE64 / ASC_ISSUER_ID / ASC_KEY_ID / BUILD_CERTIFICATE_BASE64 / BUILD_PROVISION_PROFILE_BASE64 / KEYCHAIN_PASSWORD / P12_PASSWORD) で、スクリプトの登録7点と完全一致。不一致なし。
- 構文確認: pwsh がこのマシンに無いため実行リントは未実施。手動確認で括弧・引用符の対応、関数定義と7点の呼び出し、fail-fast の exit 経路を確認済み（大妻の実働テンプレートと同構造）。
- 残: 康裕がキットを展開して register-secrets.ps1 を実行 → その後 workflow 新規 Run（push ブロック改訂版には gh workflow run を含む形に更新済み）。

## 15. 週目表示の学年暦対応＋カレンダー実日付の網羅確認 (2026-12-29)

康裕の全大学指示: 「すべての大学になげて、ただししっかりと学事歴を反映させること」
「とくに、この週から冬休みだけど、水曜まではとか授業はあったりするから要注意」／
追加指示: 「そこも直して」「しっかり学事歴みるんだよ」（学事暦が反映できておらず
「全部今日が11/17になっている」という指摘。芝浦では開発用シナリオ日が残っていた）。

### 15.1 週目表示の修正（curWeekFor 書き換え）
- 方式: 学期開始日を起点とする従来の7日ブロックを維持しつつ、各ブロックについて
  そのキャンパスの学年暦（__MJ_CALS）で授業日が1日でもある週だけを数えるよう変更。
  - 授業日判定（新 helper mjIsClassDayStr）: 暦に載る日は区分が "class" の日のみ授業日。
    載らない日は学期範囲内（__MJ_CAL_RANGES）の日曜以外を授業日とする（classify と同じ模型。
    祝日講義日は暦に class として載るため拾える）。
  - 丸ごと休業の週は数えない。休業が週途中から始まっても授業日が残る週は数える
    （例: 天白・ドーム前 後期ブロック12/24–30 は 12/24–26 が授業日のため数える）。
  - 学期終了後は最終の授業週で止まる（増えない）。開始前は 1。
  - 暦データが無いキャンパス（薬学部4〜6年次 yagoto_none 等）は従来の単純計算にフォールバック。
- 上限（新 helper curWeekCappedFor(c)）: 表示週数 = min(授業週, その科目の授業計画の回数)。
  回数は sessionItems(c).length（授業計画の kind="s" 項目数）。通年科目は annualRange で
  この学期分（to-from）に換算。計画未読込で回数不明（0）の場合は上限なし、1未満にはしない。
  適用箇所: 詳細の週ピル（授業計画見出し）、詳細の wkNow（今週判定）、curIdxFor、
  meetingsTotal のフォールバック（従来の min(…,16) も併用）。
- 机上ハーネス（work/week-harness.js）: 実際の index.html から __MJ_CALS /
  __MJ_CAL_RANGES と新関数を抽出し、Date を固定して実行。**18件全て PASS**。
  - tempaku_dome 後期: 2026-09-17→1、2026-12-22→14、2026-12-29→15（12/24–26授業日のため数える）、
    2027-01-05→16、2027-02-01→16（総授業週16で停止）。
    ※親の想定「1/5→15」とは異なるが、暦データ上 12/31–1/6 のブロックには 1/5（火曜⑭・最終授業日）
    という授業日が含まれるため、その週は授業週として数えるのが仕様どおり。総授業週は16。
    14回計画の科目ではピル表示は上限で 14 になる（ハーネスで確認済み）。
  - yagoto_1 後期: 2026-12-29→15、2027-01-05→16。八事1年は月曜始まりのため
    12/28–1/3 のブロックは全日 off で丸ごと休業週となり、実際にスキップされることを確認。
  - yagoto_23 後期: 2026-12-21→15（最終授業週）、2027-01-10→15（範囲終了後も不変）。
  - 前期 sanity: 2026-04-10→1。yagoto_none フォールバック=従来計算（12/29→15）。
  - capped: 14回計画で 1/5→14、12/29→14。計画不明→上限なし。通年（28回・秋分14）→14。
- 全コピー同期: repo / web / native/www / native/ios/App/App/public /
  repo/native/www / repo/native/ios/App/App/public / work/deploy-src の index.html が
  全て MD5 **8277ffc78e9f24ed4c3edaacb7a571ae** で一致。verify_web.py 全項目 true
  （JS構文・科目数 6,646 等は不変）。

### 15.2 固定日・シナリオ日の網羅 grep（追加指示1）
- 出荷ツリー全体（index.html + 全JS。i18n辞書・コメントは除外）を grep:
  日付リテラル代入、new Date("...")、Date.now 上書き、scenario / FIXED_TODAY /
  mockToday / debugDate 等の機構、URLパラメータ経由の日付指定、localStorage からの
  選択日復元 — **いずれも無し**。
- ヒットしたのは正規の学年暦データのみ（TERM_STARTS / __MJ_CALS / __MJ_CAL_RANGES /
  NO_CLASS_DATES / 祝日表 HOL）。"2026-11-17" のリテラルはコード内に無く、
  deferred-i18n.js の辞書文中に現れるだけ（日付機構とは無関係）。
- calSel は初期値 null → 初回描画で実今日が入り、以後はユーザーのタップでのみ変わる。
  Date.parse の使用は iCal フィード解析のみ（正規用途）。除去すべきものは無かった。

### 15.3 ヘッドレス実描画の確認（追加指示2）
- 実物: Chromium headless（playwright 同梱 chromium-headless-shell、TZ=Asia/Tokyo、
  実時計）で repo/ を HTTP 配信して読み込み、カレンダーシートを開いて DOM を採取。
  スクリプト work/cal-render-check.js、スクリーンショット work/cal-render-20261229.png。
- 結果（2026-12-29 11:27 JST 時点）:
  - 初期表示月: 「2026年 12月」= 今月 ✓（HTML 内の静的プレースホルダ「2026年 11月」は
    起動時 renderCal で実月に置き換わることを実描画で確認）
  - 今日セル（.today）= 2026-12-29、初期選択セル（.sel）= 2026-12-29 = 今日 ✓
  - 今日セルをタップした詳細: 「2026年12月29日（火） ― 窓口閉鎖期間（冬）（今日）」
    = 「（今日）」表示あり、分類も公式暦どおり冬季窓口閉鎖 ✓

### 15.4 __MJ_CALS と公式2026年度学年暦のスポット照合（追加指示3）
- 照合した公式資料（実物取得・2026-12-29）:
  - 名城大学公式「令和7・8年度名城大学カレンダー」 https://www.meijo-u.ac.jp/student_staff/pdf/calendar.pdf
  - 薬学部サイトの同カレンダー https://www-yaku.meijo-u.ac.jp/files/2026_meijoh_univ_yagoto_calendar.pdf
- 照合項目（キャンパスキー3種 × 学期開始/終了・冬季休業の開始/終了・大学祭・開学記念日・補講日）:
  - tempaku_dome: 前期 対面開始 4/10 ✓／前期対面終了 7/22 ✓／補講 7/23 ✓／前期試験 7/24〜 ✓／
    後期開始 9/14・対面開始 9/17 ✓／冬季窓口閉鎖 12/27〜1/4 ✓／後期最終 1/5（火曜⑭）✓／
    補講・遠隔 1/6〜8 ✓／後期試験 1/9〜23・予備 1/25 ✓／大学祭 準備10/29・祭10/30,31・片付け11/1 ✓／
    開学記念日 9/22 ✓ — 全て一致
  - yagoto_1: 前期開始 4/6 ✓／前期対面終了 7/15 ✓／後期開始 9/14 ✓／補講 12/19,26・1/6〜8 ✓／
    冬季 12/27〜1/4 ✓／対面終了 1/5 ✓／後期試験 1/12〜19 ✓／大学祭・開学記念日は全学と同一で一致 ✓
  - yagoto_23: 前期開始 4/6 ✓／前期対面終了 7/8 ✓／前期補講 7/2〜7,9 ✓／後期開始 9/14 ✓／
    補講 12/16〜23 ✓／対面終了 12/21 ✓／冬季窓口閉鎖の開始 12/28 ✓／後期試験 1/12〜19 ✓／
    大学祭・開学記念日 一致 ✓
- **ズレは無し。__MJ_CALS / __MJ_CAL_RANGES への修正は不要だった。**

### 15.5 Web デプロイ（v4）
- deploy_meijo.py の index MD5 定数と MESSAGE、OLD_VERSION_ID（ロールバック先）を現行に更新。
- プレビュー: 2026-12-29 デプロイ、version **066fa50c-eb76-458a-80b7-594732d04ba3**（#8）@100%、
  deployment 06137fa7-7ac4-458d-96db-7c2c0330f0e4。全19アセット 200＋MD5一致。
  ロールバック先: 8b86bba8-867e-477c-a969-322079fa7025。
- 本番: 2026-12-29 デプロイ、version **11857103-6212-43c0-980d-3ed6f4427db7**（#6）@100%、
  deployment a1d94f01-2313-4748-b426-a80c2edede39。全19アセット 200＋MD5一致。
  ロールバック先: bd217a43-2b83-4e7f-973b-885e8be38ad8。
- ライブ実測: 本番 index MD5 = 8277ffc78e9f24ed4c3edaacb7a571ae（新ソースと一致）、
  ライブ本文に curWeekCappedFor / mjIsClassDayStr を含むことを grep で確認。

### 15.6 パッケージ v4
- **現行: `meijo-update-20261229-v4.zip`**（repo/ の内容そのまま＝更新パッケージ）。
  MD5・サイズ・エントリ数はトップ側の本節末尾に記録（zip 内の本書には載せない、v3 の前例どおり）。
- **v3 zip（meijo-native-first-20261227-v3.zip）はコードとしては do-not-use**
  （週目表示が旧計算のまま）。ただし v3 のビルド自体は既に TestFlight 配信済みで有効。
- PUSH-BLOCK.txt（トップ・repo 両方）を v4 用に更新: 既存リポジトリへの更新形
  （新規フォルダに展開 → git init → fetch → reset --soft origin/main → commit → push →
  gh workflow run、成功印 `MEIJO4 ALL SUCCESS + RUN STARTED`）。
  git 部分はローカルの bare リモートで模擬実行し、削除ファイルの反映まで含めて
  リモートのツリーが zip のツリーと完全一致することを確認済み。
- ビルド run #1（v3）: GitHub API 実測で **2026-12-28 20:50 JST に success 完了**
  （run 52288939207）。初回ビルドは App Store Connect へ配信済み。
- **ログイン（Google＋Apple）は引き続き実機未検証**（机上・ライブ配信の証拠のみ）。
- v4 zip 実測: `~/workspace/meijo-no-mikata/meijo-update-20261229-v4.zip`
  **MD5: bee05d8a4c81adb5f11f7d3d3fa645a0** / サイズ: 6,468,246 B / エントリ数: 122（unzip -l、ディレクトリ含む）
- git 模擬の差分注記: リモートに載らないのは native/ios/.gitignore の生成物4点
  （App/App/public、capacitor.config.json、config.xml、capacitor-cordova-ios-plugins）のみで、
  v3 の実 push と同一挙動（CI が cap sync で再生成。run #1 成功で実証済み）。
## 16. キャンパス座標の確定（2026-12-29・康裕の全大学指示「マップが適当なのは座標が正確に取れていないから。キャンパスと座標を正確に合わせて」）

### 16.1 棚卸し（変更前・出荷ツリー全体を grep 実測）
- index.html（全7コピー同一 MD5 8277ffc7…）:
  - GEO_CAMPUS = 天白 (35.1356, 136.9761) r550
  - GEO_BLDGS = 天白 (35.1356, 136.9761) r650 / 八事 (35.1400, 136.9750) r550 / ナゴヤドーム前 (35.1845, 136.9465) r500
  - CAMPUS_FENCES = tenpaku r800 / yagoto r700 / dome r650（中心は GEO_BLDGS と同じ概略値）
  - MAP_GEO_BOX = {0..1}（ピン投影オフ。map-info.png は実地図ではなく案内プレースホルダ画像のため。コメント内の設計ボックスは旧中心基準だった）
- CampusFencePlugin.swift（native/ と repo/native/ の両コピー）: monitorGeometry() の最終フォールバックが
  **上智・四谷 (35.6847, 139.7323) r560 のハードコード**（フェンス未保存時のみ使用される値だが、他大学座標の残置）。
- ネイティブ設定・その他の JS ファイルに座標リテラルは無し（grep 実測）。
- 併せて見つけた欠陥:
  1. **geoDistanceM が未定義**: 呼び出し4か所（geoOnCampusAt / geoCertainlyInside）はあるのに定義が移植時に脱落。
     出荷コードでは geo 判定関数が実行時エラーになる状態だった（移植元の実働モジュールには定義あり）。
  2. map-info.png の alt 4か所が実物と違う説明（「天白キャンパス アクセシビリティマップ（大学公式マップの画像そのもの）」
     「八事キャンパス 公式キャンパスマップ（鳥瞰イラスト）」— 実物は「公式校舎配置図への導線は下のカードにあります」という案内画像）。
  3. マップ画面の注記に「位置情報出欠は3キャンパスの基準データが無く未対応です」という現状と違う文（フェンスは実装済み）。
  4. 八事ペインの建物ボタンが「1号館／2号館」（実在の建物名は新1号館・新2号館・新3号館・7号館）。
  5. TAB_BLDGS / TAB_FACS は空配列（天白の建物・設備リスト未投入。建物位置は公式PDFを正とする注記で
     正直に倒してあり、座標作業の今回対象外として不変更・記録のみ）。
  6. GEO_AUTO_LABEL が全キャンパス「天白で自動」表示（ラベル文言の問題で座標ではないため不変更・記録のみ）。

### 16.2 確定値と根拠
公式住所（名城大学公式サイト「キャンパス・施設紹介」https://www.meijo-u.ac.jp/about/campus/ で実物確認）:
- 天白: 〒468-8502 名古屋市天白区塩釜口一丁目501番地
- 八事: 〒468-8503 名古屋市天白区八事山150番地
- ナゴヤドーム前: 〒461-8534 名古屋市東区矢田南四丁目102番9

ジオコードは公式住所に対して2系統（国土地理院アドレス検索 API / 地図サービス map.geocode の FULL_ADDRESS 一致）で実施し、
補助に OpenStreetMap のキャンパス敷地ポリゴン実測を使った。

| キャンパス | 国土地理院 | 地図サービス | 採用中心 | 旧中心 | 旧→新の移動 |
|---|---|---|---|---|---|
| 天白 | (35.135921, 136.976532) | (35.135836, 136.976199) | (35.135879, 136.976365) = 2系統の中点 | (35.1356, 136.9761) | 39m |
| 八事 | (35.136852, 136.968323) | (35.136849, 136.968464) | (35.136850, 136.968393) = 中点 | (35.1400, 136.9750) | **695m** |
| ナゴヤドーム前 | 丁目代表点 (35.188564, 136.944626) のみ | (35.189393, 136.944069) 番地一致 | (35.189393, 136.944069) | (35.1845, 136.9465) | **587m** |

- 2系統の開き: 天白 32m / 八事 13m（実質一致）。ドーム前は国土地理院が番地まで落とせなかったため番地一致側を採用し、
  OSM の校舎ポリゴン（名城大学の建物ウェイ）中心 (35.189105, 136.944122) と 32m で一致することを裏取りとした。
- 旧八事座標は八事駅寄りの点でキャンパス敷地から約700m外れ、旧ドーム前座標も敷地から約590m南に外れていた。

### 16.3 半径の根拠（OSM 敷地ポリゴンを実測し、採用中心からの最大距離で決めた）
- 天白: 敷地ポリゴン（73点）の最大 306m → 判定 r400（余裕 94m）
- 八事: 敷地ポリゴン（14点）の最大 127m → 判定 r250。天白中心との距離 733m > 400+250 で判定円同士は重ならない
- ナゴヤドーム前: 校舎ウェイの全点が中心から 126m 以内 → 判定 r250
- GEO_CAMPUS（天白）の radiusM は GEO_BLDGS 天白と不揃いだった 550/650 を 400 に統一
- CAMPUS_FENCES は従来パターン（判定 +150m）: tenpaku 550 / yagoto 400 / dome 400
  （フェンスは起動トリガー用で判定円より広いのは仕様どおり）
- Swift フォールバックは天白中心 (35.135879, 136.976365) + フェンス半径 550 に置換

### 16.4 変更内容（index は全7コピー同期し新 MD5 0c365e940fe0d68418202d5066795e5b で一致）
- GEO_CAMPUS / GEO_BLDGS / CAMPUS_FENCES を確定値へ（コメントも確定根拠に書き換え）
- geoDistanceM を移植元の定義（ハバーサイン）どおりに復旧
- Swift monitorGeometry フォールバックを名城・天白へ置換（両コピー）
- map-info.png の alt 4か所を実物どおりの説明（「キャンパスマップ（公式校舎配置図への案内画像）」）に修正
- マップ注記の「基準データが無く未対応」を「公式住所から確定した値を使っています（2026-12-29 照合）」に修正
- 八事ボタン表記を新1号館／新2号館に修正（新3号館・7号館のボタン追加はしていない＝押せる建物は増やしていない）
- MAP_GEO_BOX は 0..1（オフ）のまま。コメント内の設計ボックスだけ新中心基準
  （lat 35.130379–35.141379 / lon 136.970365–136.982365、半径400m判定円が収まる大きさ）に更新
- verify_web.py の geo_meijo チェックを新値アサーションに更新

### 16.5 机上検証
- verify_web.py: 全15項目 true（JS 構文 ALL PASS、科目 6,646・rich 合計 6,646・教室 5,511 は不変）
- audit_native_vs_sophia.py（repo/native）: **hard 差分ゼロ・exit 0**。WARN 1件 = CampusFencePlugin.swift が
  上智と10行差分（フォールバック座標・半径3行＋説明コメント4行。名城の中心である以上、上智の四谷座標と
  一致する方が誤りなので意図した差分）
- check-native-prereqs.sh: OK（exit 0）
- ヘッドレス実描画（work/geo-check.js、Chromium headless で repo/ を実配信し、出荷 index から抽出した
  実コードをページエンジンで評価）: **13/13 PASS** —
  3キャンパス中心・天白敷地ポリゴン南西隅・八事敷地ポリゴン北西隅・ドーム前校舎中心は内側 true、
  旧八事点・旧ドーム前点・名古屋駅・四谷（東京）は false（旧八事点は従来 true になっていた場所で false が正しい）、
  粗測位 verdict は天白中心 acc300m → true、八事中心 acc300m → null（不明）。
  マップ画面を実際に開き、注記の新文と img alt 2件が新値であることを DOM で確認。
  スクリーンショット: work/geo-render-20261229.png

### 16.6 Web デプロイ（v5）
- プレビュー: 2026-12-29 デプロイ、version **1fa173dc-1be3-4114-9658-81433b718754**（#9）@100%、
  deployment be5a8906-1958-4c4e-a92b-36c1af3efac8。全19アセット 200＋MD5一致。
  ロールバック先: 066fa50c-eb76-458a-80b7-594732d04ba3。
- 本番: 2026-12-29 デプロイ、version **ce85da96-2d63-4a2a-9184-84aa351a7628** @100%。
  全19アセット 200＋MD5一致。ライブ index MD5 = 0c365e940fe0d68418202d5066795e5b、
  本番本文に新座標（35.136850 / 35.189393, 136.944069）を含むことを curl+grep でも確認。
  ロールバック先: 11857103-6212-43c0-980d-3ed6f4427db7。

### 16.7 パッケージ v5
- **現行: `meijo-update-20261229-v5.zip`**（repo/ の内容そのまま＝更新パッケージ。
  MD5・サイズ・エントリ数はトップ側の本節末尾に記録、v3 の前例どおり）
- **v4 zip（meijo-update-20261229-v4.zip）は push 前に v5 へ差し替えたため do-not-use**
  （v4 の内容＋本節の座標修正が v5。康裕が push するのは v5 のみ。v3 ビルド自体は TestFlight 配信済みで有効）
- PUSH-BLOCK.txt（トップ・repo 両方）を v5 用に更新: 既存リポジトリへの更新形
  （成功印 `MEIJO5 ALL SUCCESS + RUN STARTED`、commit master5）。
- git 部分はローカルの bare リモートで模擬実行済み: v3 ツリーで seed したリモートへ
  v5 の手順（展開 → init → fetch → reset --soft origin/main → commit → push）が成功し、
  リモートのツリーと zip のツリーの差分は native/ios/.gitignore の生成物4グループ
  8ファイル（App/App/public 配下3点、capacitor.config.json、config.xml、
  capacitor-cordova-ios-plugins 配下3点）のみ
  ＝ v3/v4 の実績と同一挙動（CI が cap sync で再生成。run #1 成功で実証済み）。
- **ログイン（Google＋Apple）と位置情報による出席判定は引き続き実機未検証**
  （机上・ライブ配信・ヘッドレス描画の証拠のみ）。
- v5 zip 実測: `~/workspace/meijo-no-mikata/meijo-update-20261229-v5.zip`
  **MD5: e307fc60e4447cf7907f7895f89f0f7c** / サイズ: 6,473,412 B / エントリ数: 122（unzip -l、ディレクトリ含む）
- zip を展開したコピーで再検証済み: index.html MD5 = 0c365e940fe0d68418202d5066795e5b（全コピーと一致）、
  audit_native_vs_sophia「OK: hard な食い違いなし」（WARN は §16.5 の意図した Swift 差分のみ）、
  check-native-prereqs OK、旧座標（35.6847 / 139.7323 / 35.1400 / 35.1845）の残留 0。

## 17. カレンダー連携カードの撤去（2026-12-29・康裕の指示「未確認って何、しっかり調査して」）

### 17.1 調査結論（要約・再調査不要の確定事実）
- 名城の LMS は **WebClass**（日本データパシフィック製）。課題・締切は WebClass の中にある
  （名城大学情報センター「情報センター利用ガイド2026」3-7 が公式根拠）。
- **WebClass という製品自体にカレンダー／iCal エクスポート機能が無い**（ベンダー公式
  「WebClass 主な機能のご紹介」Ver.11.14.0 の機能構成はタイムライン／配布資料／レポート課題／
  成績管理／メッセージ／お知らせ／出席管理のみでカレンダーの章が無く、"iCal" は 0 件。
  ベンダーの連携紹介ページが挙げる連携先にもカレンダー／iCal 連携は無い）。
- 名城の統合ポータル／学務システムにもフィード発行機能は無い（学生ガイドブック全学共通事項
  Ⅵ．学務システムの機能全列挙に記載なし。"iCal" "エクスポート" は 0 件。学務の
  「スケジュール登録」は学内での個人予定登録であり、WebClass の課題締切は含まれない）。
- → 名城は「連携のない大学」。康裕の既定方針（連携先が無い大学では連携カード自体を
  出さない）に従い、課題タブのカレンダー連携カードを撤去した。
- 留保: 名城の WebClass 利用マニュアル本体は SSO ログイン後の学内公開のみで学外から
  実物を開けなかった。ただし結論は ①ベンダー製品仕様（機能の不存在）②名城公式ガイド
  2種の機能全列挙（記載なし）の独立した2系統で裏付けられており、大学独自カスタマイズで
  iCal 発行だけを追加した形跡は公開情報のどこにも無い。

### 17.2 §3 記述の訂正
- §3 の「iCal 連携は名城に発行経路の確認が無いため未追加（課題タブは既存の手入力経路のまま）」
  という記述は**実物と食い違っていた**。実際には上智系譜の移植時に、カード本体
  （旧 index.html 5282–5309 行）と取込 JS 一式（同 15752–16011 行）が「未確認」文案付きで
  入っており、入力欄の例示 URL `https://www.meijo-u.ac.jp/student_staff/calendar/export_execute.php?…`
  は実在しない偽プレースホルダ（上智系譜のドメイン差し替え）だった。本節で撤去し、記述を訂正する。

### 17.3 撤去範囲（index.html・全コピー共通）
- HTML: 課題タブの `.ical-card` 一式（見出し「カレンダー連携（名城での取得方法は未確認）」・
  説明文・「公式学生ページでURLを取得する」ボタン・URL 入力欄・保存／連携解除ボタン・
  手順 details）を全て削除。偽プレースホルダ URL も完全除去。
- CSS: `<style id="ical-style">` からカード用ルールを全て削除。既存ユーザーの端末に残る
  連携由来の課題（src:"ical"）の「連携」バッジ表示に必要な `.tk2-ical-badge` のみ残置
  （理由は 17.4 の既存データの扱い参照）。
- JS: 取込エンジン一式（ICAL_LS_KEY／設定の保存・読込／CapacitorHttp・fetch 取得／
  VEVENT・RRULE 解析／科目名突合／icalApplyEvents／自動更新／UI 同期／イベント配線 IIFE）を
  全て削除し、課題タブ表示時の `icalOnTaskViewOpen()` 呼び出しも除去した。
  デッドコードとして残す選択肢もあったが、外部 URL を fetch するエンジンを「無効化したつもり」
  で残す事故を防ぐため全削除を選択した。
- 他要素への不干渉: 課題タブの他要素（締切リマインド、手入力の課題追加・編集・履歴）と
  他大学の iCal 機能には一切触れていない。差分は名城の連携カード周辺のみ（−16,603 chars）。

### 17.4 既存データ（取込済み iCal 課題）の扱い
- 連携で取り込んだ課題（src:"ical"）は、エンジン撤去後は**通常の静的な課題として保持**される。
  描画は renderTasks の汎用経路（src:"ical" のバッジ分岐は条件表示のみで ical 関数を呼ばない）、
  削除は deleteTaskById（src を見ない汎用削除）、完了切替・編集も汎用経路のため、
  連携 UI が無くても表示・削除・編集は従来どおり可能で、データが壊れる経路は無い（机上確認）。
- localStorage の `mikata-ical-v1`（連携 URL の設定）は二度と読み込まれない無害な残置
  （端末内に留まるだけで送信もされない）。自動更新も止まるため、取り込み済み課題は
  最終取得時点の内容で固定される（鮮度が止まる点だけが実質的な変化）。

### 17.5 範囲外として触らなかったもの（記録）
- 課題タブ内の「公式学生ページ」リンクカードの注記「（アプリでは未確認です）」は、
  連携カードではなく外部リンクカード側の文言のため今回の撤去対象外とした（親判断待ち）。
- その他の「未確認」文字列（シラバス詳細リンクの「実地未確認」注記、卒業要件データ内の
  「未確認」、照合ラベル「照合：未確認」、位置許可の状態表示）はいずれもカレンダー連携と
  無関係のため不変更。
- prod-src/index.html は §15／§16 の同期対象外の旧スナップショット（デプロイ・出荷に
  不使用）のため不変更（カードは残っているが実物には出ない）。

### 17.6 机上検証
- 全7コピー（repo / web / native/www / native/ios/App/App/public / repo/native/www /
  repo/native/ios/App/App/public / work/deploy-src）の index.html が新 MD5
  **825c153d9069af180acd88792384a976** で一致。
- verify_web.py: 全15項目 true、JS 構文 ALL PASS、科目 6,646・rich 合計 6,646・教室 5,511 は不変。
- ヘッドレス実描画（work/ical-removal-check.js、Chromium headless で repo/ を実配信し
  課題タブを開いて DOM を採取）: **PASS** — #ical-card / #ical-toggle / #ical-url 要素なし、
  #task-list と締切リマインドカード（#trem-card）は存在、実行時例外 0 件（ical 言及 0）、
  本文に iCal 系の「未確認」文案と export_execute の文字列なし。
  証跡スクリーンショット: work/ical-removal-taskview-20261229.png（時間割画面が正常描画）。

### 17.7 Web デプロイ（v6）
- deploy_meijo.py の MESSAGE／OLD_VERSION_ID／index MD5 定数を v6 に更新し、FORBIDDEN に
  再混入防止マーカー（「名城での取得方法は未確認」／export_execute／ical-toggle／ical-card）を追加。
- プレビュー: 2026-12-29 デプロイ、version **b1c3b1ef-043b-43bc-9fbe-6c52dc88012b** @100%。
  全19アセット 200＋MD5一致。ロールバック先: 1fa173dc-1be3-4114-9658-81433b718754。
- 本番: 2026-12-29 デプロイ、version **2be87d2d-487c-478a-87bf-678a692eec61** @100%。
  全19アセット 200＋MD5一致。ロールバック先: ce85da96-2d63-4a2a-9184-84aa351a7628。
- ライブ実測: 本番・プレビューとも index MD5 = 825c153d9069af180acd88792384a976。
  ライブ本文で ical-card / ical-toggle / export_execute /「名城での取得方法は未確認」/
  「取得手順は未確認」が全て 0 件であることを curl+grep で別途確認済み。

### 17.8 パッケージ v6
- **現行: `meijo-update-20261229-v6.zip`**（repo/ の内容そのまま＝ v5 の内容＋本節の撤去。
  MD5・サイズ・エントリ数はトップ側の本節末尾に記録、従来どおり）。
- **v5 zip（meijo-update-20261229-v5.zip）は push 前に v6 へ差し替えたため do-not-use**
  （康裕が push するのは v6 のみ。v3 ビルド自体は TestFlight 配信済みで有効）。
- PUSH-BLOCK.txt（トップ・repo 両方）を v6 用に更新: 既存リポジトリへの更新形
  （成功印 `MEIJO6 ALL SUCCESS + RUN STARTED`、commit master6）。
- git 部分はローカルの bare リモートで模擬実行済み: v3 ツリーで seed したリモートへ
  v6 の手順（展開 → init → fetch → reset --soft origin/main → commit → push）が成功し、
  リモートのツリーと zip のツリーの差分は native/ios/.gitignore の生成物4点
  （App/App/public、capacitor.config.json、config.xml、capacitor-cordova-ios-plugins）のみ
  ＝ v3〜v5 の実績と同一挙動（CI が cap sync で再生成。run #1 成功で実証済み）。
- **ログイン（Google＋Apple）は引き続き実機未検証**（机上・ライブ配信・ヘッドレス描画の証拠のみ）。
- v6 zip 実測: `~/workspace/meijo-no-mikata/meijo-update-20261229-v6.zip`
  **MD5: dd7a6c4a22a5d3dcac5429887389907f** / サイズ: 6,460,490 B / エントリ数: 122（unzip -l、ディレクトリ含む）
- zip を展開したコピーで再検証済み: index.html MD5 = 825c153d9069af180acd88792384a976（全コピーと一致）、
  audit_native_vs_sophia「OK: hard な食い違いなし」（WARN は §16.5 の意図した Swift 差分のみ）、
  check-native-prereqs OK、iCal 系マーカー（ical-card / ical-toggle / export_execute /
  「名城での取得方法は未確認」）の残留 0。git 模擬後のリモート側 index.html MD5 も
  825c153d9069af180acd88792384a976 で一致。

## 18. アイコン差し替え（2026-12-29・康裕の決定「それぞれの大学にそれらのロゴをなげて」）

### 18.1 採用アイコン
- 採用: `icon-candidates/meijo-icon-red-20261229.webp`（1024×1024。芝浦型の積層プレート
  ＋ MIKATA ワードマークの構成そのまま、色だけ名城レッドに合わせた版。2026-12-29 に
  康裕が採用決定し、各大学へ配布する指示が出たもの）。
- **シャチホコ案（`meijo-icon-shachihoko-20261229.webp`）は廃案** — 使用しない。
- 変換: webp → PNG（透過なし・白背景のまま。1024 はそのまま変換、512/192/180 は
  LANCZOS リサイズ）。splash は変更していない（アイコンのみ）。

### 18.2 置換箇所（棚卸しのうえ同じ配置・同じファイル名で置換）
- 1024×1024（新 MD5 **0d40ab6af42e33238190cafefa6dd3cb**、318,051 B）:
  - `repo/native/assets/icon.png`
  - `repo/native/ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png`
  - `native/assets/icon.png`（トップ側ミラー）
  - `native/ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png`（トップ側ミラー）
- Web アイコン一式（各ディレクトリの icon-512 / icon-192 / icon-180）:
  - 配置: `repo/icons/`、`repo/native/www/icons/`、`web/icons/`、`work/deploy-src/icons/`（計12点）
  - 新 MD5: 512 = **ffc6493245bad7721220a7df70a19886**（131,648 B）／
    192 = **553ca4ff68ac5f7cfecb994c441527c2**（32,323 B）／
    180 = **f55dc43cc383bd541382a172d00bc3bf**（28,695 B）
- 対象外: `prod-src/icons/` は §17.5 の規約どおり同期対象外の旧スナップショットのため
  不変更。`native/ios/App/App/public/`・`repo/native/ios/App/App/public/` にはアイコン
  実ファイルは無い（cap sync 生成物、cordova ファイルと index のみ）。

### 18.3 小サイズ視認（机上・目視）
- 96px 相当: 積層プレート3段と「MIKATA」の文字が明瞭に読める。欠け・切れなし。
- 48px 相当: プレートの識別は明瞭。文字は小さいが輪郭で判読可能。A の地球儀部分は
  青い三角状に潰れるが、これは採用元デザイン（芝浦の元絵）自体の特性であり変換の
  劣化ではない。証跡: `work/icon-check-96.png` / `work/icon-check-48.png`。

### 18.4 机上検証
- verify_web.py: 全15項目 true、JS 構文 ALL PASS、科目 6,646・教室 5,511 は不変。
- audit_native_vs_sophia.py（repo/native）: **hard 差分ゼロ・exit 0**（WARN は §16.5 の
  意図した Swift 差分のみ）。check-native-prereqs: OK。

### 18.5 Web デプロイ（v7）
- deploy_meijo.py の MESSAGE／OLD_VERSION_ID を v7 に更新（index 本体は v6 から
  不変のため MD5 アサーション 825c153d9069af180acd88792384a976 は据え置き）。
- プレビュー: 2026-12-29 デプロイ、version **d785e847-34b2-426a-99bc-64f83ba8de58**
  （#11）@100%。全19アセット 200＋MD5一致。ロールバック先: b1c3b1ef-043b-43bc-9fbe-6c52dc88012b。
- 本番: 2026-12-29 デプロイ、version **839bf602-1e9b-40c4-b7d4-eae906039d4b**
  @100%。全19アセット 200＋MD5一致。ロールバック先: 2be87d2d-487c-478a-87bf-678a692eec61。
- ライブ実測（curl で独立確認）: 本番・プレビューとも icon-180 = f55dc43c… /
  icon-192 = 553ca4ff… / icon-512 = ffc64932… で新アイコンと一致。本番 icon-180 は
  初回 curl で旧エッジキャッシュ（旧 MD5）を引いたが、ETag は新アセットの値であり、
  再取得では新 MD5 に一致した（配信側の問題ではない）。

### 18.6 パッケージ v7
- **現行: `meijo-update-20261229-v7.zip`**（repo/ の内容そのまま＝ v6 の内容＋本節の
  アイコン差し替え。MD5・サイズ・エントリ数はトップ側の本節末尾に記録、従来どおり）。
- **v6 zip（meijo-update-20261229-v6.zip）は push 前に v7 へ差し替えたため do-not-use**
  （康裕が push するのは v7 のみ。v3 ビルド自体は TestFlight 配信済みで有効）。
- PUSH-BLOCK.txt（トップ・repo 両方）を v7 用に更新: 既存リポジトリへの更新形
  （成功印 `MEIJO7 ALL SUCCESS + RUN STARTED`、commit master7）。
- git 部分はローカルの bare リモートで模擬実行済み（詳細はトップ側の本節末尾に記録）。
- **ログイン（Google＋Apple）は引き続き実機未検証**（机上・ライブ配信の証拠のみ）。
- v7 zip 実測: `~/workspace/meijo-no-mikata/meijo-update-20261229-v7.zip`
  **MD5: 120a0fba14375ddbf9ff3953fac800f5** / サイズ: 7,375,484 B / エントリ数: 122（unzip -l、ディレクトリ含む）
- zip を展開したコピーで再検証済み: index.html MD5 = 825c153d9069af180acd88792384a976（全コピーと一致）、
  新アイコン MD5（1024 = 0d40ab6a…／512 = ffc64932…／192 = 553ca4ff…／180 = f55dc43c…）が
  zip 内の全配置で一致、audit_native_vs_sophia「OK: hard な食い違いなし」（WARN は §16.5 の
  意図した Swift 差分のみ）、check-native-prereqs OK。
- git 模擬の差分注記: v3 ツリーで seed したローカル bare リモートへ v7 の手順
  （展開 → init → fetch → reset --soft origin/main → commit → push）が成功し、
  リモートのツリーと zip のツリーの差分は native/ios/.gitignore の生成物4グループ
  （App/App/public、capacitor.config.json、config.xml、capacitor-cordova-ios-plugins）のみ
  ＝ v3〜v6 の実績と同一挙動（CI が cap sync で再生成。run #1 成功で実証済み）。
  模擬後のリモート側 index.html MD5 も 825c153d9069af180acd88792384a976 で一致し、
  新アイコンもリモートに載っていることを clone で確認済み。

## §19 重大欠陥: プレビュー時代キルスイッチ `mj-audit-off` の残置（2026-12-29 夜）

### 19.1 欠陥の正体
- 康裕の実機スクショ（2026-12-29 22:46、本チャット）: マイページの Google／Apple
  ボタンがグレーアウトし、「ログイン・口コミ・友だち・クラウド同期は、大学ごとの
  データ分離を確認できるまで停止しています」「プレビューでは…ボタンは押せません」
  と表示され、ログインが押せなかった。対象は TestFlight build 1（v3 パッケージ）。
- 原因は index.html 内の `<script id="mj-audit-off">`（約20310行）。プレビュー時代
  （Firebase 未接続）に機能を止めるための監査用キルスイッチで、DOMContentLoaded
  後に無条件で次を実行していた:
  1. ログインボタン（btn-google-login / btn-apple-login 等）を disabled 化し
     「大学ごとのデータ分離を確認できるまで停止しています」を付ける
  2. アカウントカードに「プレビューではログイン・口コミ・友だち・クラウド同期を
     停止しています…ボタンは押せません」の注記を追加
  3. マップの検索・枠・拡大・キャンパス切替等を display:none 化
  4. geo-settings の中身を「位置情報による出欠の自動記録は未対応です…オン／オフ
     自体を出していません」に差し替え
- ログイン最優先ルール（LOGIN NEVER-BREAK）違反の重大欠陥として扱った。

### 19.2 混入経緯（判明した事実のみ）
- 同スクリプトは Firebase 未接続のプレビュー段階で「未接続のまま押せる見た目に
  しない」ために入れた監査用スイッチで、Firebase 接続（実プロジェクト統合）後も
  撤去されずに残置された。v3〜v7 の全パッケージの index に含まれていた。
- 同スクリプト内には正規機能「所属未設定ガイダンス（mj-unset-note）」も同居して
  いたため、撤去時にその部分だけを独立スクリプト `<script id="mj-unset-note-js">`
  として分離・保存した（div 側と同じ id "mj-unset-note" をスクリプトに付けると
  ガード条件がスクリプト自身に一致して注記が永久に出なくなるため、id を分けた）。

### 19.3 対応
- `mj-audit-off` を全コピー（repo / web / repo/native/www / work/deploy-src /
  native/www / 両 native ios public = 7コピー）から完全除去。全コピー MD5 一致:
  5abbbd897d73104a1d4adcf7cb50b734。
- 静的文案の棚卸し（「停止しています／停止中／プレビューでは／未対応です」を全数
  grep し、1件ずつ判定）: 21件を正確一致アサート付きで書き換え。
  - アカウントカード説明 →「ログインすると、口コミ・友だち・クラウド同期が
    使えます。時間割・課題・出欠はログインなしでもこの端末に保存されます。」
  - me-meta 初期値・三項演算（旧8941行）から「（ログインは停止中）」を除去
  - 口コミゲート →「ログインすると口コミが使えます」系の通常文案に
  - 友だち空表示・共有注記・QR注記・プロフィール保存注記・地図検索プレース
    ホルダ・geo シート注記（v5 確定の判定範囲に基づく文案）・学期詳細注記・
    マップ状態文・ランディング見出し等を実態に合わせて修正
  - 条件付き表示（口コミゲートの crevFbReady() && !crevMyUid() 条件等）は、
    Firebase 接続済みの現在正しく働くことをコードで確認し、条件自体は残置
- 残置と判定したもの（理由付き）: 薬学部4〜6年次の学年暦「未対応」（公式
  カレンダー自体が無く事実）、卒業要件の対象外学部・入学年度の「未対応」
  （実データ範囲の事実）、Firebase 未設定時のフォールバック文（apiKey 設定済みの
  現在は到達不能）、位置情報が取れない端末向け文、TAB_FACS 空配列のため到達
  不能な分岐、内部コメント、利用規約の「利用の停止」条項（通常の法的条項）。
- 再発防止: deploy_meijo.py の FORBIDDEN に `mj-audit-off` を追加（デプロイ時に
  混入していれば FAIL する）。

### 19.4 机上検証（証跡: work/v8-check.js / v8-login-probe3.js / v8-check-*.png）
- verify_web.py: 全項目 true、JS 構文 ALL PASS、科目 6,646・教室 5,511 不変。
- ヘッドレス実描画（440×956）: マイページで Google／Apple ボタンが disabled
  でなく opacity 1・表示あり、キルスイッチ注記なし、me-meta は「所属と名前は
  この端末に保存されます」。アカウントカードは新文案で表示（スクショ
  work/v8-check-mypage.png）。
- ログインフロー開始の証明: Firebase モジュール（gstatic 10.12.2）が読み込まれ
  初期化され（window.__fbAccount が object）、#btn-google-login に click
  リスナーが付いていることを CDP で確認。クリックで signInWithPopup が呼ばれ、
  ヘッドレスでは `auth/popup-blocked`（合成クリックではポップアップが開けない
  環境側ポリシー）となり、アプリ所定のエラー文が fb-login-status に表示された。
  ＝認証フローは JS エラーなく開始する。OAuth 完遂はヘッドレス不可のため
  未検証であり、実機での Google／Apple ログイン確認が引き続き完了条件。
  （注: 当初モジュールが読み込まれなかったのはサンドボックスのプロキシ仕様
  〈Chromium が資格情報付きプロキシを拒否／MITM CA〉が原因で、アプリの欠陥では
  ない。ローカル中継プロキシ work/relay-proxy.py 経由で再現・切り分け済み。）
- geo-settings: 出欠自動記録のマスタースイッチ（#geo-master, role=switch）が
  描画され、差し替え文は無い（work/v8-check-geo.png）。
- audit_native_vs_sophia.py: hard 差分ゼロ（WARN は §16.5 の意図した Swift 差分
  のみ）。check-native-prereqs: OK。capacitor.config は正常（CapacitorHttp なし、
  skipNativeAuth: true、launchShowDuration の 0 指定なし）。

### 19.5 Web デプロイ（v8）
- deploy_meijo.py の MESSAGE／OLD_VERSION_ID／index MD5 アサーションを v8 に更新。
- プレビュー: version **8fa9fe8d-80e4-4c22-81f8-ab73a252f45a** @100%。
  ロールバック先: d785e847-34b2-426a-99bc-64f83ba8de58。
- 本番: version **ac3b6f53-4005-49b2-a199-3fc24f56d373** @100%。
  ロールバック先: 839bf602-1e9b-40c4-b7d4-eae906039d4b。
- ライブ実測（curl 独立確認）: 本番・プレビューとも index MD5
  5abbbd897d73104a1d4adcf7cb50b734 一致、`mj-audit-off` 0件、キルスイッチ文言
  0件。新アセット（map-tenpaku/yagoto/dome.jpg、splash.jpg）も MD5 一致で配信。

### 19.6 パッケージ v8
- **現行: `meijo-update-20261229-v8.zip`** = v7 内容＋§19＋§20 の修正一式。
  （MD5・サイズ・エントリ数は本節末尾に追記する。）
- **v7 zip は未 push のまま v8 へ一本化し do-not-use**（康裕が push するのは
  v8 のみ）。v3 由来の build 1 は TestFlight 配信済みだが、本欠陥を含むため
  v8 ビルドでの差し替えが前提。

## §20 公式イラストマップ実装＋スプラッシュ差し替え（2026-12-29 夜）

### 20.1 キャンパスマップ（康裕提供の公式イラスト3枚）
- 素材: 康裕が本チャットに送った公式イラストマップ（~/workspace/user/files/ の
  2026-12-29 アップロード）。八事×2 は同一画像の重複、天白×1、ナゴヤドーム前×1、
  残り1枚はアプリのスクショ。使用した3枚を map-tenpaku.jpg（1206×1153）/
  map-yagoto.jpg（1206×1125）/ map-dome.jpg（1206×905）として全アセットツリー
  （repo / web / repo/native/www / work/deploy-src）に配置し、sync-www.sh の
  FILES（両コピー）と deploy_meijo.py の VERIFY_PATHS・必須リストに追加。
- 実装（上智の2面構成を踏襲し、両面で overlay % を 1:1 同一に維持）:
  - マップタブ・コース詳細シートの両面で、天白ステージの画像を map-tenpaku.jpg、
    八事ステージを map-yagoto.jpg に差し替え（従来はプレースホルダ map-info.png）。
  - キャンパス切替に第3の「ナゴヤドーム前」を新設（両面に pane＋トグル＋拡大表示）。
  - 天白: TAB_BLDGS に23件（共通講義棟北/南/東、タワー75、6〜14号館、研究実験棟
    I〜IV、附属図書館、本部棟、新体育館、LIONS ARENA、クラブハウス棟、校友会館）。
    数値キーは教室記号の号館番号と対応。講義棟・タワー等は教室記号の英字展開と
    推測で結ばず専用キー（lecN 等）とし、従来の「断定しません」注記と矛盾させない。
  - 八事: 従来の新1号館・新2号館に加え、新3号館・7号館・体育館・学生会館
    （城薬ホール）のボタン＋ハイライトを両面に追加（計6件、MEJIRO_INFO 記入）。
  - ドーム前: 東館・南館・北館・西館・メインゲートのボタン＋ハイライト（計5件、
    DOME_INFO 記入）。
  - 「模式図は作っていません＋公式PDFリンクのみ」の #mj-map-note を、イラスト
    マップ掲載の案内文に書き換え（公式PDFリンクは補助として残置）。
- 座標の取り方（康裕の念押し「しっかり座標確認してよ」「設備と位置もしっかり
  的確に適合させて。あと反応する縁の大きさもね」への対応）:
  - 全34枠を visual grounding で各画像自身のラベル・建物描画から取得し、
    オーバーレイ確認画像（work/map-overlay-*-v1.png）に描いて1点ずつ目視照合。
    10号館（タワー75裏の建物へ寄せ）とメインゲート（入口位置へ縮小）の2件を
    修正し、最終値で v2 を再描画して再照合した（work/map-overlay-*-v2.png、
    赤=枠、青=当たり判定の拡大環）。
  - 当たり判定は上智実装と同一: .map-hl は建物フットプリントの % 枠で、
    視覚枠の外側に ::after（inset:-7px）の透明な拡大環を持つ。選択は枠でなく
    建物チップ／ボタンで行うため、隣接枠の重なりは誤タップにならない。
  - 残置した制限: 教室記号パーサは上智由来のまま（英字コード教室 N/S/E/DS 等は
    シートマップを開けない）。v8 ではパーサ意味論を変えず、制限として記録する。
  - MAP_GEO_BOX（現在地ピン投影）は無効のまま: イラストマップは実縮尺の地理図
    ではないため投影すると誤表示になる。コメントを実態に合わせて更新した。
- 地理座標の再照合（出荷ツリー現行値 vs v5 確定値）: **完全一致**。
  GEO_CAMPUS 天白 35.135879, 136.976365 判定 r400 / CAMPUS_FENCES r550、
  八事 35.136850, 136.968393 判定 r250 / fence r400、ドーム前 35.189393,
  136.944069 判定 r250 / fence r400。Swift 側に上智（四谷）座標の残存なし。
  geoDistanceM も v5 で復旧済みのものが現行ツリーにあることを確認。
- ヘッドレス検証（work/v8-check.js）: 3キャンパスとも画像が実ロード
  （naturalWidth 1206）され、切替が働き、チップ/ボタンのタップで対応する
  建物の .map-hl.hit が立つ（タワー75→t75、新3号館→m3、西館→d4）ことを
  DOM で確認。スクショ: work/v8-check-map-tenpaku.png / -tenpaku-t75.png /
  -yagoto.png / -dome.png。

### 20.2 スプラッシュ差し替え
- 素材: splash-candidates/meijo-splash-20261229.webp（1152×2048、名城レッド地に
  白線画のドーム前キャンパス棟、右下 MIKATA ロゴ）。康裕が芝浦スプラッシュを
  参考に作らせた新イラスト。
- 旧状態の問題: iOS Splash.imageset の Default PNG は 2732×2732 の正方形で、
  明治で起きた失敗（正方形＋AspectFill で中央しか見えない）と同型だった。
- 方式（芝浦の実績方式を踏襲）: 背景色 #A4151F（素材四隅から実測）で
  1170×2532（端末アスペクトの縦キャンバス）を敷き、原画を幅フィットで
  中央に配置。原画のままでは 440×956 で横幅の 81.8% しか見えず、右下ロゴ
  （右端 約96.5%）が切れる。キャンバス方式では表示範囲 99.5% 以上となり
  ロゴまで全て入る。
- シミュレーション証跡: work/splash-sim-440x956.png（440×956 AspectFill 相当）
  を目視確認し、建物全体と右下 MIKATA ロゴが欠けずに表示されることを確認。
- 差し替え先: iOS Splash.imageset の Default PNG 6枚×2ツリー
  （repo/native・native）、native/assets/splash.jpg ×2、splash.jpg
  （repo / web / work/deploy-src / repo/native/www）。Web 側 splash.jpg も
  同一画像（cover 表示で同じ見え方）。
- あわせて capacitor.config.ts と生成済み capacitor.config.json（2ツリー）の
  backgroundColor を #782030 → #A4151F（素材の赤）に合わせ、起動画面から
  Web 初回描画までの継ぎ目の色差を無くした。config の他の値（SplashScreen の
  launchAutoHide: false 等）は変更していない。
- デプロイは §19.5 の v8 に含む（ライブ splash.jpg MD5 333b40c2842e2747c1ba846b98e709e6
  で一致確認済み）。
- v8 zip: MD5 **72a886a239ebe345a8f89189ee20b3d0**、15,314,322 B、128 エントリ
  （v7 比の追加は map-*.jpg 6ファイルのみ、削除なし）。
- PUSH-BLOCK.txt（トップ・repo 両方）を v8 用に更新（成功印
  `MEIJO8 ALL SUCCESS + RUN STARTED`、commit master8）。
- git 部分はローカル bare リモートで模擬実行済み: v7 状態を main に seed し、
  v8 ブロックの手順（展開→init→fetch→reset --soft→commit→push）が成功。
  模擬後の clone で index MD5 5abbbd89…・splash.jpg / map-tenpaku.jpg の MD5・
  新スプラッシュ imageset（1170×2532）を確認した（capacitor.config.json は
  gitignore 対象の生成物で clone には含まれず、CI の cap sync が
  capacitor.config.ts（#A4151F 反映済み）から再生成する＝従来どおり）。

## §21 実機指摘4件＋マップ説明文削除（2026-12-31、v9）

大原則（康裕の強い指示）: 参考は上智・法政・青学の実働コードだけ。以下5件は
すべて上智の現行 index.html（~/workspace/sophia-no-mikata/index.html）の実物と
値レベルで照合し、上智の形に合わせて直した。移植したセグメントは上智と
バイト一致であることを diff で確認済み。

### 21.1 項目1: 単位パネルがセルを潰す
- 実機指摘（大妻チャット経由）: 「下の単位開いたら潰れる、下に展開すれば
  いいじゃん？なんで上にいくの、そしたらそもそもセルなんて潰れない」
- 上智との照合: 上智には round70（2026-12-20、康裕実機報告を受けて上智に
  入った修正）があり、renderCreditsBar が内訳の開閉に合わせて .tt-fill に
  cb-open クラスを付け外しし、CSS `#view-tt .tt-fill.cb-open{ height:auto;
  min-height:calc(100% + 110px); }` が固定高を解除して下方向に伸ばす。
  名城には JS トグル・CSS ルールとも無かった（移植漏れ）。
- 修正: 上智の CSS ルール＋注記と JS トグルをそのまま移植（ttfill-fix
  ブロックと renderCreditsBar、どちらも上智とバイト一致）。
- 机上検証（work/v9-check2.js、実在の後期科目25件をゲスト fullstate に
  seed し 440×956 で実測）:
  - v8（修正前）: 開くとグリッド高 774.5→**0**、セル高 125.95→**30**
    （min-height まで潰壊。内訳 1229px が固定高 flex の内側で膨らみ、
    グリッドが完全に潰れる＝実機報告の再現）。
  - v9: 開くと .tt-fill が 964→2127.83 に伸び（下方向展開・ページが
    スクロール）、セルは内容固有高 114.53 で **overflow 0件**。閉じると
    125.95／774.5 に完全復帰。
  - 参考の上智自身に同じ seed で同じ測定: 開くと fill 964→1946.41、
    セルは固有高 102.47、overflow 0件 — v9 と同じ挙動であることを確認。
  - 証跡: work/v9-check-credits-seeded-open.png（v9）／
    work/v9-check-credits-seeded-open-v8.png（v8）。

### 21.2 項目2: スプラッシュが長い
- 上智との照合: ネイティブ側は既に上智形で一致（capacitor.config.ts:
  launchShowDuration キー無し＋launchAutoHide: false、Web 側 splash
  IIFE も上智とバイト一致）。差は Web の hide 解除条件側にあった:
  上智 round76 の2点（週遅れスナップショットの適用、端末内 fullstate
  による早期解除）が名城に無く、該当する起動では boot-gate の保持上限
  （約3.8秒）までスプラッシュが残っていた。→ 21.3 と一体で移植。
- 机上検証: 21.3 の P6/P7 参照（週遅れ seed で v9 は snap 適用と同時に
  splashHide 506ms。v8 はスナップショットを破棄し、通常経路＝実描画＋
  プル/カタログ到着待ちになり、ハーネス実測では splashHide 約3.4〜
  6.1秒だった）。
  実機の表示時間そのものは机上で断定しない（実機確認が完了条件）。

### 21.3 項目3: 起動が遅い
- 上智との実測比較（机上）: index 本体は名城 1,723,855 B／上智
  4,056,580 B、インラインスクリプト総量は名城 1,017,540 字／上智
  1,103,770 字で、名城の方が軽い。遅延読み込み構造（courses-light、
  deferred-regplan、deferred-i18n を __loadScriptOnce で初回描画後）は
  両者同形。名城だけ重かったのは次の2点で、いずれも上智の後の改善
  （round76／round78・audit2）の移植漏れ:
  1. **SortableJS のパースブロッキング読み込み**: 名城は本体スクリプト
     直前に `<script src="https://cdn.jsdelivr.net/.../Sortable.min.js">`
     （defer/async 無し）があり、毎回の起動で CDN 応答が本体のパース・
     実行を止めていた。上智は起動時に読み込まず、ドロワー初期化の
     タイミングで __loadScriptOnce により遅延ロードする（到着後に
     __initSortables で3リストへ初期化、load イベントで再試行）。
     あわせて qrcode／jsQR も名城は静的 defer タグで常時取得していた
     が、上智は使用箇所（自分のQR描画／スキャン開始）で遅延ロード。
  2. **round76 の起動高速化が無い**: 週遅れスナップショットを破棄して
     全描画待ち（上智の注記では従来約4秒の保持）、スナップショットが
     使えない起動での fullstate 早期解除が無い。
- 修正（すべて上智からセグメント移植、バイト一致を確認）:
  - snap-boot: __ttLocalStateOk の fullstate 完全性チェック、
    snapWkStale 方式（週だけ古いスナップショットは破棄せず適用し、
    実描画が済んだらプル完了を待たずに引き渡す）、
    __ttSnapStaleWeek フラグ、bootDiagSnap の "applied-stale-week"。
  - 本体: __persistRestore 冒頭の __ttBootFsKey 記録。
  - boot-gate-fix: gridDrawn() と早期解除条件
    （__ttLocalStateOk && __ttBootFsKey がアカウントキー && 科目セル
    描画済み）。
  - Sortable: ブロッキングタグとその注記を削除。initDrawerSortable に
    __sortableInit ガード、initTabOrderSortable() 関数化＋ガード、
    __initSortables＋__loadScriptOnce 遅延ロード＋load 再試行を移植。
  - qrcode／jsQR: 静的 defer タグ2本を削除し、上智 round78 形の
    使用箇所遅延ロード（drawMyQR／startScan）を移植。
- 机上検証（work/v9-check2.js、CDP Fetch で Sortable の応答を3秒
  遅延させる実験）:
  - v9＋遅延: firstRender 740ms／bootDone 742ms／splashHide 3368ms
    （遅延なし 3961ms と同等以下＝CDN 停滞の影響を受けない）。
  - v8＋遅延: firstRender **3393ms**／splashHide **6087ms**（本体が
    CDN 応答待ちで約2.7秒止まることを実測）。
  - 週遅れ seed（work/v9-check.js P6/P7）: v9 は
    __bootDiagSnap.state = "applied-stale-week"、__ttSnapStaleWeek
    成立、__ttLocalStateOk 成立、splashHide 506ms。v8 は state =
    "stale" で破棄、諸フラグ不成立。
  - 注: ハーネスの絶対値はサンドボックス中継経由の値で、実機の体感
    速度は机上で断定しない（ラベルは机上）。

### 21.4 項目4: スプラッシュのイラストの余白過多・縮小しすぎ
- 実機指摘: 「名城のイラスト余白おおすぎ、縮小しすぎじゃない？」
  現行は原画（1152×2048）を 1170×2532 キャンバスに幅フィットで
  置いたため、440×956 表示で建物の縦占有は約33%しかなかった。
- 対応: 原画の再編集では建物全体を欠かさずに拡大できない（横長構図）
  ため、同画風（名城レッド #A4151F 地＋白線画）で建物を大きく描いた
  新規イラストを生成（ドーム前キャンパス2棟、ローアングル寄りの
  構図、文字・ロゴ無し）。背景色を #A4151F に正規化して線画を合成し、
  MIKATA ロゴは原画からピクセル単位で抽出してそのまま右下に配置
  （ロゴの形は不変）。新マスター:
  splash-candidates/meijo-splash-large-20261231.png（1170×2532）。
- 机上検証: 440×956 AspectFill シミュレーションで建物＋ロゴの
  インク縦占有が 51.4% → **84.8%** に拡大、建物全体とロゴの欠け
  無しを目視確認。比較画像 work/splash-compare-v9.png、単体
  work/splash-sim-v9-440x956.png（旧: work/splash-sim-old-440x956.png）。
- 差し替え先（v8 と同じ全箇所）: iOS Splash.imageset の Default PNG
  6枚×2ツリー、native/assets/splash.jpg ×2、splash.jpg（repo／web／
  work/deploy-src／repo/native/www）。新 splash.jpg MD5
  f050a621ca7ca09f05e70c33497ad77b（全コピー一致、ライブでも一致）。

### 21.5 項目5: マップタブの説明文ブロック全削除
- 実機指示（黄色マーキング付きスクショ）: 「キャンパスマップ」見出し
  下の説明文ブロックを全部削除。対象は導入文、公式PDFリンク行、
  3キャンパスの住所・学部・建物リスト、末尾の注記（教室記号の展開・
  判定座標）の全て。前回「補助として残してよい」とした PDF リンクも
  本人の明示指示により今回は削除対象。
- 上智との照合: 上智のマップタブに同種の説明文ブロックは無い
  （view-map 直下が appbar＝キャンパス切替、その下が検索・地図）。
- 修正: `<div class="acard" id="mj-map-note">…</div>`（761字）を丸ごと
  削除。JS からの参照は元々ゼロ。削除後の構成は見出し→キャンパス
  切替→検索→地図で上智と同形。再混入防止に deploy_meijo.py の
  FORBIDDEN へ mj-map-note と Sortable ブロッキングタグ文字列を追加。
- 机上検証（work/v9-check.js P8）: #mj-map-note 要素なし、対象文言
  なし、キャンパス切替3ボタン・検索欄あり、天白マップ画像
  naturalWidth 1206 で表示、ドーム前への切替も動作。証跡:
  work/v9-check-map.png／work/v9-check-map-dome.png。

### 21.6 共通の仕上げとログイン再確認
- 全コピー（repo／web／両 native www／両 ios public／work/deploy-src
  = 7コピー）の index MD5 一致: abae84cb5edfb662156c03712fbb6aac。
- verify_web.py 全項目 true・JS 構文 ALL PASS・科目 6,646／教室 5,511
  不変。audit_native_vs_sophia.py hard 差分ゼロ（WARN は従来どおり
  意図した Swift 差分のみ）。check-native-prereqs OK。
  capacitor.config は不変（launchShowDuration 無し、launchAutoHide:
  false、CapacitorHttp 無し、skipNativeAuth: true）。
- ログイン再確認（机上、work/v8-login-probe3.js を v9 コードで再実行）:
  mj-audit-off は全コピー0件のまま。Firebase モジュールが読み込まれ
  初期化され（window.__fbAccount が object）、#btn-google-login に
  click リスナーあり、クリックで「Googleのログイン画面を開いて
  います…」と表示され認証フローが JS エラーなく開始。マイページで
  Google／Apple 両ボタン有効（disabled でない・opacity 1）。
  OAuth 完遂はヘッドレス不可のため未検証 — **実機での Google／Apple
  ログイン確認が引き続き完了条件**。
- Web デプロイ（v9）: プレビュー version
  93e55707-13cd-4e86-90ec-390226d69996、本番 version
  aee200c1-86ad-4375-9625-d25e0678b897、いずれも @100% でライブ
  検証済み（index MD5 abae84cb… 一致、mj-audit-off 0件、mj-map-note
  0件、splash.jpg MD5 一致を curl 独立確認）。ロールバック先は
  プレビュー 8fa9fe8d…／本番 ac3b6f53…（いずれも v8）。
