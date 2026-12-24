"""Builds src/i18n/i18n.json — every screen language except Korean — for build.py.
   Korean is the source text in the app. English is written next to it in ui_exact.txt / ui_patterns.txt
   and in the tables below (built-in etudes). Other languages translate the ENGLISH text:
   master.txt numbers every English phrase once; lang/<code>.txt gives "number<TAB>translation".
   A phrase missing in a language shows in English.
   Run after changing etudes or any txt file:  cd src/i18n && python3 make_i18n.py"""
import json, re, os
HERE = os.path.dirname(os.path.abspath(__file__))
def load(fn):
    out = []
    for line in open(os.path.join(HERE, fn), encoding='utf-8'):
        line = line.rstrip('\n')
        if not line.strip() or line.startswith('#'): continue
        ko, en = line.split(' || ')
        out.append((ko, en))
    return out
T = dict(load('ui_exact.txt'))
P = load('ui_patterns.txt')

INST = {'트럼펫': 'Trumpet', '트롬본': 'Trombone', '바이올린': 'Violin', '비올라': 'Viola', '첼로': 'Cello'}
SONG = {
 '고요한 밤 거룩한 밤': 'Silent Night', '그리그 「산속 마왕의 궁전에서」 · 주제': 'Grieg "In the Hall of the Mountain King" · theme',
 '그린슬리브스': 'Greensleeves', '기쁘다 구주 오셨네': 'Joy to the World', '나비야 (Lightly Row)': 'Lightly Row',
 '노를 저어라 (돌림노래)': 'Row, Row, Row Your Boat (round)', '달빛 아래서': 'Au clair de la lune', '달빛 아래서 (Au clair de la lune)': 'Au clair de la lune',
 '라르고 주제 (신세계 교향곡)': 'Largo theme (New World Symphony)', '런던 다리': 'London Bridge', '맥도널드 할아버지': 'Old MacDonald',
 '메리의 어린 양': 'Mary Had a Little Lamb', '모차르트 「아이네 클라이네 나흐트무지크」 1악장 · 시작': 'Mozart "Eine kleine Nachtmusik" mvt. 1 · opening',
 '모차르트 교향곡 40번 1악장 · 시작': 'Mozart Symphony No. 40, mvt. 1 · opening', '미뉴에트 G장조': 'Minuet in G',
 '반짝반짝 작은 별': 'Twinkle, Twinkle, Little Star', '베토벤 교향곡 5번 1악장 · 시작': 'Beethoven Symphony No. 5, mvt. 1 · opening',
 '성자의 행진': 'When the Saints Go Marching In', '아우라 리': 'Aura Lee', '양키 두들': 'Yankee Doodle', '어메이징 그레이스': 'Amazing Grace',
 '징글벨 (후렴)': 'Jingle Bells (chorus)', '캐논 주제': 'Canon theme', '프레르 자크': 'Frère Jacques', '프레르 자크 (돌림노래)': 'Frère Jacques (round)',
 '하이든 교향곡 94번 "놀람" 2악장 · 주제': 'Haydn Symphony No. 94 "Surprise", mvt. 2 · theme', '핫 크로스 번': 'Hot Cross Buns', '환희의 송가': 'Ode to Joy',
}
# exercise titles: "<instrument> <rest>"
REST = {
 '개방현 롱톤': 'open-string long tones', '개방현 리듬 활쓰기': 'open-string rhythm bowing', '공명음 맞추기': 'ringing notes',
 '손가락 자리 익히기 (1포지션)': 'finger placement (1st position)', '장음계 두 옥타브': 'major scales, two octaves',
 '장음계 한 옥타브 · 12개 조': 'major scales, one octave · 12 keys', '줄 넘기기 (개방현)': 'string crossing (open strings)',
 '화성 단음계 · 12개 조': 'harmonic minor scales · 12 keys', '3도 음정 · 12개 조': 'thirds · 12 keys', '4도·5도 음정 · 12개 조': 'fourths and fifths · 12 keys',
 '롱톤 2 · 반음씩 내려가기': 'long tones 2 · down by half steps', '롱톤 3 · 크레셴도·디미누엔도 · 12개 조': 'long tones 3 · crescendo and diminuendo · 12 keys',
 '롱톤 · 12개 조 음계': 'long tones · scales in 12 keys', '리듬 연습 1 · 점음표와 쉼표 · 12개 조': 'rhythm 1 · dotted notes and rests · 12 keys',
 '리듬 연습 2 · 당김음 · 12개 조': 'rhythm 2 · syncopation · 12 keys', '립 슬러 1 · 두 음': 'lip slurs 1 · two notes', '립 슬러 2 · 세 음': 'lip slurs 2 · three notes',
 '립 슬러 3 · 빠른 오르내림': 'lip slurs 3 · fast up and down', '반음계 (C4–C5)': 'chromatic scale (C4–C5)', '반음계 (Bb2–Bb3)': 'chromatic scale (B♭2–B♭3)',
 '슬러와 텅잉 번갈아 · 12개 조': 'slurs and tonguing · 12 keys', '아르페지오 (1-3-5-8) · 12개 조': 'arpeggios (1-3-5-8) · 12 keys',
 '장음계 · 12개 조': 'major scales · 12 keys', '텅잉 · 12개 조': 'tonguing · 12 keys',
}
TIP = ' 조마다 첫 마디 위에 조 이름이 있어요. 한 조만 하려면 [연습 구간]에 그 조의 마디 번호를 넣으세요.'
TIP_EN = ' Each key is named above its first bar. To practice one key, enter its bar numbers in [Practice range].'
ONOTE = ' 짧게 줄인 주제 선율이에요. 실제 파트의 셈여림·꾸밈음·옥타브는 다를 수 있어요.'
ONOTE_EN = ' A shortened theme; dynamics, ornaments and octaves may differ from the real part.'
DESC = {
 '조마다 음계를 한 음씩 4박 동안 길게. 조표의 ♯·♭ 음에서 음정이 흔들리지 않는지 튜너로 확인.': 'Each scale note held for 4 beats, key by key. Check with the tuner that the ♯ and ♭ notes stay steady.',
 '반음씩 내려가며 낮은 음역 소리 만들기.': 'Build your low register, going down by half steps.',
 '위에 적힌 밸브를 누른 채 입술만으로 두 음을 오가기. 슬러로 부드럽게.': 'Hold the valves shown above and move between two notes with your lips only. Slur smoothly.',
 '같은 밸브로 세 음을 오르내리기. 높은 음에서 힘 대신 바람 속도로.': 'Three notes up and down on the same valves. Use air speed, not force, for the high note.',
 '한 옥타브 올라갔다 내려오기. 처음엔 느리게, 고른 소리로.': 'Up one octave and back down. Slowly at first, with an even sound.',
 '화음 음을 건너뛰며 음정 감각 익히기.': 'Leap through chord tones to train your sense of pitch.',
 '조마다 1~5음을 4분음표·8분음표로 반복. 혀는 가볍게, 소리는 길게.': 'Notes 1–5 of each key in quarters and 8ths. Light tongue, long sound.',
 '3도씩 건너뛰며 정확한 음 찾기.': 'Find each note exactly while skipping by thirds.',
 '밸브와 혀를 정확히 맞추기.': 'Line up valves and tongue exactly.',
 '프랑스 민요. 트롬본 버전과 같은 조라서 함께 불 수 있어요.': 'French folk song. Same key as the trombone version, so you can play together.',
 '베토벤 교향곡 9번의 주제. 트롬본 버전과 함께 불 수 있어요.': 'Theme from Beethoven\'s Symphony No. 9. Plays together with the trombone version.',
 '미국 찬송가 선율(1829). 3/4박자, 못갖춘마디로 시작해요.': 'American hymn tune (1829). In 3/4, starting with a pickup.',
 '1포지션에서 7포지션까지 반음씩. 포지션마다 음정 확인.': 'From 1st to 7th position by half steps. Check the pitch in each position.',
 '슬라이드를 위에 적힌 포지션에 고정하고 입술로만 두 음을 오가기.': 'Keep the slide in the position shown above and move between two notes with your lips only.',
 '같은 포지션으로 세 음을 오르내리기. 슬라이드는 움직이지 않아요.': 'Three notes up and down in one position. The slide doesn\'t move.',
 '포지션을 하나씩 정확히 옮기기.': 'Move exactly from one position to the next.',
 '프랑스 민요. 트럼펫 버전과 같은 조라서 함께 불 수 있어요.': 'French folk song. Same key as the trumpet version, so you can play together.',
 '베토벤 교향곡 9번의 주제. 트럼펫 버전과 함께 불 수 있어요.': 'Theme from Beethoven\'s Symphony No. 9. Plays together with the trumpet version.',
 '세 음으로 시작하는 첫 곡. 소리를 고르게 이어 보세요.': 'A first piece on three notes. Keep the sound even and connected.',
 '낮은 음과 가운데 음을 오가는 연습.': 'Practice moving between low and middle notes.',
 '점음표 리듬 익히기.': 'Learn dotted rhythms.',
 '두 명이 2마디 간격으로 들어가면 돌림노래가 돼요.': 'Two players entering 2 bars apart make a round.',
 '6/8박자. 두 명이 2마디 간격으로 들어가는 돌림노래.': 'In 6/8. A round with two players entering 2 bars apart.',
 '느린 레가토 노래. 음과 음 사이를 끊지 말고 이어서.': 'A slow legato song. Connect the notes without breaks.',
 '같은 음 반복으로 텅잉 연습.': 'Tonguing practice with repeated notes.',
 '6/8박자. 길게 끄는 음에서 음정이 처지지 않게.': 'In 6/8. Don\'t let held notes sag in pitch.',
 '첫 줄이 장음계를 그대로 내려가요. 음계 연습 후에 불기 좋아요.': 'The first line goes straight down a major scale. Great after scale practice.',
 '단조 3/4박자. 올림표(♯)가 붙는 음의 음정에 주의.': 'Minor key in 3/4. Watch the pitch of the sharped (♯) notes.',
 '바흐 「안나 막달레나를 위한 음악 수첩」 수록 곡(C. 페촐트 작). 8분음표를 고르게.': 'From Bach\'s "Notebook for Anna Magdalena" (by C. Petzold). Even 8th notes.',
 '앞 4마디는 긴 음으로 음정, 뒤 4마디는 도약 연습.': 'First 4 bars: long notes for pitch. Last 4 bars: leaps.',
 '아주 느리게. 한 호흡에 2마디씩 노래하듯.': 'Very slowly. Sing 2 bars per breath.',
 '1·3·5·8음을 작게 → 크게 → 작게. 소리 크기가 바뀌어도 튜너 바늘은 가운데에.': 'Notes 1·3·5·8 soft → loud → soft. Keep the tuner needle centered as the volume changes.',
 '넓게 건너뛰는 음을 미리 귀로 떠올린 뒤 내기.': 'Hear wide leaps in your head before you play them.',
 '점4분음표는 길게, 뒤의 8분음표는 짧게.': 'Dotted quarters long, the following 8ths short.',
 '박과 박 사이에서 시작하는 음을 또렷하게.': 'Make notes that start between beats clear.',
 '슬러 음은 이어서, 나머지는 혀로 하나씩.': 'Connect slurred notes; tongue the rest one by one.',
 '립 슬러 2를 8분음표로 빠르게. 위에 적힌 밸브를 누른 채 바람 속도만 바꾸기.': 'Lip slurs 2 fast in 8th notes. Hold the valves shown above and change only the air speed.',
 '립 슬러 2를 8분음표로 빠르게. 위에 적힌 포지션에 슬라이드를 고정하고 바람 속도만 바꾸기.': 'Lip slurs 2 fast in 8th notes. Keep the slide in the position shown above and change only the air speed.',
 '다섯 음(도~솔)만 쓰는 첫 곡. 같은 음이 이어질 때 혀로 가볍게 끊어 주세요.': 'A first piece on five notes (Do–Sol). Lightly tongue repeated notes.',
 '세 음으로 된 아주 짧은 곡. 8분음표는 혀를 짧고 가볍게.': 'A very short three-note piece. Short, light tongue on the 8th notes.',
 '가운데 부분에서 낮은 음으로 내려갈 때 소리가 작아지지 않게.': 'Don\'t let the sound get smaller when the middle part goes low.',
 '빠르고 경쾌하게. 4분음표를 모두 같은 길이로.': 'Fast and lively. Keep all quarter notes the same length.',
 '쉼표 다음 박에서 들어가는 연습. 긴 음(온음표)은 4박 끝까지.': 'Practice coming in after rests. Hold whole notes for all 4 beats.',
 '활을 끝까지 고르게 쓰며 한 음을 길게. 줄을 바꿀 때 소리가 끊기거나 흔들리지 않게. 개방현은 튜너로 줄 조율 확인용으로도 좋아요.': 'One long note using the whole bow evenly. No breaks or wobbles when changing strings. Open strings are also handy for checking your tuning.',
 '손가락을 하나씩 더해 가며 같은 자리를 반복해서 짚기. 현악기 모드를 켜면 "첫 착지 음정"으로 처음 짚은 자리가 맞는지 볼 수 있어요.': 'Add one finger at a time and place the same spots repeatedly. With string mode on, "first landing" shows whether your first placement is right.',
 '맞는 자리를 짚으면 옆의 개방현이 함께 울려요. 귀로 울림을 찾고, 튜너로 확인하세요.': 'When you hit the right spot, the neighboring open string rings along. Find the ring by ear and check with the tuner.',
 '2분음표로 한 번, 4분음표로 한 번. 반음 자리(3–4음, 7–8음)에서 손가락을 붙여 짚기.': 'Once in half notes, once in quarters. Keep fingers close at the half steps (notes 3–4 and 7–8).',
 '가장 낮은 개방현부터 두 옥타브. 줄을 넘어갈 때도 음정이 끊기지 않게.': 'Two octaves from the lowest open string. Keep the pitch smooth across strings.',
 '프랑스 민요. 첫 곡으로 개방현과 손가락 자리 확인.': 'French folk song. A first piece to check open strings and finger spots.',
 '베토벤 교향곡 9번의 주제.': 'Theme from Beethoven\'s Symphony No. 9.',
 '긴 활로 레가토. 음과 음 사이를 끊지 말고.': 'Legato with long bows. No breaks between notes.',
 '6/8박자. 긴 음에서 음정이 처지지 않게.': 'In 6/8. Don\'t let long notes sag in pitch.',
 'C. 페촐트 작. 8분음표를 고른 활로.': 'By C. Petzold. Even bows on the 8th notes.',
 '앞은 긴 음으로 음정, 뒤는 손가락 이동 연습.': 'First long notes for pitch, then finger moves.',
 '세 음 곡. 8분음표는 활을 짧게.': 'A three-note piece. Short bows on the 8th notes.',
 '세 음으로 시작하는 첫 곡. 활을 고르게.': 'A first piece on three notes. Even bows.',
 '한 줄 안에서 손가락 네 개를 모두 쓰는 곡.': 'A piece using all four fingers on one string.',
 '두 명이 2마디 간격으로 들어가면 돌림노래.': 'Two players entering 2 bars apart make a round.',
 '낮은 줄로 넘어가는 부분에서 음정 확인.': 'Check the pitch where it crosses to the lower string.',
 '쉼표 다음 박에서 활을 시작하는 연습.': 'Practice starting the bow after rests.',
 '같은 음을 짧은 활로 반복.': 'Repeat the same note with short bows.',
 '아주 느리게, 긴 활로 노래하듯.': 'Very slowly, singing with long bows.',
 '단조 3/4박자. 올림표(♯) 음의 자리를 정확히.': 'Minor key in 3/4. Place the sharped (♯) notes exactly.',
 '왼손은 쉬고 오른손(활)만. 음이 짧아질수록 활을 조금만, 활 가운데에서.': 'Left hand rests; right hand (bow) only. The shorter the note, the less bow, in the middle of the bow.',
 '팔꿈치 높이로 줄을 바꾸고, 손목은 부드럽게. 곡선(슬러)이 있는 두 음은 한 활에.': 'Change strings with your elbow height and keep the wrist relaxed. Two notes under a curve (slur) go in one bow.',
 '6–7음 사이가 넓게 벌어져요. 튜너로 확인.': 'Notes 6–7 are a wide step apart. Check with the tuner.',
 '"운명" 동기. 8분쉼표에서 숨을 미리 쉬고(활을 미리 준비하고), 세 음을 똑같이 짧고 강하게.': 'The "Fate" motif. Breathe (or prepare the bow) on the 8th rest, then play the three notes equally short and strong.',
 '아주 여리게 시작하다가 6마디 끝 음에서 갑자기 크게(놀람!). 8분음표 두 개씩 고르게.': 'Start very softly, then suddenly loud on the last note of bar 6 (surprise!). Even pairs of 8th notes.',
 '모든 현악기가 함께 연주하는 첫 4마디. 4분음표는 활을 힘 있게 짧게, 쉼표를 정확히.': 'The first 4 bars, played by all the strings. Strong, short bows on the quarters; exact rests.',
 '1바이올린 주제. 8분음표 두 개는 가볍게, 4분음표에서 조금 기대기. 높은 B♭에서 음정 확인.': 'First-violin theme. Light 8th-note pairs, leaning a little into the quarters. Check the pitch of the high B♭.',
 '「페르 귄트」 모음곡. 처음엔 아주 여리고 짧게(첼로·바순이 시작). 반음(E#, C) 음정을 튜너로 확인하고, 익숙해지면 템포를 올려 보세요.': 'From the "Peer Gynt" suite. Very soft and short at first (cellos and bassoons begin). Check the half steps (E♯, C) with the tuner, then raise the tempo as you get comfortable.',
 '7번째 음이 반음 올라가요. 그 음의 음정을 튜너로 꼭 확인.': 'The 7th note is raised a half step. Be sure to check its pitch with the tuner.',
}
KEYL = {'다': 'C', '라': 'D', '마': 'E', '바': 'F', '사': 'G', '가': 'A', '나': 'B'}
def key_en(k):
    m = re.fullmatch(r'(올림|내림)?([다라마바사가나])(장조|단조)', k)
    if not m: return None
    return KEYL[m.group(2)] + {'올림': '♯', '내림': '♭', None: ''}[m.group(1)] + (' major' if m.group(3) == '장조' else ' minor')
