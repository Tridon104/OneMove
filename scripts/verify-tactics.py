"""Offline cross-check of both rated banks using python-chess. Run without -O."""

import json
from pathlib import Path

import chess

if not __debug__:
    raise RuntimeError("Enable Python assertions")

ids, positions = set(), set()
responses = 0
for name, size in (("daily", 5), ("cup", 8)):
    source = Path(__file__).resolve().parents[1] / "src" / "lib" / f"{name}-bank.ts"
    rows = [json.loads(row.strip().rstrip(",")) for row in source.read_text().splitlines()
            if row.lstrip().startswith('["')]
    assert len(rows) == 90 * size
    for key, fen, rating, motif, last, line, replies in rows:
        assert key not in ids and fen.split()[0] not in positions, key
        ids.add(key)
        positions.add(fen.split()[0])
        board = chess.Board(fen)
        assert board.is_valid(), key
        correct = line.split()[0]
        alternatives = set()
        for pair in replies.split():
            move, reply = pair[:4], pair[4:]
            assert move != correct and move not in alternatives, (key, pair)
            alternatives.add(move)
            variation = board.copy()
            variation.push_uci(move)
            variation.push_uci(reply)  # includes promotion suffix, if present
            responses += 1
        for legal in board.legal_moves:
            if legal.uci() == correct or legal.uci() in alternatives:
                continue
            variation = board.copy()
            variation.push(legal)
            assert variation.is_game_over() and not variation.is_checkmate(), (key, legal)
        for step in line.split():
            board.push_uci(step)
        assert board.is_checkmate() == motif.startswith("mate"), key
print(f"Verified {len(positions)} positions and {responses} sample defences")
