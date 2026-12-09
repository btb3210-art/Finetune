# Original practice exercises (written from scratch) + public-domain melodies, as MusicXML.
import json, re, html
DIV = 4
DUR = {'w':(16,'whole'),'h':(8,'half'),'q':(4,'quarter'),'e':(2,'eighth'),'s':(1,'16th')}
STEPS = 'CDEFGAB'
def pitch_xml(p):
    m = re.match(r'^([A-G])(##|#|bb|b)?(\d)$', p); st, acc, o = m.groups()
    alt = {'##':2,'#':1,'b':-1,'bb':-2}.get(acc, 0)
    return f'<pitch><step>{st}</step>{f"<alter>{alt}</alter>" if alt else ""}<octave>{o}</octave></pitch>'
def note_xml(tok, state):
    m = re.match(r'^(r|[A-G](?:##|#|bb|b)?\d):([whqes])(\.?)(~?)([()]?)$', tok); assert m, tok
    p, d, dot, tie, slur = m.groups()
    ln, typ = DUR[d]; ln = int(ln*1.5) if dot else ln
    x = '<note>' + ('<rest/>' if p == 'r' else pitch_xml(p)) + f'<duration>{ln}</duration>'
    stop = state.get('tie') and p != 'r'
    if stop: x += '<tie type="stop"/>'
    if tie: x += '<tie type="start"/>'
    x += f'<voice>1</voice><type>{typ}</type>' + ('<dot/>' if dot else '')
    n = ''
    if stop: n += '<tied type="stop"/>'
    if tie: n += '<tied type="start"/>'
    if slur == '(': n += '<slur type="start" number="1"/>'
    if slur == ')': n += '<slur type="stop" number="1"/>'
    if n: x += f'<notations>{n}</notations>'
    state['tie'] = bool(tie)
    return x + '</note>', ln
def build(title, inst, measures, key=0, time=(4,4), tempo=80, pickup=False, sub=''):
    trumpet = inst == 'trumpet'
    sign, line = {'trumpet':('G',2),'violin':('G',2),'viola':('C',3)}.get(inst, ('F',4))
    clef = f'<clef><sign>{sign}</sign><line>{line}</line></clef>'
    tr = '<transpose><diatonic>-1</diatonic><chromatic>-2</chromatic></transpose>' if trumpet else ''
    state = {}; out = ''; cur_key = key
    for i, ms in enumerate(measures):
        if isinstance(ms, str): ms = {'n': ms}
        num = i if pickup else i + 1
        out += f'<measure number="{num}"{" implicit=\"yes\"" if pickup and i == 0 else ""}>'
        if i == 0:
            out += f'<attributes><divisions>{DIV}</divisions><key><fifths>{key}</fifths></key><time><beats>{time[0]}</beats><beat-type>{time[1]}</beat-type></time>{clef}{tr}</attributes>'
            out += f'<direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>{tempo}</per-minute></metronome></direction-type><sound tempo="{tempo}"/></direction>'
        if 'key' in ms and ms['key'] != cur_key:
            out += f'<attributes><key><fifths>{ms["key"]}</fifths></key></attributes>'; cur_key = ms['key']
        if ms.get('words'):
            out += f'<direction placement="above"><direction-type><words font-weight="bold">{html.escape(ms["words"])}</words></direction-type></direction>'
        total = 0
        for t in ms['n'].split():
            x, ln = note_xml(t, state); out += x; total += ln
        full = time[0]*16//time[1]
        assert total == full or (pickup and i == 0) or i == len(measures)-1 and total < full, (title, i, total, ms['n'])
        if i == len(measures) - 1: out += '<barline location="right"><bar-style>light-heavy</bar-style></barline>'
        out += '</measure>'
    part = {'trumpet':'Trumpet in Bb','violin':'Violin','viola':'Viola','cello':'Violoncello'}.get(inst, 'Trombone')
    return (f'<?xml version="1.0" encoding="UTF-8"?><score-partwise version="3.1"><work><work-title>{html.escape(title)}</work-title></work>'
            f'<identification><creator type="composer">{html.escape(sub or "파인튠 기본 연습곡")}</creator></identification>'
            f'<part-list><score-part id="P1"><part-name>{part}</part-name></score-part></part-list><part id="P1">{out}</part></score-partwise>')

def scale_notes(root, octv, letters_acc, n=8):
    # letters_acc: list of 7 note names with accidentals in scale order starting at root, e.g. ['F','G','A','Bb','C','D','E']
    res = []; o = octv; prev = None
    for i in range(n):
        name = letters_acc[i % 7]; L = name[0]
        if prev is not None and STEPS.index(L) < STEPS.index(prev): o += 1
        res.append(f'{name}{o}'); prev = L
    return res
SCALES = {
 'C':['C','D','E','F','G','A','B'], 'F':['F','G','A','Bb','C','D','E'], 'G':['G','A','B','C','D','E','F#'],
 'Bb':['Bb','C','D','Eb','F','G','A'], 'D':['D','E','F#','G','A','B','C#'], 'Eb':['Eb','F','G','Ab','Bb','C','D'],
 'Ab':['Ab','Bb','C','Db','Eb','F','G'], 'A':['A','B','C#','D','E','F#','G#'], 'E':['E','F#','G#','A','B','C#','D#'],
 'Db':['Db','Eb','F','Gb','Ab','Bb','C'],
 # harmonic minor (raised 7th)
 'Am':['A','B','C','D','E','F','G#'], 'Dm':['D','E','F','G','A','Bb','C#'], 'Em':['E','F#','G','A','B','C','D#'],
 'Gm':['G','A','Bb','C','D','Eb','F#'], 'Cm':['C','D','Eb','F','G','Ab','B'], 'Fm':['F','G','Ab','Bb','C','Db','E'] }
FIFTHS = {'C':0,'F':-1,'G':1,'Bb':-2,'D':2,'Eb':-3,'Ab':-4,'A':3,'E':4,'Db':-5,'Am':0,'Dm':-1,'Em':1,'Gm':-2,'Cm':-3,'Fm':-4}
KEYKO = {'C':'다장조','F':'바장조','G':'사장조','Bb':'내림나장조','D':'라장조','Eb':'내림마장조','Ab':'내림가장조','A':'가장조','E':'마장조','Db':'내림라장조',
         'Am':'가단조','Dm':'라단조','Em':'마단조','Gm':'사단조','Cm':'다단조','Fm':'바단조'}

def longtone(notes, words=None):
    ms = []
    for i, n in enumerate(notes):
        ms.append({'n': f'{n}:w', 'words': (words[i] if words else None)}); ms.append('r:w')
    return ms
def lipslur2(pairs):
    ms = []
    for w, lo, hi in pairs:
        ms += [{'n': f'{lo}:h( {hi}:h)', 'words': w}, f'{lo}:h( {hi}:h)', f'{hi}:h( {lo}:h)', f'{lo}:w', 'r:w']
    return ms
def lipslur3(tris):
    ms = []
    for w, a, b, c in tris:
        ms += [{'n': f'{a}:q( {b}:q {c}:q {b}:q)', 'words': w}, f'{a}:q( {b}:q {c}:q {b}:q)', f'{a}:w', 'r:w']
    return ms
def scales(keys):
    ms = []
    for k, o in keys:
        s = scale_notes(k, o, SCALES[k]); up = s; dn = s[::-1]
        ms += [{'n': ' '.join(f'{x}:q' for x in up[:4]), 'key': FIFTHS[k], 'words': KEYKO[k]}, ' '.join(f'{x}:q' for x in up[4:]),
               ' '.join(f'{x}:q' for x in dn[:4]), ' '.join(f'{x}:q' for x in dn[4:7]) + f' {dn[7]}:q', f'{s[0]}:w', 'r:w']
    return ms
def arps(keys):
    ms = []
    for k, o in keys:
        s = scale_notes(k, o, SCALES[k])
        ms += [{'n': f'{s[0]}:q {s[2]}:q {s[4]}:q {s[7]}:q', 'key': FIFTHS[k], 'words': KEYKO[k]}, f'{s[4]}:q {s[2]}:q {s[0]}:h', f'{s[0]}:q {s[2]}:q {s[4]}:q {s[7]}:q', f'{s[7]}:q {s[4]}:q {s[2]}:q {s[0]}:q', f'{s[0]}:w', 'r:w']
    return ms
def dyn_longtone(notes):
    ms = []
    for n in notes:
        ms += [{'n': f'{n}:w~', 'words': 'p → f'}, {'n': f'{n}:w', 'words': 'f → p'}, 'r:w']
    return ms
def tonguing(notes):
    ms = []
    for n in notes:
        ms += [' '.join([f'{n}:q']*4), ' '.join([f'{n}:e']*8), f'{n}:h r:h']
    return ms