SHEET = {
 '+ 두 음': '+ two notes', '+ 세 음': '+ three notes', '5도': '5th',
 'A. 드보르작 (1841–1904)': 'A. Dvořák (1841–1904)', 'C. 페촐트 (1677–1733)': 'C. Petzold (1677–1733)', 'E. 그리그 (1875)': 'E. Grieg (1875)',
 'F. J. 하이든 (1791)': 'F. J. Haydn (1791)', 'F. X. 그루버 (1818)': 'F. X. Gruber (1818)', 'G. F. 헨델 선율, L. 메이슨 편곡 (1839)': 'Melody by G. F. Handel, arr. L. Mason (1839)',
 'G. R. 풀턴 (1861)': 'G. R. Poulton (1861)', 'J. 파헬벨 (1653–1706)': 'J. Pachelbel (1653–1706)', 'J. 피어폰트 (1857)': 'J. Pierpont (1857)',
 'L. v. 베토벤': 'L. v. Beethoven', 'L. v. 베토벤 (1808)': 'L. v. Beethoven (1808)', 'W. A. 모차르트 (1787)': 'W. A. Mozart (1787)', 'W. A. 모차르트 (1788)': 'W. A. Mozart (1788)',
 '개방현 + 한 음': 'Open string + one note', '개방현이 함께 울림': 'Open string rings along', '다음 줄: 개방현 + 한 음': 'Next string: open string + one note',
 '독일 민요': 'German folk song', '두 음씩 이어서': 'Two notes at a time, connected', '미국 동요 (1830)': 'American children\'s song (1830)',
 '미국 민요 (18세기)': 'American folk song (18th c.)', '미국 흑인 영가': 'African-American spiritual', '영국 전래 동요': 'Traditional English nursery rhyme',
 '영국 전래 선율 (16세기)': 'Traditional English melody (16th c.)', '영미 전래 동요 (Row, Row, Row Your Boat)': 'Traditional (Row, Row, Row Your Boat)',
 '옆 개방현과 같은 음': 'Same note as the next open string', '올라가서': 'Going up', '전래 동요': 'Traditional nursery rhyme', '전래 선율 (New Britain)': 'Traditional melody (New Britain)',
 '파인튠 기본 연습곡': 'Finetune built-in etude', '프랑스 민요': 'French folk song', '프랑스 민요 (18세기)': 'French folk song (18th c.)',
}
def title_en(t):
    m = re.fullmatch(r'(.*) \((트럼펫|트롬본|바이올린|비올라|첼로)\)', t)
    base, suf = (m.group(1), ' (' + INST[m.group(2)] + ')') if m else (t, '')
    if base in SONG: return SONG[base] + suf
    m2 = re.fullmatch(r'(트럼펫|트롬본|바이올린|비올라|첼로) (.*)', base)
    if m2 and m2.group(2) in REST:
        r = REST[m2.group(2)]; return INST[m2.group(1)] + ': ' + r[0].upper() + r[1:] + suf
    return None
