# 파인튠(Finetune) 설계 문서

음악 교사가 만든 실시간 악기 연습 코치 앱. 이 문서는 사양서(시안 4장 + 요구 사항)를 **지금 저장소에 실제로 구현된 구조**에 대응시켜 정리한 것이다.

## 1. 기술 스택 (선택과 이유)

| 영역 | 선택 | 이유 |
|---|---|---|
| 앱 형태 | 한 파일 웹앱(PWA) + 안드로이드 WebView 껍데기(`src/apk`) | 설치 없이 링크로 공유, 같은 코드로 휴대폰·태블릿·PC·안드로이드 앱. 서버 없음 |
| 소리 처리 | Web Audio API (`AnalyserNode` + YIN 음높이 검출) | 기기 안에서만 처리. 녹음·저장·전송 없음 |
| 악보 표시 | OpenSheetMusicDisplay 1.9.9 (MusicXML), pdf.js 3.11 (PDF 보기) | MuseScore 등에서 내보낸 MusicXML을 그대로 렌더링, 음표별 색칠 가능 |
| 예시 연주 | tonejs-instruments 샘플(CC-BY 3.0) | 오프라인으로 실제 악기 소리 |
| 저장 | localStorage(설정·기록), IndexedDB(내 악보) | 회원가입·로그인 없이 기기 안에만 저장 |
| 오프라인 | Service Worker(`src/pwa/sw.js`, `VERSION`으로 갱신) | 한 번 열면 인터넷 없이 동작 |

Flutter/Kotlin+C++ 네이티브로 옮기는 것은 지연 시간을 더 줄여야 할 때의 다음 단계(로드맵 5단계)로 둔다. 현재 웹 구현은 지연 보정 측정 기능으로 스피커·이어폰 지연을 맞춘다.

## 2. 화면 구조와 이동

```
                ┌──────────── 아래 버튼 줄(dock) ────────────┐
[1 튜너·박자기] ─┤ ▶/‖ 박자기 · (•) 튜너 · 악보                 │
     │  ≡ 악보함 서랍(내 곡 / 기본 연습곡 161곡)                 │
     │  ⚙ [4 악기별 맞춤 모드] → 자세한 설정                     │
     ▼
[2 악보 연습] ── 연습 시작 → 실시간 색칠·떠 있는 피드백(음정/템포/마디)
     │  끝나면 자동으로
     ▼
[3 연습 결과·기록] ── 정확도 카드 · 음별 음정 · 리듬별 박자 · 박자 타임라인
                       · 마디별 점수 · 코칭 포인트 · 연습 기록 추이
```

| 시안 | 구현 위치 |
|---|---|
| 화면 1 Precision Tuner & Metronome | 튜너 탭(`body.ns-mode`): 270° 눈금판, 박자 카드, 소리 모양 칸, 기준음 건반 |
| 화면 2 Play From Your Sheet Music | 악보 탭: OSMD 악보, 음표 색칠, 떠 있는 음정·템포·마디 박스 |
| 화면 3 Detailed Practice Reports | `#report`, `#history` (`renderRepExtras`, `analyzeAndReport`, `renderHistory`) |
| 화면 4 Built for Winds & Strings | ⚙ → `#modeSheet` (`buildModeSheet`) |

## 3. 데이터 모델과 저장 위치

키 이름은 바꾸지 않는다(바꾸면 사용자 저장 내용이 사라진다).

- `practice-coach-settings-v1` (localStorage) — 설정
  `{ bpm, a4, transpose, octFree, tolC, tolMs, gate, clickFilter, glideFilter, stringMode, latency, freeMeter, clickSound, theme, zoom, … }`
- `practice-coach-history-v1` (localStorage) — 연습 기록(최근 N개)
  `{ at, title, mode:'score'|'free', bpm, pitch:%, rhythm:%, n, range }`
- 내 악보 (IndexedDB) — `{ id, name, kind:'xml'|'pdf'|'img', data, settings:{bpm, part, range, …}, updatedAt }`
- 음표별 결과(연습 한 번 동안 메모리에만) — `{ written, played, measure, durLabel, tags[], cents, wobble, err(ms), pitchOk, timeOk, verdict:'good'|'warn'|'bad', missed, wrong, str:{land, fin, findMs, vib, scoop, gliss} }`
- 악기 정보 — 악기 소리 선택 + 이조(`transpose`, MusicXML `<transpose>`가 있으면 자동) + 현악기 모드

## 4. 소리 분석 순서 (모두 기기 안)

1. **마이크 입력** → AnalyserNode(2048) → 프레임마다 음량 계산, `gate` 아래면 무시.
2. **음높이**: YIN(차분 함수 + 누적 평균 정규화 + 포물선 보간) → Hz → cent(기준음 `a4` 반영).
3. **클릭 걸러내기**: 박자기 클릭 직후 짧은 구간은 판정에서 뺀다(`clickFilter`). 이어폰 사용 권장.
4. **음 시작(박자)**: 음량 상승 + 음높이 변화로 시작점을 찾고, 악보의 예정 시각과 비교 → ms 오차(−는 서두름, +는 끌림). `latency` 보정값을 뺀다.
5. **트롬본·글리산도 거르기**(`glideFilter`): 음높이가 약 0.2초 한 자리에 머문 구간만 한 음으로 인정 → 슬라이드 이동 중 중간 음은 세지 않음.
6. **현악기 비브라토 중심음**(`stringMode`): 음 하나 안의 음높이를 매끄럽게 한 뒤 흔들림의 가운데 값으로 판정. 따로 **첫 착지**(처음 짚은 음정), **음 찾는 시간**, **끌어서 들어감**(악보에 글리산도 표시가 있으면 감점 안 함)을 기록.
7. **판정**: `tolC`(±cent), `tolMs`(±ms) 안이면 정확 → 음표 색칠(초록/주황/빨강) → 결과 화면과 코칭 문장 생성.

## 5. 단계별 로드맵

1. ✅ 시안과 같은 화면(튜너·박자기, 아래 버튼 줄, 악보 화면 떠 있는 박스, 결과 카드, 악기별 맞춤 모드)
2. ✅ 실시간 음정·박자 판정, 음표 색칠, 결과·코칭·기록, 기본 연습곡 161곡, 오프라인·안드로이드 앱
3. ☐ 결과 화면: 날짜별 연습 시간 막대, 곡별 목표(예: 음정 90%) 표시
4. ☐ 이어폰 전용 모드(클릭 거르기 끄고 판정 범위 자동 조정), 1m 거리 마이크 감도 자동 맞춤
5. ☐ 지연을 더 줄여야 하면 AudioWorklet로 분석을 옮기고, 그래도 부족하면 안드로이드 네이티브(Oboe + C++) 분석 모듈을 WebView에 연결