pieces = []
SRC = {}
def add(pid, inst, cat, level, title, measures, desc, **kw):
    SRC[pid] = {'m': measures, 'key': kw.get('key', 0), 'pickup': kw.get('pickup', False)}
    sub = kw.pop('sub', '')
    pieces.append({'id': pid, 'inst': inst, 'cat': cat, 'level': level, 'title': title, 'desc': desc, 'xml': build(title, inst, measures, sub=sub, **kw)})

# ---------------- Trumpet (written pitch, sounds a major 2nd lower) ----------------
add('tp-long1','trumpet','롱톤','초급','트럼펫 롱톤 1 · 가운데 음역',
    longtone(['C4','D4','E4','F4','G4','A4','B4','C5','B4','A4','G4','F4','E4','D4','C4']), '한 음을 4박 동안 흔들림 없이. 튜너를 보며 중심을 맞추세요.', tempo=60)
add('tp-long2','trumpet','롱톤','초중급','트럼펫 롱톤 2 · 반음씩 내려가기',
    longtone(['G4','F#4','F4','E4','Eb4','D4','C#4','C4','B3','Bb3','A3','Ab3','G3','F#3']), '반음씩 내려가며 낮은 음역 소리 만들기.', tempo=60)
add('tp-slur1','trumpet','립 슬러','초급','트럼펫 립 슬러 1 · 두 음',
    lipslur2([('0',  'C4','G4'),('2','B3','F#4'),('1','Bb3','F4'),('1-2','A3','E4'),('2-3','Ab3','Eb4'),('1-3','G3','D4'),('1-2-3','F#3','C#4')]),
    '위에 적힌 밸브를 누른 채 입술만으로 두 음을 오가기. 슬러로 부드럽게.', tempo=72)
add('tp-slur2','trumpet','립 슬러','중급','트럼펫 립 슬러 2 · 세 음',
    lipslur3([('0','C4','G4','C5'),('2','B3','F#4','B4'),('1','Bb3','F4','Bb4'),('1-2','A3','E4','A4'),('2-3','Ab3','Eb4','Ab4'),('1-3','G3','D4','G4'),('1-2-3','F#3','C#4','F#4')]),
    '같은 밸브로 세 음을 오르내리기. 높은 음에서 힘 대신 바람 속도로.', tempo=72)
add('tp-scale','trumpet','스케일','초중급','트럼펫 장음계 6개 (한 옥타브)',
    scales([('C',4),('F',4),('G',3),('Bb',3),('D',4),('Eb',4)]), '다·바·사·내림나·라·내림마장조. 처음엔 느리게, 고른 소리로.', tempo=80)
add('tp-arp','trumpet','아르페지오','초중급','트럼펫 아르페지오 (1-3-5-8)',
    arps([('C',4),('F',4),('G',3),('Bb',3),('D',4),('Eb',4)]), '화음 음을 건너뛰며 음정 감각 익히기.', tempo=80)
add('tp-tongue','trumpet','텅잉','초급','트럼펫 텅잉 · 4분·8분 반복',
    tonguing(['C4','D4','E4','F4','G4']), '"투" 발음으로 또렷하게. 메트로놈에 정확히 맞추기.', tempo=80)
add('tp-third','trumpet','음정','중급','트럼펫 3도 음정 (다장조)',
    ['C4:q E4:q D4:q F4:q','E4:q G4:q F4:q A4:q','G4:q B4:q A4:q C5:q','B4:q D5:q C5:h','C5:q A4:q B4:q G4:q','A4:q F4:q G4:q E4:q','F4:q D4:q E4:q C4:q','D4:q B3:q C4:h'],
    '3도씩 건너뛰며 정확한 음 찾기.', tempo=76)
add('tp-chrom','trumpet','반음계','중급','트럼펫 반음계 (C4–C5)',
    ['C4:e C#4:e D4:e D#4:e E4:e F4:e F#4:e G4:e','G#4:e A4:e A#4:e B4:e C5:h','C5:e B4:e Bb4:e A4:e Ab4:e G4:e Gb4:e F4:e','E4:e Eb4:e D4:e Db4:e C4:h'],
    '밸브와 혀를 정확히 맞추기.', tempo=72)
add('tp-twinkle','trumpet','쉬운 곡','초급','반짝반짝 작은 별 (트럼펫)',
    ['C4:q C4:q G4:q G4:q','A4:q A4:q G4:h','F4:q F4:q E4:q E4:q','D4:q D4:q C4:h','G4:q G4:q F4:q F4:q','E4:q E4:q D4:h','G4:q G4:q F4:q F4:q','E4:q E4:q D4:h','C4:q C4:q G4:q G4:q','A4:q A4:q G4:h','F4:q F4:q E4:q E4:q','D4:q D4:q C4:h'],
    '프랑스 민요. 트롬본 버전과 같은 조라서 함께 불 수 있어요.', tempo=90, sub='프랑스 민요')
add('tp-ode','trumpet','쉬운 곡','초급','환희의 송가 (트럼펫)',
    ['E4:q E4:q F4:q G4:q','G4:q F4:q E4:q D4:q','C4:q C4:q D4:q E4:q','E4:q. D4:e D4:h','E4:q E4:q F4:q G4:q','G4:q F4:q E4:q D4:q','C4:q C4:q D4:q E4:q','D4:q. C4:e C4:h',
     'D4:q D4:q E4:q C4:q','D4:q E4:e F4:e E4:q C4:q','D4:q E4:e F4:e E4:q D4:q','C4:q D4:q G3:h','E4:q E4:q F4:q G4:q','G4:q F4:q E4:q D4:q','C4:q C4:q D4:q E4:q','D4:q. C4:e C4:h'],
    '베토벤 교향곡 9번의 주제. 트롬본 버전과 함께 불 수 있어요.', tempo=100, sub='L. v. 베토벤')
add('tp-grace','trumpet','쉬운 곡','초급','어메이징 그레이스 (트럼펫)',
    ['G3:q','C4:h E4:e C4:e','E4:h D4:q','C4:h A3:q','G3:h G3:q','C4:h E4:e C4:e','E4:h D4:q','G4:h.','G4:h E4:q','G4:h E4:e C4:e','E4:h D4:q','C4:h A3:q','G3:h G3:q','C4:h E4:e C4:e','E4:h D4:q','C4:h.~','C4:h'],
    '미국 찬송가 선율(1829). 3/4박자, 못갖춘마디로 시작해요.', tempo=80, time=(3,4), pickup=True, sub='전래 선율 (New Britain)')

# ---------------- Trombone (concert pitch, bass clef) ----------------
add('tb-long1','trombone','롱톤','초급','트롬본 롱톤 1 · 내림나장조',
    longtone(['Bb2','C3','D3','Eb3','F3','G3','A3','Bb3','A3','G3','F3','Eb3','D3','C3','Bb2']), '한 음을 4박 동안 흔들림 없이. 튜너를 보며 슬라이드 위치를 맞추세요.', key=-2, tempo=60)
add('tb-long2','trombone','롱톤','초중급','트롬본 롱톤 2 · 반음씩 내려가기',
    longtone(['F3','E3','Eb3','D3','Db3','C3','B2','Bb2','A2','Ab2','G2','Gb2','F2','E2']), '1포지션에서 7포지션까지 반음씩. 포지션마다 음정 확인.', tempo=60)
add('tb-slur1','trombone','립 슬러','초급','트롬본 립 슬러 1 · 두 음',
    lipslur2([('1포지션','Bb2','F3'),('2포지션','A2','E3'),('3포지션','Ab2','Eb3'),('4포지션','G2','D3'),('5포지션','Gb2','Db3'),('6포지션','F2','C3'),('7포지션','E2','B2')]),
    '슬라이드를 위에 적힌 포지션에 고정하고 입술로만 두 음을 오가기.', tempo=72)
add('tb-slur2','trombone','립 슬러','중급','트롬본 립 슬러 2 · 세 음',
    lipslur3([('1포지션','Bb2','F3','Bb3'),('2포지션','A2','E3','A3'),('3포지션','Ab2','Eb3','Ab3'),('4포지션','G2','D3','G3'),('5포지션','Gb2','Db3','Gb3'),('6포지션','F2','C3','F3'),('7포지션','E2','B2','E3')]),
    '같은 포지션으로 세 음을 오르내리기. 슬라이드는 움직이지 않아요.', tempo=72)
add('tb-scale','trombone','스케일','초중급','트롬본 장음계 6개 (한 옥타브)',
    scales([('Bb',2),('F',2),('Eb',3),('C',3),('Ab',2),('G',2)]), '내림나·바·내림마·다·내림가·사장조. 슬라이드를 빠르고 정확하게.', key=-2, tempo=80)
add('tb-arp','trombone','아르페지오','초중급','트롬본 아르페지오 (1-3-5-8)',
    arps([('Bb',2),('F',2),('Eb',3),('C',3),('Ab',2),('G',2)]), '화음 음을 건너뛰며 음정 감각 익히기.', key=-2, tempo=80)
add('tb-tongue','trombone','텅잉','초급','트롬본 텅잉 · 4분·8분 반복',
    tonguing(['Bb2','C3','D3','Eb3','F3']), '"다" 발음으로 또렷하게. 슬라이드 움직임과 혀를 맞추기.', key=-2, tempo=80)