def sheet_en(s):
    if s in SHEET: return SHEET[s]
    m = re.fullmatch(r'(\S+?조)(?: \(([A-G][♭♯]?)\))?(?: · (4도|p → f))?', s)
    if m and key_en(m.group(1)):
        out = key_en(m.group(1))
        if m.group(3): out += ' · ' + ('4ths' if m.group(3) == '4도' else 'p → f')
        return out
    m = re.fullmatch(r'(\d)번 줄', s)
    if m: return 'String ' + m.group(1)
    m = re.fullmatch(r'(\d)·(\d)번 줄', s)
    if m: return 'Strings ' + m.group(1) + '·' + m.group(2)
    m = re.fullmatch(r'(\d)포지션', s)
    if m: return {'1': '1st', '2': '2nd', '3': '3rd'}.get(m.group(1), m.group(1) + 'th') + ' position'
    return T.get(s)


LANGS = ['en', 'ja', 'zh-CN', 'zh-TW', 'es', 'pt', 'fr', 'de', 'it', 'ru', 'id', 'vi', 'th']

# ---- key names ("내림나장조") per language -------------------------------------------------------
LET = {'다': 'C', '라': 'D', '마': 'E', '바': 'F', '사': 'G', '가': 'A', '나': 'B'}
SOLF = {'C': 'Do', 'D': 'Re', 'E': 'Mi', 'F': 'Fa', 'G': 'Sol', 'A': 'La', 'B': 'Si'}
def key_name(k, lang):
    m = re.fullmatch(r'(올림|내림)?([다라마바사가나])(장조|단조)', k)
    if not m: return None
    L, acc, maj = LET[m.group(2)], {'올림': '#', '내림': 'b', None: ''}[m.group(1)], m.group(3) == '장조'
    sym = {'#': '♯', 'b': '♭', '': ''}[acc]
    if lang == 'ja':
        n = dict(zip('CDEFGAB', 'ハニホヘトイロ'))[L]; return {'#': '嬰', 'b': '変', '': ''}[acc] + n + ('長調' if maj else '短調')
    if lang in ('zh-CN', 'zh-TW'):
        return {'#': '升', 'b': '降', '': ''}[acc] + L + (('大调' if maj else '小调') if lang == 'zh-CN' else ('大調' if maj else '小調'))
    if lang == 'de':
        if acc == 'b': n = {'B': 'B', 'E': 'Es', 'A': 'As'}.get(L, L + 'es')
        elif acc == '#': n = L + 'is'
        else: n = 'H' if L == 'B' else L
        return (n + '-Dur') if maj else (n.lower() + '-Moll')
    if lang in ('es', 'pt', 'fr', 'it'):
        n = SOLF[L]
        if lang == 'pt': n = {'Do': 'Dó', 'Re': 'Ré', 'Fa': 'Fá', 'La': 'Lá'}.get(n, n)
        if lang == 'fr': n = {'Re': 'Ré'}.get(n, n)
        a = {'es': {'#': ' sostenido', 'b': ' bemol'}, 'pt': {'#': ' sustenido', 'b': ' bemol'}, 'fr': {'#': ' dièse', 'b': ' bémol'}, 'it': {'#': ' diesis', 'b': ' bemolle'}}[lang].get(acc, '')
        mode = {'es': (' mayor', ' menor'), 'pt': (' maior', ' menor'), 'fr': (' majeur', ' mineur'), 'it': (' maggiore', ' minore')}[lang][0 if maj else 1]
        return n + a + mode
    if lang == 'ru':
        n = {'C': 'До', 'D': 'Ре', 'E': 'Ми', 'F': 'Фа', 'G': 'Соль', 'A': 'Ля', 'B': 'Си'}[L]
        return n + {'#': '-диез', 'b': '-бемоль', '': ''}[acc] + (' мажор' if maj else ' минор')
    if lang == 'id': return L + sym + (' mayor' if maj else ' minor')
    if lang == 'vi': return L + sym + (' trưởng' if maj else ' thứ')
    if lang == 'th': return L + sym + (' เมเจอร์' if maj else ' ไมเนอร์')
    return L + sym + (' major' if maj else ' minor')

