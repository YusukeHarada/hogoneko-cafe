#!/bin/sh
# すべての絵を描く。sh render.sh 出力先 [python]。描き直したい絵は、出力先から消してから実行する
D=$(cd "$(dirname "$0")" && pwd); O=$1; PY=${2:-python3}; mkdir -p "$O"
{
  L=$($PY -c "import sys;sys.path.insert(0,'$D');import cats;print(*cats.LOOP)")
  for c in $L sora chacha gin; do for m in normal blink relaxed wary asleep normaltail relaxedtail; do echo "cats.py $c:$m $c-$m 2.2 36"; done; done
  for c in $L; do for m in stretch jump reach belly rub; do echo "cats.py $c:$m $c-$m 2.2 36"; done; done
  for p in $($PY -c "import sys;sys.path.insert(0,'$D');import people;print(*(p for p in people.P if p not in people.TOWN))"); do echo "people.py $p p-$p 6 40"; done
  for p in $($PY -c "import sys;sys.path.insert(0,'$D');import people;print(*people.SIT)"); do echo "people.py s-$p s-$p 6 40"; done
  for j in $($PY -c "import sys;sys.path.insert(0,'$D');import props;print(*props.JOBS)"); do echo "props.py $j $j 1 40"; done
} | while read f a n px spp; do [ -f "$O/$n.png" ] || echo "$f $a $px $spp"; done |
xargs -P 3 -L 1 sh -c 'PX=$2 SPP=$3 '"$PY $D"'/$0 '"$O"' $1 2>&1 | grep -E "Error|line " && echo "$1 失敗"; true'
