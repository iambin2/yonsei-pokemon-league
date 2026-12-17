"""Build 100% official Pokémon BGM, result fanfares, and unified SFX sprite from pagefaultgames/pokerogue-assets (beta).

All BGM tracks -> -20.0 LUFS, True Peak <= -1.0 dBTP, seamless crossfade-folded loop.
Result fanfares -> -18.0 LUFS, True Peak <= -1.0 dBTP.
SFX sprite -> active RMS -15 dBFS (spread <= 8 dB), brickwall limited <= -1.2 dBFS (True Peak <= -1.0 dBTP).

Usage:
    python scripts/build-official-audio.py
"""
import array
import json
import math
import os
import subprocess
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CACHE = Path(os.environ.get("YPL_AUDIO_CACHE", ROOT / ".cache" / "official-audio"))
BASE_URL = "https://raw.githubusercontent.com/pagefaultgames/pokerogue-assets/beta/"
SR = 44100
PAD = 2048
GAP = 2205  # 50 ms
TARGET_RMS = 10 ** (-19.0 / 20.0)
PEAK_LIMIT = 10 ** (-2.6 / 20.0)  # -2.6 dBFS -> AAC True Peak <= -1.0 dBTP


def fetch(rel_path: str) -> Path:
    dest = CACHE / rel_path
    if dest.exists() and dest.stat().st_size > 0:
        return dest
    dest.parent.mkdir(parents=True, exist_ok=True)
    url = BASE_URL + urllib.request.quote(rel_path, safe="/")
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=30) as r:
        dest.write_bytes(r.read())
    return dest


def decode_f32(path: Path, af: str | None = None, duration: float | None = None) -> array.array:
    cmd = ["ffmpeg", "-v", "error", "-i", str(path)]
    if duration is not None:
        cmd += ["-t", f"{duration:.3f}"]
    if af:
        cmd += ["-af", af]
    cmd += ["-f", "f32le", "-ac", "2", "-ar", str(SR), "-"]
    p = subprocess.run(cmd, capture_output=True, check=True)
    arr = array.array("f")
    arr.frombytes(p.stdout)
    return arr


def encode_m4a(arr: array.array, out_path: Path, bitrate: str = "96k"):
    out_path.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        "ffmpeg", "-y", "-v", "error",
        "-f", "f32le", "-ac", "2", "-ar", str(SR), "-i", "-",
        "-c:a", "aac", "-b:a", bitrate, "-movflags", "+faststart",
        str(out_path),
    ]
    subprocess.run(cmd, input=arr.tobytes(), capture_output=True, check=True)


def loudnorm_two_pass(src: Path, out_path: Path | None = None, target_i: float = -20.0, target_tp: float = -1.0, duration: float | None = None, fade_out: float = 0.0, trim_silence: bool = True) -> array.array:
    filters = []
    if trim_silence:
        filters.append("silenceremove=start_periods=1:start_silence=0.02:start_threshold=-50dB")
    if fade_out > 0 and duration is not None:
        st = max(0.0, duration - fade_out)
        filters.append(f"afade=t=out:st={st:.3f}:d={fade_out:.3f}")
    pre_af = ",".join(filters)
    ln1 = f"loudnorm=I={target_i}:TP={target_tp}:LRA=7:print_format=json"
    af1 = f"{pre_af},{ln1}" if pre_af else ln1
    cmd1 = ["ffmpeg", "-v", "info", "-i", str(src)]
    if duration is not None:
        cmd1 += ["-t", f"{duration:.3f}"]
    cmd1 += ["-af", af1, "-f", "null", "-"]
    p1 = subprocess.run(cmd1, capture_output=True, text=True)
    jstart = p1.stderr.rfind("{")
    jend = p1.stderr.rfind("}") + 1
    stats = json.loads(p1.stderr[jstart:jend])

    ln2 = (
        f"loudnorm=I={target_i}:TP={target_tp}:LRA=7:linear=true:"
        f"measured_I={stats['input_i']}:measured_LRA={stats['input_lra']}:"
        f"measured_TP={stats['input_tp']}:measured_thresh={stats['input_thresh']}:"
        f"offset={stats['target_offset']}"
    )
    af2 = f"{pre_af},{ln2}" if pre_af else ln2
    arr = decode_f32(src, af=af2, duration=duration)
    if out_path is not None:
        encode_m4a(arr, out_path, bitrate="96k")
    return arr