# ---- English phrases used to build etude texts (also numbered in master.txt) ----------------------
EXTRA = ['String {0}', 'Strings {0}', 'Position {0}', '4ths', '{0}: {1}']

d = json.load(open(os.path.join(HERE, '..', 'etudes', 'builtin.json'), encoding='utf-8'))
master_path = os.path.join(HERE, 'master.txt')
master = {}
if os.path.exists(master_path):
    for line in open(master_path, encoding='utf-8'):
        if '\t' in line: i, t = line.rstrip('\n').split('\t', 1); master[t] = int(i)
def need(en):
    if en not in master: master[en] = max(master.values(), default=0) + 1
    return master[en]
def cap(x): return x[:1].upper() + x[1:]
plain = lambda x: re.fullmatch(r'[A-G][♯♭]?( = [A-G][♯♭]?)?', x) is not None
for ko, en in load('ui_exact.txt'): 
    if not plain(en): need(en)
for ko, en in P: need(en)
for v in list(SONG.values()) + [cap(v) for v in REST.values()] + list(DESC.values()) + [TIP_EN.strip(), ONOTE_EN.strip()] + list(SHEET.values()) + EXTRA: need(v)
with open(master_path, 'w', encoding='utf-8') as f:
    for t, i in sorted(master.items(), key=lambda x: x[1]): f.write(f'{i}\t{t}\n')

