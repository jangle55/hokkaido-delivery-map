# 北海道 集配エリアマップ

集配郵便局266局の配達エリアを、実際の地図の上に色分けして表示する静的ページです。

## 公開のしかた

1. Settings → General → 一番下の「Change visibility」で Public に変更
2. Settings → Pages → Source「Deploy from a branch」→ Branch「main」「/ (root)」→ Save

## データの出典と利用条件

- 担当局：Wikipedia「北海道の郵便番号」（CC BY-SA 4.0）。元の資料は日本郵便「郵便区番号一覧」。2026年度版（2026年7月31日現在）と照合済み。2026年10月19日の集配の集約は、9局（石崎→函館東、館平→熊石、若松→北桧山、夕張→清水沢、御影→清水、仙美里→本別、美留和→弟子屈、中西別→別海、札弦→清里）を反映。集配の終了は内国郵便約款の別記15で確認。`offices.json`、`towns.csv`、`areas*.json`、`z/` の局の割り当ては、これを加工したものです（同ライセンス）。
- エリアの形と世帯数：[jp-postal-polygons](https://github.com/Krekun/jp-postal-polygons) v2026.12.3（Kuretan、CC BY 4.0）を加工。原典は総務省統計局「令和2年国勢調査 小地域（町丁・字等別）境界データ」、国土交通省「位置参照情報」、日本郵便「郵便番号データ」、デジタル庁「アドレス・ベース・レジストリ」。測量には使えません。
- 形が分からない区域の補完：[e-stat-boundary-2020](https://github.com/geolonia/e-stat-boundary-2020)（原典は総務省統計局）を加工。
- 町名の位置の一部：Geolonia 住所データ（CC BY 4.0）。
- 局のピンの位置（`offices.json` の `at`）：日本郵便「郵便局をさがす」の所在地をもとに、国土地理院の地名・住所検索で取得（出典：国土地理院）。
- 背景地図：OpenFreeMap、OpenMapTiles、© OpenStreetMap contributors、国土地理院 地理院タイル。
- 地図の表示：MapLibre GL JS（BSD-3-Clause、`lib/maplibre-LICENSE.txt`）。3D描画が使えない端末では Leaflet（BSD-2-Clause、`lib/leaflet-LICENSE.txt`）。

出典・加工内容・注意書きの全文は `license.html` にあります。担当局の割り当てを含むデータは CC BY-SA 4.0 です。