add('tb-third','trombone','음정','중급','트롬본 3도 음정 (내림나장조)',
    ['Bb2:q D3:q C3:q Eb3:q','D3:q F3:q Eb3:q G3:q','F3:q A3:q G3:q Bb3:q','A3:q C4:q Bb3:h','Bb3:q G3:q A3:q F3:q','G3:q Eb3:q F3:q D3:q','Eb3:q C3:q D3:q Bb2:q','C3:q A2:q Bb2:h'],
    '3도씩 건너뛰며 정확한 음 찾기.', key=-2, tempo=76)
add('tb-chrom','trombone','반음계','중급','트롬본 반음계 (Bb2–Bb3)',
    ['Bb2:e B2:e C3:e C#3:e D3:e D#3:e E3:e F3:e','F#3:e G3:e G#3:e A3:e Bb3:h','Bb3:e A3:e Ab3:e G3:e Gb3:e F3:e E3:e Eb3:e','D3:e Db3:e C3:e B2:e Bb2:h'],
    '포지션을 하나씩 정확히 옮기기.', tempo=72)
add('tb-twinkle','trombone','쉬운 곡','초급','반짝반짝 작은 별 (트롬본)',
    ['Bb2:q Bb2:q F3:q F3:q','G3:q G3:q F3:h','Eb3:q Eb3:q D3:q D3:q','C3:q C3:q Bb2:h','F3:q F3:q Eb3:q Eb3:q','D3:q D3:q C3:h','F3:q F3:q Eb3:q Eb3:q','D3:q D3:q C3:h','Bb2:q Bb2:q F3:q F3:q','G3:q G3:q F3:h','Eb3:q Eb3:q D3:q D3:q','C3:q C3:q Bb2:h'],
    '프랑스 민요. 트럼펫 버전과 같은 조라서 함께 불 수 있어요.', key=-2, tempo=90, sub='프랑스 민요')
add('tb-ode','trombone','쉬운 곡','초급','환희의 송가 (트롬본)',
    ['D3:q D3:q Eb3:q F3:q','F3:q Eb3:q D3:q C3:q','Bb2:q Bb2:q C3:q D3:q','D3:q. C3:e C3:h','D3:q D3:q Eb3:q F3:q','F3:q Eb3:q D3:q C3:q','Bb2:q Bb2:q C3:q D3:q','C3:q. Bb2:e Bb2:h',
     'C3:q C3:q D3:q Bb2:q','C3:q D3:e Eb3:e D3:q Bb2:q','C3:q D3:e Eb3:e D3:q C3:q','Bb2:q C3:q F2:h','D3:q D3:q Eb3:q F3:q','F3:q Eb3:q D3:q C3:q','Bb2:q Bb2:q C3:q D3:q','C3:q. Bb2:e Bb2:h'],
    '베토벤 교향곡 9번의 주제. 트럼펫 버전과 함께 불 수 있어요.', key=-2, tempo=100, sub='L. v. 베토벤')
add('tb-grace','trombone','쉬운 곡','초급','어메이징 그레이스 (트롬본)',
    ['F2:q','Bb2:h D3:e Bb2:e','D3:h C3:q','Bb2:h G2:q','F2:h F2:q','Bb2:h D3:e Bb2:e','D3:h C3:q','F3:h.','F3:h D3:q','F3:h D3:e Bb2:e','D3:h C3:q','Bb2:h G2:q','F2:h F2:q','Bb2:h D3:e Bb2:e','D3:h C3:q','Bb2:h.~','Bb2:h'],
    '미국 찬송가 선율(1829). 3/4박자, 못갖춘마디로 시작해요.', key=-2, time=(3,4), tempo=80, pickup=True, sub='전래 선율 (New Britain)')


INAME0 = {'trumpet':'트럼펫','trombone':'트롬본'}
IPFX0 = {'trumpet':'tp','trombone':'tb'}
# ---------- long tones and tonguing in every key (brass) ----------
LVL = lambda k: '초급' if abs(FIFTHS[k]) <= 1 else ('초중급' if abs(FIFTHS[k]) <= 3 else '중급')
KEYS_BY_INST = {
    'trumpet':  [('F',4),('G',3),('Bb',3),('D',4),('Eb',4),('A',3),('Ab',3),('E',4)],          # written keys (C major = 롱톤 1 · 텅잉)
    'trombone': [('F',2),('Eb',3),('C',3),('Ab',2),('G',2),('D',3),('Db',3),('A',2)],          # concert keys (B♭ major = 롱톤 1 · 텅잉)
}
for inst, keys in KEYS_BY_INST.items():
    nm = INAME0[inst]; pf = IPFX0[inst]
    for k, o in keys:
        sc = scale_notes(k, o, SCALES[k]); kk = f'{KEYKO[k]} ({k.replace("b","♭")})'
        add(f'{pf}-longk-{k}', inst, '롱톤', LVL(k), f'{nm} 롱톤 · {kk}', longtone(sc + sc[-2::-1]),
            f'{KEYKO[k]} 음계를 한 음씩 4박 동안 길게. 조표의 ♯·♭ 음에서 음정이 흔들리지 않는지 튜너로 확인.', key=FIFTHS[k], tempo=60)
        add(f'{pf}-tongk-{k}', inst, '텅잉', LVL(k), f'{nm} 텅잉 · {kk}', tonguing(sc[:5]) + [f'{sc[0]}:w'],
            f'{KEYKO[k]}의 1~5음을 4분음표·8분음표로 반복. 혀는 가볍게, 소리는 길게.', key=FIFTHS[k], tempo=80)

# ---------- more scales: written separately (key changes inside the piece) ----------
add('tp-scale2','trumpet','스케일','중급','트럼펫 장음계 3개 더 (가·내림가·마장조)',
    scales([('A',3),('Ab',3),('E',4)]), '샵·플랫이 많은 조. 손가락(밸브)을 미리 생각하고 천천히.', tempo=76)
add('tp-minor','trumpet','스케일','중급','트럼펫 단음계 4개 (화성 단음계)',
    scales([('Am',3),('Dm',4),('Em',4),('Gm',3)]), '가·라·마·사단조. 7번째 음이 반음 올라가요(♯). 그 음의 음정을 튜너로 꼭 확인.', tempo=76)
add('tb-scale2','trombone','스케일','중급','트롬본 장음계 3개 더 (라·내림라·가장조)',
    scales([('D',3),('Db',3),('A',2)]), '샵·플랫이 많은 조. 포지션을 미리 생각하고 천천히.', key=2, tempo=76)
add('tb-minor','trombone','스케일','중급','트롬본 단음계 4개 (화성 단음계)',
    scales([('Gm',2),('Cm',3),('Dm',3),('Fm',2)]), '사·다·라·바단조. 7번째 음이 반음 올라가요. 그 음의 포지션과 음정을 꼭 확인.', key=-2, tempo=76)

