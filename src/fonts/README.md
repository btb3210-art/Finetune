# 글꼴 (앱 안에 넣어 둔 것)

- Inter-subset.woff2 — Inter (SIL Open Font License 1.1, OFL-Inter.txt)
- NotoSansKR-subset.woff2 — Noto Sans KR (SIL Open Font License 1.1, OFL-NotoSansKR.txt)

출처: github.com/google/fonts. 굵기 400–800만 남기고, 앱 글자 + 자주 쓰는 한글 2,350자(KS X 1001)만 골라 작게 만들었다.
build.py 가 이 두 파일을 index.html 안에 넣는다. 그래서 앱이 켜질 때 구글 글꼴 서버에 연결하지 않는다.

다시 만들 때(pip install fonttools brotli):
  python3 -m fontTools.varLib.instancer "NotoSansKR[wght].ttf" wght=400:800 -o kr.ttf
  pyftsubset kr.ttf --text-file=chars.txt --flavor=woff2 --layout-features='*' --output-file=NotoSansKR-subset.woff2
(chars.txt = app.js·body.html·app.css·builtin.json 의 글자 + KS X 1001 한글 2,350자 + 기본 라틴 문자)
