"""Offline cross-check. Requires python-chess. Pass --deep to also check
sample defences for immediate mates and enumerate alternate forced mates in 2."""
from pathlib import Path
import chess, collections, json, re, sys
if not __debug__: raise RuntimeError("Enable assertions")
root=Path(__file__).resolve().parents[1]/'src/lib'
ids=set()
positions=set()
alphabet='abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_'
def decode(pairs):
    i=0
    while i<len(pairs):
        pair=''.join(chess.square_name(alphabet.index(x)) for x in pairs[i:i+4])
        i+=4
        if pairs[i:i+1]=='~':
            pair+=pairs[i+1];i+=2
        yield pair
for f in ('daily','cup'):
    for row in (root/(f+'-bank.ts')).read_text().splitlines():
        if row.lstrip().startswith('["'):
            key,fen,*_=json.loads(row.strip().rstrip(','))
            ids.add(key); positions.add(fen.split()[0])
assert len(ids)==len(positions)==1170
bands=re.findall(r'`([^`]+)`',(root/'year-bank.ts').read_text())
assert len(bands)==5
limits=[0,800,1250,1650,2050,4000]
def mate1(b):
    for move in b.generate_legal_moves():
        b.push(move)
        mate=b.is_checkmate()
        b.pop()
        if mate:return True
    return False
total=0
for index,bank in enumerate(bands):
    rows=bank.splitlines()
    assert len(rows)==1825
    motifs=collections.Counter()
    for row in rows:
        key,rating,theme,fen,last,line,packed=row.split('|')
        assert key not in ids and fen.split()[0] not in positions,key
        ids.add(key);positions.add(fen.split()[0]);motifs[theme]+=1
        assert limits[index]<=int(rating)<limits[index+1],key
        b=chess.Board(fen)
        assert b.is_valid() and not b.is_game_over(),key
        moves={m.uci() for m in b.legal_moves}
        moves.remove(line[:4])
        for pair in decode(packed):
            moves.remove(pair[:4])
            b.push_uci(pair[:4])
            b.push_uci(pair[4:])
            if '--deep' in sys.argv and mate1(b):
                b.pop()
                for alt in list(b.generate_legal_moves()):
                    b.push(alt)
                    if not mate1(b):
                        print('defence',key,pair,alt.uci(),flush=True)
                        b.pop()
                        break
                    b.pop()
                else: print('alternative',key,pair,flush=True)
            else:b.pop()
            b.pop()
            total+=1
        for missing in moves:
            b.push_uci(missing)
            assert b.is_game_over() and not b.is_checkmate(),(key,missing)
            b.pop()
        for uci in line.split(): b.push_uci(uci)
        assert b.is_checkmate()==theme.startswith('mate'),key
    print('Band',index+1,len(rows),'positions',len(motifs),'themes',flush=True)
print('Year verified',len(ids)-1170,'new positions',total,'alternative replies')