# ---------------- more public-domain melodies: written once for B♭ trumpet, trombone version derived (same concert key) ----------------
NAT = {'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def tr_pitch(p, oct_shift):
    m = re.match(r'^([A-G])(#|b)?(\d)$', p); L, acc, o = m.group(1), m.group(2), int(m.group(3))
    alt = {'#':1,'b':-1}.get(acc, 0); midi = (o+1)*12 + NAT[L] + alt - 2 + 12*oct_shift
    i = STEPS.index(L) - 1; nl = STEPS[i % 7]; no = o - (1 if i < 0 else 0) + oct_shift
    a = midi - ((no+1)*12 + NAT[nl]); assert -2 <= a <= 2, p
    return nl + {-2:'bb',-1:'b',0:'',1:'#',2:'##'}[a] + str(no)
def to_trombone(measures, oct_shift=-1):
    out = []
    for ms in measures:
        d = dict(ms) if isinstance(ms, dict) else {'n': ms}
        d['n'] = ' '.join(t if t.startswith('r:') else re.sub(r'^([A-G][#b]?\d)', lambda m: tr_pitch(m.group(1), oct_shift), t) for t in d['n'].split())
        out.append(d)
    return out
def pair(pid, cat, level, name, measures, desc, key=0, sub='', **kw):
    add('tp-'+pid, 'trumpet', cat, level, f'{name} (트럼펫)', measures, desc, key=key, sub=sub, **kw)
    add('tb-'+pid, 'trombone', cat, level, f'{name} (트롬본)', to_trombone(measures), desc, key=key-2, sub=sub, **kw)

pair('mary','쉬운 곡','초급','메리의 어린 양',
  ['E4:q D4:q C4:q D4:q','E4:q E4:q E4:h','D4:q D4:q D4:h','E4:q G4:q G4:h','E4:q D4:q C4:q D4:q','E4:q E4:q E4:q E4:q','D4:q D4:q E4:q D4:q','C4:w'],
  '세 음으로 시작하는 첫 곡. 소리를 고르게 이어 보세요.', tempo=96, sub='미국 동요 (1830)')
pair('macdonald','쉬운 곡','초급','맥도널드 할아버지',
  ['C4:q C4:q C4:q G3:q','A3:q A3:q G3:h','E4:q E4:q D4:q D4:q','C4:h r:q G3:q','C4:q C4:q C4:q G3:q','A3:q A3:q G3:h','E4:q E4:q D4:q D4:q','C4:w'],
  '낮은 음과 가운데 음을 오가는 연습.', tempo=110, sub='전래 동요')
pair('london','쉬운 곡','초급','런던 다리',
  ['G4:q. A4:e G4:q F4:q','E4:q F4:q G4:h','D4:q E4:q F4:h','E4:q F4:q G4:h','G4:q. A4:e G4:q F4:q','E4:q F4:q G4:h','D4:h G4:h','E4:q C4:h.'],
  '점음표 리듬 익히기.', tempo=100, sub='영국 전래 동요')
pair('jacques','쉬운 곡','초급','프레르 자크 (돌림노래)',
  ['C4:q D4:q E4:q C4:q','C4:q D4:q E4:q C4:q','E4:q F4:q G4:h','E4:q F4:q G4:h','G4:e A4:e G4:e F4:e E4:q C4:q','G4:e A4:e G4:e F4:e E4:q C4:q','C4:q G3:q C4:h','C4:q G3:q C4:h'],
  '두 명이 2마디 간격으로 들어가면 돌림노래가 돼요.', tempo=100, sub='프랑스 민요')
pair('row','쉬운 곡','초급','노를 저어라 (돌림노래)',
  ['C4:q. C4:q.','C4:q D4:e E4:q.','E4:q D4:e E4:q F4:e','G4:h.','C5:e C5:e C5:e G4:e G4:e G4:e','E4:e E4:e E4:e C4:e C4:e C4:e','G4:q F4:e E4:q D4:e','C4:h.'],
  '6/8박자. 두 명이 2마디 간격으로 들어가는 돌림노래.', tempo=120, time=(6,8), sub='영미 전래 동요 (Row, Row, Row Your Boat)')
pair('aura','쉬운 곡','초급','아우라 리',
  ['G4:q C5:q B4:q C5:q','D5:q A4:q D5:h','C5:q B4:q A4:q B4:q','C5:w','G4:q C5:q B4:q C5:q','D5:q A4:q D5:h','C5:q B4:q A4:q B4:q','C5:w',
   'E5:q E5:q E5:h','E5:q E5:q E5:h','E5:q D5:q C5:q D5:q','E5:w','E5:q E5:q F5:q E5:q','D5:q A4:q D5:h','C5:q B4:q A4:q B4:q','C5:w'],
  '느린 레가토 노래. 음과 음 사이를 끊지 말고 이어서.', tempo=76, sub='G. R. 풀턴 (1861)')
pair('jingle','캐럴','초급','징글벨 (후렴)',
  ['E4:q E4:q E4:h','E4:q E4:q E4:h','E4:q G4:q C4:q. D4:e','E4:w','F4:q F4:q F4:q. F4:e','F4:q E4:q E4:q E4:e E4:e','E4:q D4:q D4:q E4:q','D4:h G4:h',
   'E4:q E4:q E4:h','E4:q E4:q E4:h','E4:q G4:q C4:q. D4:e','E4:w','F4:q F4:q F4:q F4:q','F4:q E4:q E4:q E4:e E4:e','G4:q G4:q F4:q D4:q','C4:w'],
  '같은 음 반복으로 텅잉 연습.', tempo=120, sub='J. 피어폰트 (1857)')
pair('silent','캐럴','초중급','고요한 밤 거룩한 밤',
  ['G4:q. A4:e G4:q','E4:h.','G4:q. A4:e G4:q','E4:h.','D5:h D5:q','B4:h.','C5:h C5:q','G4:h.','A4:h A4:q','C5:q. B4:e A4:q','G4:q. A4:e G4:q','E4:h.',
   'A4:h A4:q','C5:q. B4:e A4:q','G4:q. A4:e G4:q','E4:h.','D5:h D5:q','F5:q. D5:e B4:q','C5:h.','E5:h.','C5:q. G4:e E4:q','G4:q. F4:e D4:q','C4:h.~','C4:h.'],
  '6/8박자. 길게 끄는 음에서 음정이 처지지 않게.', tempo=84, time=(6,8), sub='F. X. 그루버 (1818)')
pair('joy','캐럴','초중급','기쁘다 구주 오셨네',
  ['C5:q B4:e. A4:s','G4:q. F4:e','E4:q D4:q','C4:q. G4:e','A4:q. A4:e','B4:q. B4:e','C5:q. C5:e','C5:e B4:e A4:e G4:e','G4:e. F4:s E4:e C5:e','C5:e B4:e A4:e G4:e','G4:e. F4:s E4:e E4:e',
   'E4:e E4:e E4:e E4:s F4:s','G4:q. F4:s E4:s','D4:e D4:e D4:e D4:s E4:s','F4:q. E4:s D4:s','C4:e C5:q A4:e','G4:e. F4:s E4:e F4:e','E4:q D4:q','C4:h'],
  '첫 줄이 장음계를 그대로 내려가요. 음계 연습 후에 불기 좋아요.', tempo=96, time=(2,4), sub='G. F. 헨델 선율, L. 메이슨 편곡 (1839)')
pair('greensleeves','클래식 주제','중급','그린슬리브스',
  ['A4:q','C5:h D5:q','E5:q. F5:e E5:q','D5:h B4:q','G4:q. A4:e B4:q','C5:h A4:q','A4:q. G#4:e A4:q','B4:h G#4:q','E4:h A4:q','C5:h D5:q','E5:q. F5:e E5:q','D5:h B4:q','G4:q. A4:e B4:q','C5:q. B4:e A4:q','G#4:q. F#4:e G#4:q','A4:h.','A4:h.',
   'G5:h.','G5:q. F#5:e E5:q','D5:h B4:q','G4:q. A4:e B4:q','C5:h A4:q','A4:q. G#4:e A4:q','B4:h G#4:q','E4:h.','G5:h.','G5:q. F#5:e E5:q','D5:h B4:q','G4:q. A4:e B4:q','C5:q. B4:e A4:q','G#4:q. F#4:e G#4:q','A4:h.'],
  '단조 3/4박자. 올림표(♯)가 붙는 음의 음정에 주의.', tempo=108, time=(3,4), pickup=True, sub='영국 전래 선율 (16세기)')
pair('minuet','클래식 주제','중급','미뉴에트 G장조',
  ['D5:q G4:e A4:e B4:e C5:e','D5:q G4:q G4:q','E5:q C5:e D5:e E5:e F#5:e','G5:q G4:q G4:q','C5:q D5:e C5:e B4:e A4:e','B4:q C5:e B4:e A4:e G4:e','F#4:q G4:e A4:e B4:e G4:e','A4:h.',
   'D5:q G4:e A4:e B4:e C5:e','D5:q G4:q G4:q','E5:q C5:e D5:e E5:e F#5:e','G5:q G4:q G4:q','C5:q D5:e C5:e B4:e A4:e','B4:q C5:e B4:e A4:e G4:e','A4:q B4:e A4:e G4:e F#4:e','G4:h.'],
  '바흐 「안나 막달레나를 위한 음악 수첩」 수록 곡(C. 페촐트 작). 8분음표를 고르게.', key=1, tempo=100, time=(3,4), sub='C. 페촐트 (1677–1733)')
pair('canon','클래식 주제','중급','캐논 주제',
  ['E5:h D5:h','C5:h B4:h','A4:h G4:h','A4:h B4:h','C5:q E5:q G5:q F5:q','E5:q C5:q E5:q D5:q','C5:q A4:q C5:q G4:q','F4:q A4:q G4:q F4:q','E5:h D5:h','C5:h B4:h','A4:h G4:h','A4:h B4:h','C5:w'],
  '앞 4마디는 긴 음으로 음정, 뒤 4마디는 도약 연습.', tempo=72, sub='J. 파헬벨 (1653–1706)')
pair('largo','클래식 주제','초중급','라르고 주제 (신세계 교향곡)',
  ['E4:q. G4:e G4:h','E4:q. D4:e C4:h','D4:q E4:q G4:q E4:q','D4:w','E4:q. G4:e G4:h','E4:q. D4:e C4:h','D4:q E4:q D4:q C4:q','C4:w'],
  '아주 느리게. 한 호흡에 2마디씩 노래하듯.', tempo=60, sub='A. 드보르작 (1841–1904)')

# ---------- more original exercises for brass (trumpet written once, trombone derived) ----------
pair('long3','롱톤','중급','롱톤 3 · 크레셴도·디미누엔도',
  dyn_longtone(['C4','E4','G4','C5','G4','E4','C4']),
  '작게 시작해 2마디 동안 점점 크게, 다시 2마디 동안 점점 작게. 소리가 커지고 작아져도 튜너 바늘은 가운데에 있어야 해요.', tempo=60)
INT45 = [{'n':'C4:q F4:q D4:q G4:q','words':'4도'},'E4:q A4:q G4:q C5:q','C5:q G4:q A4:q E4:q','G4:q D4:q F4:q C4:q','C4:w',
   {'n':'C4:q G4:q D4:q A4:q','words':'5도'},'E4:q B4:q F4:q C5:q','C5:q F4:q A4:q D4:q','G4:q C4:q B4:q E4:q','C4:w']
pair('int45','음정','중급','4도·5도 음정', INT45,
  '넓게 건너뛰는 음을 미리 귀로 떠올린 뒤 내기. 첫 소리가 바로 맞는지 튜너로 확인하세요.', tempo=72)
pair('rhythm1','리듬','초급','리듬 연습 1 · 점음표와 쉼표',
  ['C4:q. D4:e E4:q. F4:e','G4:h r:h','G4:q. F4:e E4:q. D4:e','C4:h r:h','C4:e C4:e D4:q E4:e E4:e F4:q','G4:q r:q G4:q r:q','G4:e F4:e E4:e D4:e C4:q r:q','C4:w'],
  '점4분음표는 길게, 뒤의 8분음표는 짧게. 쉼표에서도 박을 세며 메트로놈에 맞추기.', tempo=80)
pair('rhythm2','리듬','중급','리듬 연습 2 · 당김음',
  ['C4:e E4:q E4:e G4:h','G4:e F4:q F4:e E4:h','E4:e D4:q D4:e C4:h','r:e C4:q C4:e D4:e E4:q.','C4:e E4:q E4:e G4:h','G4:e F4:q F4:e E4:h','D4:e E4:q D4:e C4:h','C4:w'],
  '박과 박 사이에서 시작하는 음(당김음)을 또렷하게. 메트로놈의 쪼개기(8분음표)를 켜면 쉬워요.', tempo=72)
pair('artic','아티큘레이션','초중급','슬러와 텅잉 번갈아',
  ['C4:q( D4:q E4:q F4:q)','G4:q F4:q E4:q D4:q','C4:e( D4:e) E4:e( F4:e) G4:e( A4:e) G4:q','F4:e E4:e D4:e E4:e C4:h','E4:q( F4:q G4:q A4:q)','B4:q A4:q G4:q F4:q','E4:e( F4:e) G4:e( A4:e) B4:e( C5:e) B4:q','C5:w'],
  '곡선(슬러)이 있는 음은 혀를 쓰지 않고 이어서, 없는 음은 하나씩 혀로 끊어서.', tempo=80)
FLEX = [{'n':'C4:e( G4:e C5:e G4:e C4:e G4:e C5:e G4:e)','words':'0'},'C4:w',{'n':'B3:e( F#4:e B4:e F#4:e B3:e F#4:e B4:e F#4:e)','words':'2'},'B3:w',
   {'n':'Bb3:e( F4:e Bb4:e F4:e Bb3:e F4:e Bb4:e F4:e)','words':'1'},'Bb3:w',{'n':'A3:e( E4:e A4:e E4:e A3:e E4:e A4:e E4:e)','words':'1-2'},'A3:w']
add('tp-flex','trumpet','립 슬러','중급','트럼펫 립 슬러 3 · 빠른 오르내림', FLEX,
  '립 슬러 2를 8분음표로 빠르게. 위에 적힌 밸브를 누른 채 바람 속도만 바꾸기.', tempo=66)
add('tb-flex','trombone','립 슬러','중급','트롬본 립 슬러 3 · 빠른 오르내림',
  [dict(m, words={'0':'1포지션','2':'2포지션','1':'3포지션','1-2':'4포지션'}[m['words']]) if m.get('words') else m for m in to_trombone(FLEX)],
  '립 슬러 2를 8분음표로 빠르게. 위에 적힌 포지션에 슬라이드를 고정하고 바람 속도만 바꾸기.', key=-2, tempo=66)
pair('butterfly','쉬운 곡','초급','나비야 (Lightly Row)',
  ['G4:q E4:q E4:h','F4:q D4:q D4:h','C4:q D4:q E4:q F4:q','G4:q G4:q G4:h','G4:q E4:q E4:h','F4:q D4:q D4:h','C4:q E4:q G4:q G4:q','E4:q E4:q E4:h',
   'D4:q D4:q D4:q D4:q','D4:q E4:q F4:h','E4:q E4:q E4:q E4:q','E4:q F4:q G4:h','G4:q E4:q E4:h','F4:q D4:q D4:h','C4:q E4:q G4:q G4:q','C4:w'],
  '다섯 음(도~솔)만 쓰는 첫 곡. 같은 음이 이어질 때 혀로 가볍게 끊어 주세요.', tempo=96, sub='독일 민요')
pair('hotcross','쉬운 곡','초급','핫 크로스 번',
  ['E4:q D4:q C4:h','E4:q D4:q C4:h','C4:e C4:e C4:e C4:e D4:e D4:e D4:e D4:e','E4:q D4:q C4:h'],
  '세 음으로 된 아주 짧은 곡. 8분음표는 혀를 짧고 가볍게.', tempo=88, sub='영국 전래 동요')
pair('clair','쉬운 곡','초급','달빛 아래서 (Au clair de la lune)',
  ['C4:q C4:q C4:q D4:q','E4:h D4:h','C4:q E4:q D4:q D4:q','C4:w','C4:q C4:q C4:q D4:q','E4:h D4:h','C4:q E4:q D4:q D4:q','C4:w',
   'D4:q D4:q D4:q D4:q','A3:h A3:h','D4:q C4:q B3:q A3:q','G3:w','C4:q C4:q C4:q D4:q','E4:h D4:h','C4:q E4:q D4:q D4:q','C4:w'],
  '가운데 부분에서 낮은 음으로 내려갈 때 소리가 작아지지 않게.', tempo=92, sub='프랑스 민요 (18세기)')
pair('yankee','쉬운 곡','초급','양키 두들',
  ['C4:q C4:q D4:q E4:q','C4:q E4:q D4:q G3:q','C4:q C4:q D4:q E4:q','C4:h B3:h','C4:q C4:q D4:q E4:q','F4:q E4:q D4:q C4:q','B3:q G3:q A3:q B3:q','C4:h C4:h'],
  '빠르고 경쾌하게. 4분음표를 모두 같은 길이로.', tempo=112, sub='미국 민요 (18세기)')
pair('saints','쉬운 곡','초중급','성자의 행진',
  ['r:q C4:q E4:q F4:q','G4:w','r:q C4:q E4:q F4:q','G4:w','r:q C4:q E4:q F4:q','G4:h E4:h','C4:h E4:h','D4:w',
   'r:q E4:q E4:q D4:q','C4:h. C4:q','E4:h G4:h','G4:q F4:h.','r:q E4:q F4:q G4:q','E4:h C4:h','D4:h D4:h','C4:w'],
  '쉼표 다음 박에서 들어가는 연습. 긴 음(온음표)은 4박 끝까지.', tempo=104, sub='미국 흑인 영가')

# ---------------- strings: written for violin, viola = a fifth lower, cello = an octave below viola ----------------
def tr_gen(p, letters, semis):
    m = re.match(r'^([A-G])(#|b)?(\d)$', p); L, acc, o = m.group(1), m.group(2), int(m.group(3))
    midi = (o+1)*12 + NAT[L] + {'#':1,'b':-1}.get(acc, 0) + semis
    i = STEPS.index(L) + letters; nl = STEPS[i % 7]; no = o + i // 7
    a = midi - ((no+1)*12 + NAT[nl]); assert -2 <= a <= 2, (p, letters, semis)
    return nl + {-2:'bb',-1:'b',0:'',1:'#',2:'##'}[a] + str(no)
def tr_meas(measures, letters, semis):
    out = []
    for ms in measures:
        d = dict(ms) if isinstance(ms, dict) else {'n': ms}
        if 'key' in d: d['key'] = d['key'] + {0:0, 1:2, -4:-1, -11:-1}[letters]   # only the shifts used below
        d['n'] = ' '.join(t if t.startswith('r:') else re.sub(r'^([A-G][#b]?\d)', lambda m: tr_gen(m.group(1), letters, semis), t) for t in d['n'].split())
        out.append(d)
    return out
SNAME = {'violin':'바이올린','viola':'비올라','cello':'첼로'}
SPFX = {'violin':'vn','viola':'va','cello':'vc'}
def strings(pid, cat, level, name, vn_measures, desc, key, **kw):
    for inst, letters, semis, dk in (('violin',0,0,0), ('viola',-4,-7,-1), ('cello',-11,-19,-1)):
        ms = vn_measures if inst == 'violin' else tr_meas(vn_measures, letters, semis)
        add(f'{SPFX[inst]}-{pid}', inst, cat, level, name.replace('{i}', SNAME[inst]), ms, desc, key=key+(0 if pid in ('open','bow1','cross') else dk), **kw)

strings('open','개방현','초급','{i} 개방현 롱톤',
  [{'n':'G3:w','words':'4번 줄'},'G3:w',{'n':'D4:w','words':'3번 줄'},'D4:w',{'n':'A4:w','words':'2번 줄'},'A4:w',{'n':'E5:w','words':'1번 줄'},'E5:w','A4:w','D4:w','G3:w~','G3:w'],
  '활을 끝까지 고르게 쓰며 한 음을 길게. 줄을 바꿀 때 소리가 끊기거나 흔들리지 않게. 개방현은 튜너로 줄 조율 확인용으로도 좋아요.', key=0, tempo=60)
strings('finger','음정','초급','{i} 손가락 자리 익히기 (1포지션)',
  [{'n':'D4:h E4:h','words':'개방현 + 한 음'},'D4:h E4:h',{'n':'D4:q E4:q F#4:h','words':'+ 두 음'},'F#4:q E4:q D4:h',{'n':'D4:q E4:q F#4:q G4:q','words':'+ 세 음'},'G4:q F#4:q E4:q D4:q',
   {'n':'A4:h B4:h','words':'다음 줄: 개방현 + 한 음'},'A4:h B4:h','A4:q B4:q C#5:h','C#5:q B4:q A4:h','A4:q B4:q C#5:q D5:q','D5:q C#5:q B4:q A4:q','D4:w'],
  '손가락을 하나씩 더해 가며 같은 자리를 반복해서 짚기. 현악기 모드를 켜면 "첫 착지 음정"으로 처음 짚은 자리가 맞는지 볼 수 있어요.', key=2, tempo=72)
strings('ring','음정','초중급','{i} 공명음 맞추기',
  [{'n':'G3:q A3:q B3:q C#4:q','words':'올라가서'},{'n':'D4:w','words':'옆 개방현과 같은 음'},'D4:q E4:q F#4:q G4:q',{'n':'G4:w','words':'개방현이 함께 울림'},'D4:q E4:q F#4:q G4:q',{'n':'A4:w','words':'옆 개방현과 같은 음'},
   'A4:q B4:q C#5:q D5:q',{'n':'D5:w','words':'개방현이 함께 울림'},'D5:q C#5:q B4:q A4:q','G4:q F#4:q E4:q D4:q','D4:w'],
  '맞는 자리를 짚으면 옆의 개방현이 함께 울려요. 귀로 울림을 찾고, 튜너로 확인하세요.', key=2, tempo=66)
strings('scale1','스케일','초급','{i} 장음계 한 옥타브',
  ['D4:h E4:h','F#4:h G4:h','A4:h B4:h','C#5:h D5:h','D5:h C#5:h','B4:h A4:h','G4:h F#4:h','E4:h D4:h',
   'D4:q E4:q F#4:q G4:q','A4:q B4:q C#5:q D5:q','D5:q C#5:q B4:q A4:q','G4:q F#4:q E4:q D4:q','D4:w'],
  '2분음표로 한 번, 4분음표로 한 번. 반음 자리(3–4음, 7–8음)에서 손가락을 붙여 짚기.', key=2, tempo=72)
strings('scale2','스케일','중급','{i} 장음계 두 옥타브',
  ['G3:q A3:q B3:q C4:q','D4:q E4:q F#4:q G4:q','A4:q B4:q C5:q D5:q','E5:q F#5:q G5:h','G5:q F#5:q E5:q D5:q','C5:q B4:q A4:q G4:q','F#4:q E4:q D4:q C4:q','B3:q A3:q G3:h','G3:w'],
  '가장 낮은 개방현부터 두 옥타브. 줄을 넘어갈 때도 음정이 끊기지 않게.', key=1, tempo=72)
for pid, cat, lvl, nm, src_id, desc, kw in [
    ('twinkle','쉬운 곡','초급','반짝반짝 작은 별 ({i})','tp-twinkle','프랑스 민요. 첫 곡으로 개방현과 손가락 자리 확인.', dict(tempo=90, sub='프랑스 민요')),
    ('ode','쉬운 곡','초급','환희의 송가 ({i})','tp-ode','베토벤 교향곡 9번의 주제.', dict(tempo=96, sub='L. v. 베토벤')),
    ('aura','쉬운 곡','초급','아우라 리 ({i})','tp-aura','긴 활로 레가토. 음과 음 사이를 끊지 말고.', dict(tempo=76, sub='G. R. 풀턴 (1861)')),
    ('silent','캐럴','초중급','고요한 밤 거룩한 밤 ({i})','tp-silent','6/8박자. 긴 음에서 음정이 처지지 않게.', dict(tempo=84, time=(6,8), sub='F. X. 그루버 (1818)')),
    ('minuet','클래식 주제','중급','미뉴에트 G장조 ({i})','tp-minuet','C. 페촐트 작. 8분음표를 고른 활로.', dict(tempo=100, time=(3,4), sub='C. 페촐트 (1677–1733)')),
    ('canon','클래식 주제','중급','캐논 주제 ({i})','tp-canon','앞은 긴 음으로 음정, 뒤는 손가락 이동 연습.', dict(tempo=72, sub='J. 파헬벨 (1653–1706)')),
    ('hotcross','쉬운 곡','초급','핫 크로스 번 ({i})','tp-hotcross','세 음 곡. 8분음표는 활을 짧게.', dict(tempo=88, sub='영국 전래 동요')),
    ('mary','쉬운 곡','초급','메리의 어린 양 ({i})','tp-mary','세 음으로 시작하는 첫 곡. 활을 고르게.', dict(tempo=96, sub='미국 동요 (1830)')),
    ('butterfly','쉬운 곡','초급','나비야 (Lightly Row) ({i})','tp-butterfly','한 줄 안에서 손가락 네 개를 모두 쓰는 곡.', dict(tempo=96, sub='독일 민요')),
    ('jacques','쉬운 곡','초급','프레르 자크 ({i})','tp-jacques','두 명이 2마디 간격으로 들어가면 돌림노래.', dict(tempo=100, sub='프랑스 민요')),
    ('clair','쉬운 곡','초급','달빛 아래서 ({i})','tp-clair','낮은 줄로 넘어가는 부분에서 음정 확인.', dict(tempo=92, sub='프랑스 민요 (18세기)')),
    ('saints','쉬운 곡','초중급','성자의 행진 ({i})','tp-saints','쉼표 다음 박에서 활을 시작하는 연습.', dict(tempo=104, sub='미국 흑인 영가')),
    ('jingle','캐럴','초급','징글벨 (후렴) ({i})','tp-jingle','같은 음을 짧은 활로 반복.', dict(tempo=120, sub='J. 피어폰트 (1857)')),
    ('largo','클래식 주제','초중급','라르고 주제 (신세계 교향곡) ({i})','tp-largo','아주 느리게, 긴 활로 노래하듯.', dict(tempo=60, sub='A. 드보르작 (1841–1904)')),
    ('greensleeves','클래식 주제','중급','그린슬리브스 ({i})','tp-greensleeves','단조 3/4박자. 올림표(♯) 음의 자리를 정확히.', dict(tempo=108, time=(3,4), sub='영국 전래 선율 (16세기)')),
]:
    src = SRC[src_id]
    shift = (0,0,0) if pid == 'minuet' else (1,2,2)      # trumpet C major -> violin D major (minuet stays in G)
    vn = tr_meas(src['m'], shift[0], shift[1]) if shift[0] else src['m']
    strings(pid, cat, lvl, nm, vn, desc, key=src['key'] + shift[2], pickup=src.get('pickup', False), **kw)

# ---------- more string exercises (violin written, viola/cello derived) ----------
strings('bow1','활 쓰기','초급','{i} 개방현 리듬 활쓰기',
  [{'n':'D4:q D4:q D4:q D4:q','words':'4분음표'},{'n':'D4:e D4:e D4:e D4:e D4:e D4:e D4:e D4:e','words':'8분음표'},{'n':'D4:s D4:s D4:s D4:s D4:s D4:s D4:s D4:s D4:h','words':'16분음표'},
   'A4:q A4:q A4:q A4:q','A4:e A4:e A4:e A4:e A4:e A4:e A4:e A4:e','A4:s A4:s A4:s A4:s A4:s A4:s A4:s A4:s A4:h',
   'G3:q G3:q G3:q G3:q','G3:e G3:e G3:e G3:e G3:e G3:e G3:e G3:e','G3:s G3:s G3:s G3:s G3:s G3:s G3:s G3:s G3:h',
   'E5:q E5:q E5:q E5:q','E5:e E5:e E5:e E5:e E5:e E5:e E5:e E5:e','E5:s E5:s E5:s E5:s E5:s E5:s E5:s E5:s E5:h','D4:w'],
  '왼손은 쉬고 오른손(활)만. 음이 짧아질수록 활을 조금만, 활 가운데에서.', key=0, tempo=72)
strings('cross','줄 넘기기','초중급','{i} 줄 넘기기 (개방현)',
  [{'n':'G3:e D4:e G3:e D4:e G3:e D4:e G3:e D4:e','words':'4·3번 줄'},'G3:e D4:e G3:e D4:e D4:h',{'n':'D4:e A4:e D4:e A4:e D4:e A4:e D4:e A4:e','words':'3·2번 줄'},'D4:e A4:e D4:e A4:e A4:h',
   {'n':'A4:e E5:e A4:e E5:e A4:e E5:e A4:e E5:e','words':'2·1번 줄'},'A4:e E5:e A4:e E5:e E5:h',{'n':'G3:e( D4:e) G3:e( D4:e) D4:e( A4:e) D4:e( A4:e)','words':'두 음씩 이어서'},'A4:e( E5:e) A4:e( E5:e) A4:h','G3:w'],
  '팔꿈치 높이로 줄을 바꾸고, 손목은 부드럽게. 곡선(슬러)이 있는 두 음은 한 활에.', key=0, tempo=72)
strings('scaleG','스케일','초급','{i} 사장조 한 옥타브 (낮은 음역)',
  ['G3:h A3:h','B3:h C4:h','D4:h E4:h','F#4:h G4:h','G4:h F#4:h','E4:h D4:h','C4:h B3:h','A3:h G3:h','G3:q A3:q B3:q C4:q','D4:q E4:q F#4:q G4:q','G4:q F#4:q E4:q D4:q','C4:q B3:q A3:q G3:q','G3:w'],
  '가장 낮은 개방현에서 시작하는 음계. 반음 자리(3–4음, 7–8음)에서 손가락을 붙여 짚기.', key=1, tempo=72)
strings('scaleA','스케일','초중급','{i} 가장조 한 옥타브 (높은 음역)',
  ['A4:q B4:q C#5:q D5:q','E5:q F#5:q G#5:q A5:q','A5:q G#5:q F#5:q E5:q','D5:q C#5:q B4:q A4:q','A4:e B4:e C#5:e D5:e E5:e F#5:e G#5:e A5:e','A5:e G#5:e F#5:e E5:e D5:e C#5:e B4:e A4:e','A4:w'],
  '높은 두 줄에서 하는 음계. 8분음표에서도 손가락을 미리 내려놓기.', key=3, tempo=72)
strings('minor','스케일','중급','{i} 단음계 (화성 단음계)',
  ['D4:h E4:h','F4:h G4:h','A4:h Bb4:h','C#5:h D5:h','D5:h C#5:h','Bb4:h A4:h','G4:h F4:h','E4:h D4:h','D4:q E4:q F4:q G4:q','A4:q Bb4:q C#5:q D5:q','D5:q C#5:q Bb4:q A4:q','G4:q F4:q E4:q D4:q','D4:w'],
  '단조 음계는 손가락 사이가 장조와 달라요. 6–7음 사이가 넓게 벌어지니 튜너로 확인.', key=-1, tempo=66)

# ---------- orchestra themes: short, simplified opening themes of public-domain works (melody only) ----------
def octv(measures, n):
    out = []
    for ms in measures:
        d = dict(ms) if isinstance(ms, dict) else {'n': ms}
        d['n'] = ' '.join(t if t.startswith('r:') else re.sub(r'^([A-G][#b]?)(\d)', lambda m: m.group(1) + str(int(m.group(2)) + n), t) for t in d['n'].split())
        out.append(d)
    return out
ONOTE = ' 짧게 줄인 주제 선율이에요. 실제 파트의 셈여림·꾸밈음·옥타브는 다를 수 있어요.'
INAME = {'trumpet':'트럼펫','trombone':'트롬본','violin':'바이올린','viola':'비올라','cello':'첼로'}
IPFX = {'trumpet':'tp','trombone':'tb','violin':'vn','viola':'va','cello':'vc'}
def orch(pid, title, sub, versions, desc, **kw):
    # versions: {inst: (measures, key)}
    for inst, (ms, key) in versions.items():
        add(f'{IPFX[inst]}-or-{pid}', inst, '오케스트라 주제', '중급', f'{title} ({INAME[inst]})', ms, desc + ONOTE, key=key, sub=sub, **kw)

B5 = ['r:e G4:e G4:e G4:e', 'Eb4:h', 'r:e F4:e F4:e F4:e', 'D4:h~', 'D4:h']       # concert pitch, 2/4
orch('b5', '베토벤 교향곡 5번 1악장 · 시작', 'L. v. 베토벤 (1808)', {
    'trumpet': (tr_meas(B5, 1, 2), -1),
    'trombone': (octv(B5, -1), -3), 'violin': (B5, -3), 'viola': (octv(B5, -1), -3), 'cello': (octv(B5, -2), -3)},
    '"운명" 동기. 8분쉼표에서 숨을 미리 쉬고(활을 미리 준비하고), 세 음을 똑같이 짧고 강하게.', tempo=108, time=(2,4))
HAY = ['C4:e C4:e E4:e E4:e', 'G4:e G4:e E4:q', 'F4:e F4:e D4:e D4:e', 'B3:e B3:e G3:q', 'C4:e C4:e E4:e E4:e', 'G4:e G4:e C5:q', 'A4:e A4:e F#4:e F#4:e', 'G4:e G4:e D4:q']
orch('haydn', '하이든 교향곡 94번 "놀람" 2악장 · 주제', 'F. J. 하이든 (1791)', {
    'trumpet': (tr_meas(HAY, 1, 2), 2), 'trombone': (octv(HAY, -1), 0), 'violin': (HAY, 0), 'viola': (HAY, 0), 'cello': (octv(HAY, -1), 0)},
    '아주 여리게 시작하다가 6마디 끝 음에서 갑자기 크게(놀람!). 8분음표 두 개씩 고르게.', tempo=76, time=(2,4))
EKN = ['G4:q r:e D4:e G4:q r:e D4:e', 'G4:e D4:e G4:e B4:e D5:q r:q', 'C5:q r:e A4:e C5:q r:e A4:e', 'C5:e A4:e F#4:e A4:e D4:q r:q']
orch('ekn', '모차르트 「아이네 클라이네 나흐트무지크」 1악장 · 시작', 'W. A. 모차르트 (1787)', {
    'violin': (EKN, 1), 'viola': (octv(EKN, -1), 1), 'cello': (octv(EKN, -2), 1)},
    '모든 현악기가 함께 연주하는 첫 4마디. 4분음표는 활을 힘 있게 짧게, 쉼표를 정확히.', tempo=120)
M40 = ['Eb5:e D5:e', 'D5:q Eb5:e D5:e D5:q Eb5:e D5:e', 'D5:q Bb5:q r:q Bb5:e A5:e', 'G5:q G5:e F5:e Eb5:q Eb5:e D5:e', 'C5:q C5:q r:h']
orch('m40', '모차르트 교향곡 40번 1악장 · 시작', 'W. A. 모차르트 (1788)', {'violin': (M40, -2)},
    '1바이올린 주제. 8분음표 두 개는 가볍게, 4분음표에서 조금 기대기. 높은 B♭에서 음정 확인.', tempo=100, time=(2,2), pickup=True)
GRI = ['B2:e C#3:e D3:e E3:e F#3:e D3:e F#3:q', 'E#3:e C#3:e E#3:q E3:e C3:e E3:q', 'B2:e C#3:e D3:e E3:e F#3:e D3:e F#3:e B3:e', 'A3:e F#3:e D3:e F#3:e A3:h']
orch('grieg', '그리그 「산속 마왕의 궁전에서」 · 주제', 'E. 그리그 (1875)', {
    'trombone': (GRI, 2), 'cello': (GRI, 2), 'viola': (octv(GRI, 1), 2), 'violin': (octv(GRI, 1), 2)},
    '「페르 귄트」 모음곡. 처음엔 아주 여리고 짧게(첼로·바순이 시작). 반음(E#, C) 음정을 튜너로 확인하고, 익숙해지면 템포를 올려 보세요.', tempo=100)

# ================= every exercise type in all 12 keys, one score each =================
SCALES.update({'Gb':['Gb','Ab','Bb','Cb','Db','Eb','F'], 'B':['B','C#','D#','E','F#','G#','A#'],
  'Bm':['B','C#','D','E','F#','G','A#'], 'F#m':['F#','G#','A','B','C#','D','E#'], 'C#m':['C#','D#','E','F#','G#','A','B#'],
  'G#m':['G#','A#','B','C#','D#','E','F##'], 'Bbm':['Bb','C','Db','Eb','F','Gb','A'], 'Ebm':['Eb','F','Gb','Ab','Bb','Cb','D']})
FIFTHS.update({'Gb':-6,'B':5,'Bm':2,'F#m':3,'C#m':4,'G#m':5,'Bbm':-5,'Ebm':-6})
KEYKO.update({'Gb':'내림사장조','B':'나장조','Bm':'나단조','F#m':'올림바단조','C#m':'올림다단조','G#m':'올림사단조','Bbm':'내림나단조','Ebm':'내림마단조'})
KNAME = lambda k: f'{KEYKO[k]} ({k.replace("m","").replace("b","♭")}{"m" if k.endswith("m") else ""})'
def midi_of(n):
    m = re.match(r'^([A-G])(##|#|bb|b)?(\d)$', n); return (int(m.group(3))+1)*12 + NAT[m.group(1)] + {'##':2,'#':1,'b':-1,'bb':-2}.get(m.group(2), 0)
START = {'trumpet':55, 'trombone':44, 'violin':55, 'viola':48, 'cello':36}     # lowest start note of a one-octave scale (written)
def octave_for(k, inst):
    for o in range(1, 7):
        if START[inst] <= midi_of(scale_notes(k, o, SCALES[k], 1)[0]) <= START[inst] + 11: return o
MAJ12 = {'trumpet':  ['C','F','Bb','Eb','Ab','Db','Gb','B','E','A','D','G'],
         'trombone': ['Bb','Eb','Ab','Db','Gb','B','E','A','D','G','C','F'],
         'violin':   ['G','D','A','E','B','Gb','Db','Ab','Eb','Bb','F','C']}
MAJ12['viola'] = MAJ12['cello'] = ['C','G','D','A','E','B','Gb','Db','Ab','Eb','Bb','F']
MIN12 = ['Am','Em','Bm','F#m','C#m','G#m','Ebm','Bbm','Fm','Cm','Gm','Dm']
def degree_map(measures, k, inst):
    """measures written in C major (naturals only, C4 = degree 0) -> the same pattern in key k"""
    o = octave_for(k, inst); full = scale_notes(k, o - 1, SCALES[k], 7*4)
    def conv(t):
        m = re.match(r'^([A-G])(\d)(:.*)$', t)
        if not m: return t
        d = (int(m.group(2)) - 4)*7 + STEPS.index(m.group(1)); return full[d + 7] + m.group(3)
    out = []
    for ms in measures:
        dd = dict(ms) if isinstance(ms, dict) else {'n': ms}
        dd['n'] = ' '.join(t if t.startswith('r:') else conv(t) for t in dd['n'].split()); dd.pop('key', None); out.append(dd)
    return out
def all_keys(measures_c, keys, inst, oct_shift=0):
    out = []
    for k in keys:
        ms = degree_map(measures_c, k, inst)
        if oct_shift: ms = octv(ms, oct_shift)
        first = dict(ms[0]); first['key'] = FIFTHS[k]; first['words'] = KNAME(k) + (' · ' + first['words'] if first.get('words') else '')
        out += [first] + ms[1:]
    return out
TIP = ' 조마다 첫 마디 위에 조 이름이 있어요. 한 조만 하려면 [연습 구간]에 그 조의 마디 번호를 넣으세요.'
REPLACED = set()
def add12(pid, inst, cat, level, title, measures, desc, **kw):
    REPLACED.add(pid); old = [i for i, x in enumerate(pieces) if x['id'] == pid]
    pieces[:] = [x for x in pieces if x['id'] != pid]
    add(pid, inst, cat, level, title, measures, desc + TIP, key=measures[0]['key'], **kw)
    if old: pieces.insert(old[0], pieces.pop())      # keep the place of the piece it replaces

C_LONG = [f'{n}:w' if i % 2 == 0 else 'r:w' for i, n in enumerate(sum([[x, x] for x in ['C4','D4','E4','F4','G4','A4','B4','C5']], []))]
C_TONGUE = tonguing(['C4','D4','E4','F4','G4']) + ['C4:w']
BASE = {k: SRC['tp-'+k]['m'] for k in ('long3','third','rhythm1','rhythm2','artic')}
for inst in ('trumpet', 'trombone'):
    pf = IPFX[inst]; nm = INAME[inst]; keys = MAJ12[inst]
    # drop the single-key versions that the 12-key scores replace
    pieces[:] = [x for x in pieces if not re.match(rf'^{pf}-(longk|tongk)-', x['id']) and x['id'] not in (f'{pf}-scale2',)]
    add12(f'{pf}-long1', inst, '롱톤', '초급–중급', f'{nm} 롱톤 · 12개 조 음계', all_keys(C_LONG, keys, inst),
          '조마다 음계를 한 음씩 4박 동안 길게. 조표의 ♯·♭ 음에서 음정이 흔들리지 않는지 튜너로 확인.', tempo=60)
    add12(f'{pf}-long3', inst, '롱톤', '중급', f'{nm} 롱톤 3 · 크레셴도·디미누엔도 · 12개 조', all_keys(BASE['long3'], keys, inst),
          '1·3·5·8음을 작게 → 크게 → 작게. 소리 크기가 바뀌어도 튜너 바늘은 가운데에.', tempo=60)
    add12(f'{pf}-tongue', inst, '텅잉', '초급–중급', f'{nm} 텅잉 · 12개 조', all_keys(C_TONGUE, keys, inst),
          '조마다 1~5음을 4분음표·8분음표로 반복. 혀는 가볍게, 소리는 길게.', tempo=80)
    sc = []
    for k in keys: sc += scales([(k, octave_for(k, inst))])
    add12(f'{pf}-scale', inst, '스케일', '초급–중급', f'{nm} 장음계 · 12개 조', sc, '한 옥타브 올라갔다 내려오기. 처음엔 느리게, 고른 소리로.', tempo=80)
    mn = []
    for k in [m for m in MIN12]: mn += scales([(k, octave_for(k, inst))])
    pieces[:] = [x for x in pieces if x['id'] != f'{pf}-minor']
    add12(f'{pf}-minor', inst, '스케일', '중급', f'{nm} 화성 단음계 · 12개 조', mn, '7번째 음이 반음 올라가요. 그 음의 음정을 튜너로 꼭 확인.', tempo=76)
    ar = []
    for k in keys: ar += arps([(k, octave_for(k, inst))])
    add12(f'{pf}-arp', inst, '아르페지오', '초중급–중급', f'{nm} 아르페지오 (1-3-5-8) · 12개 조', ar, '화음 음을 건너뛰며 음정 감각 익히기.', tempo=80)
    add12(f'{pf}-third', inst, '음정', '중급', f'{nm} 3도 음정 · 12개 조', all_keys(BASE['third'], keys, inst), '3도씩 건너뛰며 정확한 음 찾기.', tempo=76)
    add12(f'{pf}-int45', inst, '음정', '중급', f'{nm} 4도·5도 음정 · 12개 조', all_keys(INT45, keys, inst), '넓게 건너뛰는 음을 미리 귀로 떠올린 뒤 내기.', tempo=72)
    add12(f'{pf}-rhythm1', inst, '리듬', '초급–중급', f'{nm} 리듬 연습 1 · 점음표와 쉼표 · 12개 조', all_keys(BASE['rhythm1'], keys, inst), '점4분음표는 길게, 뒤의 8분음표는 짧게.', tempo=80)
    add12(f'{pf}-rhythm2', inst, '리듬', '중급', f'{nm} 리듬 연습 2 · 당김음 · 12개 조', all_keys(BASE['rhythm2'], keys, inst), '박과 박 사이에서 시작하는 음을 또렷하게.', tempo=72)
    add12(f'{pf}-artic', inst, '아티큘레이션', '초중급–중급', f'{nm} 슬러와 텅잉 번갈아 · 12개 조', all_keys(BASE['artic'], keys, inst), '슬러 음은 이어서, 나머지는 혀로 하나씩.', tempo=80)
# strings: scales in 12 keys
for inst in ('violin', 'viola', 'cello'):
    pf = IPFX[inst]; nm = INAME[inst]
    pieces[:] = [x for x in pieces if x['id'] not in (f'{pf}-scaleG', f'{pf}-scaleA')]
    C_SC = ['C4:h D4:h','E4:h F4:h','G4:h A4:h','B4:h C5:h','C5:h B4:h','A4:h G4:h','F4:h E4:h','D4:h C4:h','C4:q D4:q E4:q F4:q','G4:q A4:q B4:q C5:q','C5:q B4:q A4:q G4:q','F4:q E4:q D4:q C4:q','C4:w']
    add12(f'{pf}-scale1', inst, '스케일', '초급–중급', f'{nm} 장음계 한 옥타브 · 12개 조', all_keys(C_SC, MAJ12[inst], inst),
          '2분음표로 한 번, 4분음표로 한 번. 반음 자리(3–4음, 7–8음)에서 손가락을 붙여 짚기.', tempo=72)
    mn = []
    for k in MIN12: mn += scales([(k, octave_for(k, inst))])
    add12(f'{pf}-minor', inst, '스케일', '중급', f'{nm} 화성 단음계 · 12개 조', mn, '6–7음 사이가 넓게 벌어져요. 튜너로 확인.', tempo=66)

for p in pieces:
    if p['inst'] == 'trumpet' and p['cat'] in ('곡',) : pass
json.dump([{k: v for k, v in p.items()} for p in pieces], open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'builtin.json'),'w'), ensure_ascii=False)
print(len(pieces), sum(len(p['xml']) for p in pieces)//1024, 'KB')
for p in pieces: print(p['id'], p['title'])
