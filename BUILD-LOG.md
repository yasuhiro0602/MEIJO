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
- zip 内の本書はパッケージ作成直前の版。MD5・サイズ・ファイル数はトップ側
  `~/workspace/meijo-no-mikata/BUILD-LOG.md` の本節に記録する。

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
