#!/usr/bin/env bash
# 在輸出資料夾的每個 .html 結尾加上 Cloudflare Web Analytics 計數碼。
# token 只用來辨識網站，本來就會公開在網頁裡，不是密碼。
# spa 關閉：大地圖切換城市只改網址的 # 後面，不算另一次瀏覽。
set -euo pipefail
S="<script type='module' src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{\"token\": \"b5fa7d92644d4b70a8817b94c89f3609\", \"spa\": false}'></script>"
find "$1" -name '*.html' -exec sed -i "s#</body>#$S</body>#" {} +
bad="$(find "$1" -name '*.html' -exec grep -L cf-beacon {} +)"
if [ -n "$bad" ]; then echo "::warning::這些頁面沒有 </body>，不會計入瀏覽統計：$bad"; fi
