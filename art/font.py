"""画面の丸い文字。M PLUS Rounded 1c（SIL Open Font License）から、ゲームで使う字だけを public/font に置く。
新しい漢字を使ったら作り直す。npm pack @fontsource/m-plus-rounded-1c を開いた場所を渡す：python art/font.py 場所/files"""
import glob
import os
import sys
import tempfile
from fontTools import merge, subset
from fontTools.ttLib import TTFont

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
text = ''.join(open(f, encoding='utf8').read() for f in [*glob.glob(f'{root}/src/**/*.ts*', recursive=True), *glob.glob(f'{root}/src/**/*.css', recursive=True), f'{root}/index.html'])
need = {ord(c) for c in text if ord(c) > 31} | set(range(0x20, 0x7f)) | set(range(0x3041, 0x3097)) | set(range(0x30a1, 0x30ff)) | {ord(c) for c in '、。「」『』・ー〜？！（）：＋−％円々'}
tmp = tempfile.mkdtemp()
for w in (500, 800):
    parts, got = [], set()
    for f in sorted(glob.glob(f'{sys.argv[1]}/m-plus-rounded-1c-*-{w}-normal.woff2')):
        t = TTFont(f)
        u = (set(t.getBestCmap()) & need) - got
        if not u:
            continue
        o = subset.Options()
        o.layout_features, o.hinting, o.notdef_outline = [], False, True
        o.drop_tables += ['GSUB', 'GPOS', 'GDEF', 'vhea', 'vmtx', 'VORG', 'BASE', 'DSIG', 'gasp', 'cvt ', 'fpgm', 'prep', 'STAT']
        s = subset.Subsetter(o)
        s.populate(unicodes=u)
        s.subset(t)
        got |= u
        t.flavor = None
        parts.append(f'{tmp}/{w}-{len(parts)}.ttf')
        t.save(parts[-1])
    m = merge.Merger().merge(parts)
    m.flavor = 'woff2'
    m.save(f'{root}/public/font/round-{w}.woff2')
    print(w, len(got), 'ない字:', ''.join(map(chr, sorted(need - got))))
