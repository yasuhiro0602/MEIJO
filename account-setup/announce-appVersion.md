# Firestore 初期ドキュメント作成（親エージェントのコンソール作業・ルール公開と同一パスで実施）

プロジェクト: `meijo-no-mikata` / Firestore Database: (default) / asia-northeast1

## 作成するドキュメント
- コレクション: `announce`
- ドキュメントID: `appVersion`
- フィールド（両方とも number 型）:
  - `latest`: 1
  - `min`: 0

## 意味
アプリ内アップデート告知の初期値。Web 側 `__APP_VER_NUM = 1` と対応し、
latest=1 の間は告知は発火しない。実リリース（1.0 の次バージョン公開時）に
latest を上げる。min 未満のバージョンには「後で」なしの強制告知になるため、
min は当面 0 のまま据え置く。

## 同一パスでやること（チェックリスト）
1. Firestore ルール: `account-setup/firestore-rules-paste.txt` の全文を
   Firestore > ルール に貼って公開（repo ルート `firestore.rules` と同一内容）
2. 上記 announce/appVersion ドキュメント作成
3. Authentication > Apple プロバイダ: Team ID / Key ID / .p8 秘密鍵を保存
   （Apple 側作業で App ID を作った後に値が揃う。チェックリスト B7:
   有効化の記録だけでは不足、値の保存まで）