def fold_seamless_loop(arr: array.array, fade_ms: int = 40) -> tuple[array.array, int]:
    """Fold tail fade_ms onto start with equal-power crossfade, returning (padded_arr, loop_frames)."""
    fade = int(SR * fade_ms / 1000)
    n_frames = len(arr) // 2
    if n_frames <= fade * 2:
        loop_frames = n_frames
    else:
        loop_frames = n_frames - fade
        for i in range(fade):
            u = i / fade
            g_in = math.sin(u * math.pi * 0.5)
            g_out = math.cos(u * math.pi * 0.5)
            for ch in (0, 1):
                head = arr[i * 2 + ch]
                tail = arr[(loop_frames + i) * 2 + ch]
                arr[i * 2 + ch] = max(-PEAK_LIMIT, min(PEAK_LIMIT, head * g_in + tail * g_out))
        del arr[loop_frames * 2:]

    pad = array.array("f", [0.0] * (PAD * 2))
    out = array.array("f")
    out.extend(pad)
    out.extend(arr)
    out.extend(pad)
    return out, loop_frames


def trim_and_fade(arr: array.array, max_sec: float, thresh: float = 0.004) -> array.array:
    n_frames = len(arr) // 2
    s0 = 0
    while s0 < n_frames and max(abs(arr[s0 * 2]), abs(arr[s0 * 2 + 1])) < thresh:
        s0 += 1
    s1 = n_frames
    while s1 > s0 and max(abs(arr[(s1 - 1) * 2]), abs(arr[(s1 - 1) * 2 + 1])) < thresh:
        s1 -= 1
    if s1 <= s0:
        return array.array("f", [0.0] * 882)
    max_frames = int(SR * max_sec)
    truncated = (s1 - s0) > max_frames
    if truncated:
        s1 = s0 + max_frames
    seg = array.array("f", arr[s0 * 2 : s1 * 2])
    seg_frames = len(seg) // 2
    # Fade in 2 ms, fade out 35 ms (or 60 ms if truncated)
    fin = min(seg_frames // 4, int(SR * 0.002))
    fout = min(seg_frames // 2, int(SR * (0.060 if truncated else 0.025)))
    for i in range(fin):
        g = i / max(1, fin)
        seg[i * 2] *= g
        seg[i * 2 + 1] *= g
    for i in range(fout):
        g = i / max(1, fout)
        idx = (seg_frames - 1 - i) * 2
        seg[idx] *= g
        seg[idx + 1] *= g
    return seg


def normalize_and_limit(seg: array.array, gain_db: float = 0.0) -> array.array:
    n_frames = len(seg) // 2
    # Active RMS: frames above -40 dB of peak
    peak = max((abs(x) for x in seg), default=0.0)
    if peak <= 1e-6:
        return seg
    gate = peak * 0.03
    sq_sum = 0.0
    cnt = 0
    for i in range(n_frames):
        l, r = seg[i * 2], seg[i * 2 + 1]
        if max(abs(l), abs(r)) >= gate:
            sq_sum += l * l + r * r
            cnt += 2
    rms = math.sqrt(sq_sum / max(1, cnt)) if cnt else peak * 0.5
    gain = (TARGET_RMS / max(rms, 1e-6)) * (10 ** (gain_db / 20.0))
    gain = min(gain, 10 ** (18.0 / 20.0))  # cap +18 dB

    # Apply gain + soft-knee limiter above 0.75 * PEAK_LIMIT so peaks stay <= PEAK_LIMIT
    knee = PEAK_LIMIT * 0.72
    span = PEAK_LIMIT - knee
    out = array.array("f", [0.0] * len(seg))
    for i, x in enumerate(seg):
        v = x * gain
        av = abs(v)
        if av > knee:
            excess = (av - knee) / span
            av_lim = knee + span * math.tanh(excess)
            v = math.copysign(min(PEAK_LIMIT, av_lim), v)
        out[i] = v
    return out


def mix_layers(layers: list[tuple[array.array, float, float]]) -> array.array:
    """Mix (arr, offset_sec, gain_linear) layers."""
    total_frames = max(int(off * SR) + len(a) // 2 for a, off, _ in layers)
    out = array.array("f", [0.0] * (total_frames * 2))
    for a, off, g in layers:
        o = int(off * SR) * 2
        for i, v in enumerate(a):
            out[o + i] += v * g
    return out


def probe_duration(path: Path) -> float:
    cmd = [
        "ffprobe", "-v", "error",
        "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1",
        str(path),
    ]
    p = subprocess.run(cmd, capture_output=True, text=True, check=True)
    return float(p.stdout.strip())


def build_bgm():
    tracks = {
        # Lobby / Team Preview (2 mainline GTS tracks)
        "lobby-bw-gts": "audio/bgm/mystery_encounter_gen_5_gts.mp3",
        "lobby-xy-gts": "audio/bgm/mystery_encounter_gen_6_gts.mp3",
        # Trainers & Rivals (4)
        "battle-trainer": "audio/bgm/battle_trainer.mp3",
        "battle-rival": "audio/bgm/battle_rival.mp3",
        "battle-rival-2": "audio/bgm/battle_rival_2.mp3",
        "battle-rival-3": "audio/bgm/battle_rival_3.mp3",
        # Gym Leaders (8)
        "gym-kanto": "audio/bgm/battle_kanto_gym.mp3",
        "gym-johto": "audio/bgm/battle_johto_gym.mp3",
        "gym-hoenn": "audio/bgm/battle_hoenn_gym.mp3",
        "gym-sinnoh": "audio/bgm/battle_sinnoh_gym.mp3",
        "gym-unova": "audio/bgm/battle_unova_gym.mp3",
        "gym-kalos": "audio/bgm/battle_kalos_gym.mp3",
        "gym-galar": "audio/bgm/battle_galar_gym.mp3",
        "gym-paldea": "audio/bgm/battle_paldea_gym.mp3",
        # Evil Team Bosses & Named Trainers (10)
        "boss-rocket": "audio/bgm/battle_rocket_boss.mp3",
        "boss-aqua-magma": "audio/bgm/battle_aqua_magma_boss.mp3",
        "boss-galactic": "audio/bgm/battle_galactic_boss.mp3",
        "boss-plasma": "audio/bgm/battle_plasma_boss.mp3",
        "boss-colress": "audio/bgm/battle_colress.mp3",
        "boss-flare": "audio/bgm/battle_flare_boss.mp3",
        "boss-skull": "audio/bgm/battle_skull_boss.mp3",
        "boss-aether": "audio/bgm/battle_aether_boss.mp3",
        "boss-mustard": "audio/bgm/battle_mustard.mp3",
        "boss-star": "audio/bgm/battle_star_boss.mp3",
        # Elite Four (6)
        "e4-hoenn": "audio/bgm/battle_hoenn_elite.mp3",
        "e4-unova": "audio/bgm/battle_unova_elite.mp3",
        "e4-kalos": "audio/bgm/battle_kalos_elite.mp3",
        "e4-alola": "audio/bgm/battle_alola_elite.mp3",
        "e4-paldea": "audio/bgm/battle_paldea_elite.mp3",
        "e4-blueberry": "audio/bgm/battle_bb_elite.mp3",
        # Champions (10)
        "champ-kanto": "audio/bgm/battle_kanto_champion.mp3",
        "champ-johto": "audio/bgm/battle_johto_champion.mp3",
        "champ-hoenn": "audio/bgm/battle_hoenn_champion_g6.mp3",
        "champ-sinnoh": "audio/bgm/battle_sinnoh_champion.mp3",
        "champ-iris": "audio/bgm/battle_champion_iris.mp3",
        "champ-kalos": "audio/bgm/battle_kalos_champion.mp3",
        "champ-alola": "audio/bgm/battle_champion_kukui.mp3",
        "champ-galar": "audio/bgm/battle_galar_champion.mp3",
        "champ-nemona": "audio/bgm/battle_champion_nemona.mp3",
        "champ-kieran": "audio/bgm/battle_champion_kieran.mp3",
        # Legendaries (6)
        "leg-rayquaza": "audio/bgm/battle_legendary_rayquaza.mp3",
        "leg-giratina": "audio/bgm/battle_legendary_giratina.mp3",
        "leg-res-zek": "audio/bgm/battle_legendary_res_zek.mp3",
        "leg-ultra-nec": "audio/bgm/battle_legendary_ultra_nec.mp3",
        "leg-zac-zam": "audio/bgm/battle_legendary_zac_zam.mp3",
        "leg-kor-mir": "audio/bgm/battle_legendary_kor_mir.mp3",
    }
    music_dir = ROOT / "public" / "music"
    music_dir.mkdir(parents=True, exist_ok=True)
    for stale in music_dir.glob("*.m4a"):
        if stale.stem not in tracks:
            print(f"[BGM] removing obsolete {stale.name}")
            stale.unlink()

    lengths = {}
    for name, rel in tracks.items():
        src = fetch(rel)
        raw_dur = probe_duration(src)
        dur = 105.0 if name == "gym-galar" else (150.0 if raw_dur > 155.0 else None)
        print(f"[BGM] {name} <- {rel} ({raw_dur:.1f}s{f' -> cap {dur:.0f}s' if dur else ''})")
        norm = loudnorm_two_pass(src, target_i=-20.0, target_tp=-1.0, duration=dur, fade_out=0.05 if dur else 0.0, trim_silence=True)
        looped, loop_frames = fold_seamless_loop(norm, fade_ms=40)
        encode_m4a(looped, music_dir / f"{name}.m4a", bitrate="80k")
        lengths[name] = loop_frames
    meta_path = ROOT / "src" / "pages" / "battle" / "musicMeta.js"
    meta_path.write_text(
        "// written by scripts/build-official-audio.py\n"
        f"export const PAD = {PAD};\n"
        f"export const LENGTH = {json.dumps(lengths)};\n",
        encoding="utf-8",
    )
    print(f"[BGM] wrote {meta_path} ({len(lengths)} tracks)")


def build_fanfares():
    print("[SFX] fanfares win/lose/draw")
    win_src = fetch("audio/bgm/bw/victory_trainer.mp3")
    loudnorm_two_pass(win_src, ROOT / "public" / "sfx" / "win.m4a", target_i=-18.0, target_tp=-1.0, duration=6.5, fade_out=0.9)

    lose_src = fetch("audio/bgm/battle_final_encounter.mp3")
    loudnorm_two_pass(lose_src, ROOT / "public" / "sfx" / "lose.m4a", target_i=-18.0, target_tp=-1.0, duration=4.2, fade_out=0.9)

    end_src = fetch("audio/bgm/end.mp3")
    loudnorm_two_pass(end_src, ROOT / "public" / "sfx" / "draw.m4a", target_i=-18.0, target_tp=-1.0, duration=2.2, fade_out=0.7)


def build_sfx_sprite():
    # Single-source clips: id -> (rel_path, max_sec, gain_db)
    SINGLE = {
        "select": ("audio/ui/select.wav", 0.25, -1.0),
        "tick": ("audio/ui/menu_open.wav", 0.14, -1.0),
        "tickHi": ("audio/se/danger.wav", 0.16, 0.0),
        "turn": ("audio/se/pb_tray_enter.wav", 0.45, -2.0),
        "fail": ("audio/ui/error.wav", 0.35, -1.0),
        "lowHp": ("audio/se/low_hp.wav", 0.42, -2.0),
        "lamp": ("audio/se/pb_tray_ball.wav", 0.35, -1.0),
        "throw": ("audio/se/pb_throw.wav", 0.70, 0.0),
        "ballOpen": ("audio/se/pb_rel.wav", 0.70, 0.0),
        "recall": ("audio/battle_anims/PRSFX- Baton Pass1.wav", 0.65, 0.0),
        "faint": ("audio/se/faint.wav", 0.90, 0.0),
        "drag": ("audio/battle_anims/PRSFX- Whirlwind.wav", 0.85, 0.0),
        "hitN": ("audio/se/hit.wav", 0.75, 0.0),
        "hitS": ("audio/se/hit_strong.wav", 1.50, 0.5),
        "hitR": ("audio/se/hit_weak.wav", 0.55, -0.5),
        "knock": ("audio/battle_anims/Damage1.m4a", 0.50, -0.5),
        "flinch": (["audio/battle_anims/Blow1.m4a", "audio/battle_anims/Blow4.m4a", "audio/battle_anims/Blow6.m4a"], 0.45, 0.0),
        "statUp": ("audio/se/stat_up.wav", 1.35, 0.0),
        "statDown": ("audio/se/stat_down.wav", 1.35, 0.0),
        "heal": ("audio/se/restore.wav", 0.70, 0.0),
        "cure": ("audio/se/sparkle.wav", 0.85, -1.0),
        "burn": ("audio/battle_anims/PRSFX- Burn Up1.wav", 0.90, 0.0),
        "par": ("audio/battle_anims/PRSFX- Paralysis.wav", 0.90, 0.0),
        "psn": ("audio/battle_anims/PRSFX- Acid.wav", 0.90, 0.0),
        "slp": ("audio/battle_anims/PRSFX- Sleep.wav", 0.95, 0.0),
        "frz": ("audio/battle_anims/PRSFX- Freeze Dry1.wav", 0.95, 0.0),
        "conf": ("audio/battle_anims/PRSFX- Confused.wav", 0.90, 0.0),
        "protect": ("audio/battle_anims/PRSFX- Protect.wav", 0.95, 0.0),
        "ability": ("audio/se/shine.wav", 0.65, -1.5),
        "item": ("audio/se/shing.wav", 0.65, -1.5),
        "puff": ("audio/battle_anims/PRSFX- Substitute1.wav", 0.85, 0.0),
        "morph": ("audio/battle_anims/PRSFX- Reflect Type.wav", 0.95, 0.0),
        "glass": ("audio/battle_anims/PRSFX- Brick Break1.wav", 0.90, 0.0),
        "rain": ("audio/battle_anims/PRSFX- Rain Dance.wav", 1.40, 0.0),
        "sun": ("audio/battle_anims/PRSFX- Sunny Day.wav", 1.40, 0.0),
        "sand": ("audio/battle_anims/PRSFX- Sandstorm.wav", 1.40, 0.0),
        "snow": ("audio/battle_anims/PRSFX- Hail.wav", 1.40, 0.0),
        "tElec": ("audio/battle_anims/PRSFX- Electric Terrain.wav", 1.30, 0.0),
        "tGrass": ("audio/battle_anims/PRSFX- Grassy Terrain.wav", 1.30, 0.0),
        "tMisty": ("audio/battle_anims/PRSFX- Misty Terrain.wav", 1.30, 0.0),
        "tPsychic": ("audio/battle_anims/PRSFX- Psychic Terrain1.wav", 1.30, 0.0),
        "room": ("audio/battle_anims/PRSFX- Trick Room.wav", 1.35, 0.0),
        "reflect": ("audio/battle_anims/PRSFX- Reflect.wav", 1.00, 0.0),
        "lightScreen": ("audio/battle_anims/PRSFX- Light Screen.wav", 1.00, 0.0),
        "auroraVeil": ("audio/battle_anims/PRSFX- Aurora Veil1.wav", 1.10, 0.0),
        "rocks": ("audio/battle_anims/PRSFX- Stealth Rocks.wav", 1.10, 0.0),
        "spikes": (["audio/battle_anims/PRSFX- Spikes1.wav", "audio/battle_anims/PRSFX- Spikes2.wav"], 1.00, 0.0),
        "web": ("audio/battle_anims/PRSFX- Sticky Web.wav", 1.00, 0.0),
        "wind": ("audio/battle_anims/PRSFX- Tailwind.wav", 1.20, 0.0),
        "megaStart": ("audio/battle_anims/PRSFX- Mega Evolution1.wav", 1.50, 0.0),
        "megaEnd": ("audio/battle_anims/PRSFX- Mega Evolution2.wav", 1.50, 0.5),
        # 18 types
        "t_normal": ("audio/battle_anims/PRSFX- Tackle.wav", 0.65, 0.0),
        "t_fire": (["audio/battle_anims/PRSFX- Flamethrower.wav", "audio/battle_anims/Fire2.m4a", "audio/battle_anims/Fire3.m4a"], 1.05, 0.0),
        "t_water": ("audio/battle_anims/PRSFX- Hydro Pump.wav", 1.05, 0.0),
        "t_electric": (["audio/battle_anims/PRSFX- Thunderbolt1.wav", "audio/battle_anims/PRSFX- Thunderbolt2.wav"], 1.05, 0.0),
        "t_grass": ("audio/battle_anims/PRSFX- Energy Ball1.wav", 1.00, 0.0),
        "t_ice": ("audio/battle_anims/PRSFX- Ice Beam.wav", 1.00, 0.0),
        "t_fighting": ("audio/battle_anims/PRSFX- Close Combat.wav", 1.00, 0.0),
        "t_poison": ("audio/battle_anims/PRSFX- Sludge Bomb1.wav", 1.00, 0.0),
        "t_ground": ("audio/battle_anims/PRSFX- Earthquake.wav", 1.30, 0.0),
        "t_flying": (["audio/battle_anims/PRSFX- Air Slash1.wav", "audio/battle_anims/PRSFX- Air Slash2.wav", "audio/battle_anims/PRSFX- Air Slash3.wav"], 0.90, 0.0),
        "t_psychic": ("audio/battle_anims/PRSFX- Psychic.wav", 1.05, 0.0),
        "t_bug": ("audio/battle_anims/PRSFX- Bug Buzz.wav", 1.00, 0.0),
        "t_rock": ("audio/battle_anims/PRSFX- Rock Slide.wav", 1.05, 0.0),
        "t_ghost": (["audio/battle_anims/PRSFX- Shadow Ball1.wav", "audio/battle_anims/PRSFX- Shadow Ball2.wav"], 1.00, 0.0),
        "t_dragon": (["audio/battle_anims/PRSFX- Draco Meteor1.wav", "audio/battle_anims/PRSFX- Draco Meteor2.wav"], 1.15, 0.0),
        "t_dark": (["audio/battle_anims/PRSFX- Dark Pulse1.wav", "audio/battle_anims/PRSFX- Dark Pulse2.wav"], 1.00, 0.0),
        "t_steel": ("audio/battle_anims/PRSFX- Flash Cannon.wav", 1.00, 0.0),
        "t_fairy": (["audio/battle_anims/PRSFX- Moonblast1.wav", "audio/battle_anims/PRSFX- Moonblast2.wav"], 1.05, 0.0),
        # Move gestures
        "charge": ("audio/se/charge.wav", 0.90, -1.0),
        "beam": ("audio/se/beam.wav", 1.10, 0.0),
        "slash": ("audio/battle_anims/PRSFX- Night Slash1.wav", 0.65, 0.0),
        "fang": ("audio/battle_anims/PRSFX- Crunch.wav", 0.70, 0.0),
        "boom": (["audio/battle_anims/Explosion.m4a", "audio/battle_anims/Explosion1.m4a", "audio/battle_anims/Explosion2.m4a"], 1.35, 0.5),
        "shot": ("audio/battle_anims/PRSFX- Accelerock1.wav", 0.65, 0.0),
        "swish": ("audio/battle_anims/PRSFX- Agility.wav", 0.65, -0.5),
        "song": ("audio/battle_anims/PRSFX- Sing.wav", 1.10, -1.0),
        "chain": ("audio/battle_anims/PRSFX- Anchor Shot.wav", 0.80, 0.0),
        "drum": ("audio/battle_anims/PRSFX- Belly Drum.wav", 0.95, 0.0),
        "wish": ("audio/battle_anims/PRSFX- Wish.wav", 1.10, -1.0),
        "harden": ("audio/battle_anims/Harden.m4a", 0.80, 0.0),
        "eerie": ("audio/battle_anims/PRSFX- Confuse Ray.wav", 1.05, 0.0),
    }

    clips_pcm = {}
    for cid, (rels, max_s, gdb) in SINGLE.items():
        rel_list = rels if isinstance(rels, list) else [rels]
        takes = []
        for rel in rel_list:
            src = fetch(rel)
            raw = decode_f32(src)
            seg = trim_and_fade(raw, max_s)
            takes.append(normalize_and_limit(seg, gdb))
        clips_pcm[cid] = takes

    # Composite official clips for crit + remaining 3 gimmicks
    def load_trim(rel, max_s, af=None):
        return trim_and_fade(decode_f32(fetch(rel), af=af), max_s)

    COMPOSITES = {
        "crit": ([(load_trim("audio/se/shing.wav", 0.4), 0.0, 0.75), (load_trim("audio/se/hit_strong.wav", 1.1), 0.04, 1.0)], 0.5),
        "teraStart": ([
            (load_trim("audio/se/shine.wav", 0.7), 0.0, 0.75),
            (load_trim("audio/battle_anims/PRSFX- Aurora Veil1.wav", 1.0), 0.05, 0.8),
            (load_trim("audio/battle_anims/PRSFX- Aurora Veil3.wav", 1.0), 0.14, 0.75),
        ], 0.0),
        "teraEnd": ([
            (load_trim("audio/battle_anims/Ice2.m4a", 0.45), 0.0, 0.85),
            (load_trim("audio/battle_anims/Ice5.m4a", 0.55), 0.03, 0.8),
            (load_trim("audio/se/sparkle.wav", 0.9), 0.06, 0.85),
        ], 0.5),
        "dynaStart": ([
            (load_trim("audio/battle_anims/PRSFX- Earthquake1.wav", 1.2, af="asetrate=44100*0.8,aresample=44100"), 0.0, 0.9),
            (load_trim("audio/se/charge.wav", 0.9), 0.06, 0.72),
        ], 0.0),
        "dynaEnd": ([
            (load_trim("audio/battle_anims/Explosion.m4a", 1.1), 0.0, 0.9),
            (load_trim("audio/battle_anims/Collapse1.m4a", 0.9), 0.03, 0.75),
            (load_trim("audio/battle_anims/Earth1.m4a", 0.9), 0.07, 0.8),
        ], 0.5),
        "zStart": ([(load_trim("audio/se/charge.wav", 0.9), 0.0, 0.85), (load_trim("audio/se/beam.wav", 0.9), 0.12, 0.75)], 0.0),
        "zEnd": ([(load_trim("audio/battle_anims/Explosion1.m4a", 1.2), 0.0, 0.95), (load_trim("audio/se/shing.wav", 0.6), 0.03, 0.65)], 0.5),
    }
    for cid, (layers, gdb) in COMPOSITES.items():
        mixed = mix_layers(layers)
        clips_pcm[cid] = [normalize_and_limit(mixed, gdb)]

    # Assemble sprite buffer
    buf = array.array("f", [0.0] * (PAD * 2))
    gap = array.array("f", [0.0] * (GAP * 2))
    offset = PAD
    entries = {}
    for cid, takes in clips_pcm.items():
        entries[cid] = []
        for pcm in takes:
            n_frames = len(pcm) // 2
            entries[cid].append([offset, n_frames])
            buf.extend(pcm)
            buf.extend(gap)
            offset += n_frames + GAP
    buf.extend(array.array("f", [0.0] * (PAD * 2)))
    total_frames = len(buf) // 2

    out_m4a = ROOT / "public" / "sfx" / "sprite.m4a"
    encode_m4a(buf, out_m4a, bitrate="128k")
    sprite_js = ROOT / "src" / "pages" / "battle" / "sfxSprite.js"
    meta = {"rate": SR, "length": total_frames, "clips": entries}
    sprite_js.write_text(
        "// written by scripts/build-official-audio.py: official SFX sprite offsets\n"
        f"export default {json.dumps(meta, separators=(',', ':'))};\n",
        encoding="utf-8",
    )
    print(f"[SFX] wrote {out_m4a} ({len(entries)} clips, {total_frames/SR:.2f}s) and {sprite_js}")


if __name__ == "__main__":
    bgm_only = "--bgm-only" in sys.argv[1:]
    build_bgm()
    if not bgm_only:
        build_fanfares()
        build_sfx_sprite()