def table(lang):
    if lang == 'en': return None
    out = {}; p = os.path.join(HERE, 'lang', lang + '.txt')
    if os.path.exists(p):
        for line in open(p, encoding='utf-8'):
            line = line.rstrip('\n')
            if not line or line.startswith('#') or '\t' not in line: continue
            i, t = line.split('\t', 1); out[int(i)] = t
    return out

# Korean key -> how to make it in a language
def build(lang):
    tb = table(lang); miss = set()
    def L(en):
        if tb is None or not en: return en
        i = master.get(en)
        if i is None or i not in tb: miss.add(en); return en
        return tb[i]
    def F(tpl, *a):
        t = L(tpl)
        for k, v in enumerate(a): t = t.replace('{%d}' % k, v)
        return t
    def title(t):
        m = re.fullmatch(r'(.*) \((트럼펫|트롬본|바이올린|비올라|첼로)\)', t)
        base, suf = (m.group(1), ' (' + L(INST[m.group(2)]) + ')') if m else (t, '')
        if base in SONG: return L(SONG[base]) + suf
        m2 = re.fullmatch(r'(트럼펫|트롬본|바이올린|비올라|첼로) (.*)', base)
        if m2 and m2.group(2) in REST: return F('{0}: {1}', L(INST[m2.group(1)]), L(cap(REST[m2.group(2)]))) + suf
        return None
    def sheet(s):
        if s in SHEET: return L(SHEET[s])
        m = re.fullmatch(r'(\S+?조)(?: \(([A-G][♭♯]?)\))?(?: · (4도|p → f))?', s)
        if m and key_name(m.group(1), lang):
            out = key_name(m.group(1), lang)
            if m.group(3): out += ' · ' + (L('4ths') if m.group(3) == '4도' else 'p → f')
            return out
        m = re.fullmatch(r'(\d)번 줄', s)
        if m: return F('String {0}', m.group(1))
        m = re.fullmatch(r'(\d)·(\d)번 줄', s)
        if m: return F('Strings {0}', m.group(1) + '·' + m.group(2))
        m = re.fullmatch(r'(\d)포지션', s)
        if m:
            if lang == 'en': return {'1': '1st', '2': '2nd', '3': '3rd'}.get(m.group(1), m.group(1) + 'th') + ' position'
            return F('Position {0}', m.group(1))
        return None
    T2, missing = {}, []
    for ko, en in load('ui_exact.txt'): T2[ko] = L(en) if not plain(en) else en
    for x in d:
        te = title(x['title'])
        if te: T2[x['title']] = te
        else: missing.append(('title', x['title']))
        desc, tail_ = x['desc'], ''
        for ko, en in ((TIP, TIP_EN), (ONOTE, ONOTE_EN)):
            if desc.endswith(ko): desc = desc[:-len(ko)]; tail_ = ' ' + L(en.strip())
        if desc in DESC: T2[x['desc']] = L(DESC[desc]) + tail_
        else: missing.append(('desc', desc))
        for s in set(t.strip() for t in re.findall(r'>([^<>]*[가-힣][^<>]*)<', x['xml'])):
            s = s.replace('&quot;', '"').replace('&amp;', '&')
            if s in T2: continue
            e = sheet(s) or title(s)
            if e: T2[s] = e
            else: missing.append(('sheet', s))
    P2 = [[ko, L(en)] for ko, en in P]
    return T2, P2, missing, miss

keys, pkeys = None, [ko for ko, en in P]
out = {'k': None, 'pk': pkeys, 'v': {}, 'pv': {}}
for lang in LANGS:
    T2, P2, missing, miss = build(lang)
    if keys is None: keys = list(T2.keys()); out['k'] = keys
    out['v'][lang] = [T2.get(k, '') for k in keys]
    out['pv'][lang] = [en for ko, en in P2]
    print(f'{lang:6} entries {len(T2)}  untranslated {len(miss)}' + (f'  ETUDE-MISSING {len(missing)}' if missing else ''))
    for m in sorted(set(missing))[:20]: print('   MISSING', m)
json.dump(out, open(os.path.join(HERE, 'i18n.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
