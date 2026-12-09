"""The soundtrack: a 90 BPM electric piano groove in D major that winds down with the Mac.

At bedtime a low-pass closes and the volume follows Wind-down's own curve (volume * (1 - level)^2,
from SoundMath as ported to site/main.js), at lights out only a muffled pad is left, and at 07:00 it
all comes back. Effects are bells and swells in the same key, on the same beat grid, in the same room.
Writes audio.wav (48 kHz, stereo, 24-bit).
"""
import sys
import wave

import numpy as np

SR = 48000
BPM = 90
BEAT = 60 / BPM
BAR = 4 * BEAT
DUR = 8 * BAR
N = int(round(DUR * SR))
rng = np.random.default_rng(42)

T_REVEAL, T_NIGHT, T_BED, T_LIGHTS = BAR, 2 * BAR, 3 * BAR, 4 * BAR
T_OFF, T_MORNING, T_OUTRO = 4 * BAR + 2 * BEAT, 5 * BAR, 6 * BAR
T_FINAL, T_HOUSE = 7 * BAR, 7 * BAR + 2 * BEAT


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def at(beats):
    """Seconds for a position in beats, with a light 16th-note swing."""
    whole, frac = divmod(beats, 0.5)
    if abs(frac - 0.25) < 1e-6:
        frac = 0.28
    return (whole * 0.5 + frac) * BEAT


class Bus:
    def __init__(self):
        self.x = np.zeros((2, N + SR * 4))

    def add(self, t, sig, gain=1.0, pan=0.0):
        i = int(round(t * SR))
        if i >= N:
            return
        sig = sig[: self.x.shape[1] - i]
        l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        self.x[0, i : i + len(sig)] += sig * gain * l * np.sqrt(2)
        self.x[1, i : i + len(sig)] += sig * gain * r * np.sqrt(2)


def tvec(dur):
    return np.arange(int(dur * SR)) / SR


def adsr(t, a, dur, rel):
    env = np.minimum(1, t / max(a, 1e-4))
    return env * np.where(t > dur, np.exp(-(t - dur) / rel), 1.0)


def fft_filter(x, lo=0.0, hi=None):
    """Band-pass by FFT, for short noise bursts."""
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    m = np.ones_like(f)
    if lo:
        m *= 1 / np.sqrt(1 + (lo / np.maximum(f, 1)) ** 4)
    if hi:
        m *= 1 / np.sqrt(1 + (f / hi) ** 4)
    return np.fft.irfft(X * m, len(x))


# ---------- Instruments ----------

def epiano(m, dur, vel):
    f = hz(m)
    t = tvec(dur + 1.6)
    index = (1.4 * vel + 0.3) * np.exp(-t * 5) + 0.15
    body = np.sin(2 * np.pi * f * t + index * np.sin(2 * np.pi * f * t))
    tine = 0.12 * vel * np.sin(2 * np.pi * f * 7.0 * t) * np.exp(-t * 30)
    trem = 1 + 0.12 * np.sin(2 * np.pi * 4.2 * t)
    env = adsr(t, 0.003, dur, 0.18) * np.exp(-t * 0.9)
    return (body * env * trem + tine * adsr(t, 0.001, dur, 0.05)) * vel


def bass(m, dur, vel):
    f = hz(m)
    t = tvec(dur + 0.4)
    s = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(4 * np.pi * f * t) + 0.08 * np.sin(6 * np.pi * f * t)
    env = adsr(t, 0.006, dur, 0.07) * (0.75 + 0.25 * np.exp(-t * 4))
    return np.tanh(1.3 * s * env) * vel


def pluck(m, vel):
    f = hz(m)
    t = tvec(0.9)
    s = np.zeros_like(t)
    for k in range(1, 14):
        if k * f > 16000:
            break
        s += np.sin(2 * np.pi * k * f * t) / k * np.exp(-t * (7 + 5 * k))
    return s * np.minimum(1, t / 0.002) * vel


def bell(m, vel, decay=1.6):
    f = hz(m)
    t = tvec(decay * 3)
    s = (np.sin(2 * np.pi * f * t) * np.exp(-t / decay)
         + 0.35 * np.sin(2 * np.pi * f * 2.0 * t) * np.exp(-t / (decay * 0.5))
         + 0.16 * np.sin(2 * np.pi * f * 3.01 * t) * np.exp(-t / (decay * 0.25))
         + 0.08 * np.sin(2 * np.pi * f * 4.17 * t) * np.exp(-t / (decay * 0.12)))
    return s * np.minimum(1, t / 0.002) * vel


def pad(notes, dur, vel, attack=0.6):
    t = tvec(dur + 1.5)
    s = np.zeros_like(t)
    for m in notes:
        f = hz(m)
        for cents in (-7, 0, 7):
            fd = f * 2 ** (cents / 1200)
            ph = rng.uniform(0, 2 * np.pi)
            for k in range(1, 10):
                if k * fd > 6000:
                    break
                s += np.sin(2 * np.pi * k * fd * t + ph * k) / (k ** 1.3)
    env = adsr(t, attack, dur, 0.7)
    return s / (len(notes) * 3) * env * vel


def kick(vel):
    t = tvec(0.5)
    freq = 46 + 70 * np.exp(-t * 32)
    ph = 2 * np.pi * np.cumsum(freq) / SR
    s = np.sin(ph) * np.exp(-t * 7.5) + 0.25 * np.exp(-t * 300) * fft_filter(rng.standard_normal(len(t)), 800, 4000)
    return np.tanh(1.5 * s) * vel


def snare(vel):
    t = tvec(0.35)
    noise = fft_filter(rng.standard_normal(len(t)), 900, 6500) * np.exp(-t * 22)
    tone = np.sin(2 * np.pi * 185 * t) * np.exp(-t * 30)
    return (0.55 * noise + 0.5 * tone) * vel


def hat(vel, open_=False):
    t = tvec(0.3 if open_ else 0.08)
    s = fft_filter(rng.standard_normal(len(t)), 7000, 15000) * np.exp(-t * (16 if open_ else 70))
    return s * vel


def swell(dur, lo, hi):
    """Filtered noise rising into a downbeat, cut on it."""
    t = tvec(dur)
    s = fft_filter(rng.standard_normal(len(t)), lo, hi)
    tail = np.clip((dur - t) / 0.015, 0, 1)                        # no click where it's cut
    return s * (t / dur) ** 2.5 * tail


# ---------- Arrangement ----------

music, drums, fx = Bus(), Bus(), Bus()

CHORDS = {  # bar: [(beat, voicing, bass note, length in beats)]
    0: [(0, [54, 57, 61, 64], 38, 4)],               # Dmaj9
    1: [(0, [50, 54, 57, 61], 35, 4)],               # Bm9
    2: [(0, [54, 57, 59, 62], 31, 4)],               # Gmaj9 (6/9)
    3: [(0, [55, 59, 62, 66], 40, 2), (2, [55, 59, 62, 64], 33, 2)],  # Em9, A11
    5: [(0, [54, 57, 61, 64], 38, 4)],               # Dmaj9: morning
    6: [(0, [54, 57, 59, 62], 31, 2), (2, [55, 59, 62, 64], 33, 2)],  # Gmaj9, A11
}

for bar, chords in CHORDS.items():
    b0 = bar * 4
    for beat, voicing, root, length in chords:
        # Electric piano: on the chord, then pushed hits.
        hits = [(0, 1.4, 0.95), (1.5, 0.9, 0.7), (2.75, 1.1, 0.8)] if length == 4 else [(0, 1.2, 0.95), (1.5, 0.45, 0.65)]
        for off, dur, v in hits:
            for j, m in enumerate(voicing):
                music.add(at(b0 + beat + off), epiano(m, dur * BEAT, v), 0.11, pan=-0.35 + 0.23 * j)
        # Bass.
        pattern = [(0, 1.3, 1.0), (1.75, 0.4, 0.7), (2.5, 1.2, 0.9)] if length == 4 else [(0, 1.3, 1.0), (1.5, 0.4, 0.7)]
        for off, dur, v in pattern:
            note = root + (12 if off == 1.75 else 0)
            music.add(at(b0 + beat + off), bass(note, dur * BEAT, v), 0.30)
        # Plucked 16ths: busy in the hook and the reveal, back in the morning and the outro.
        if bar in (0, 1, 2, 5, 6):
            tones = sorted(v + 12 for v in voicing)
            seq = [tones[i] for i in (0, 1, 2, 3, 2, 1, 2, 3)]
            for k in range(int(length * 4)):
                if bar == 2 and k % 2:
                    continue
                if bar == 5 and beat + k / 4 < 2:
                    continue
                vel = 0.8 if k % 4 == 0 else 0.55
                music.add(at(b0 + beat + k / 4), pluck(seq[k % 8], vel), 0.055, pan=0.45 if k % 2 else -0.15)

# Bar 5, lights out: a muffled Gmaj7 pad and a few bells, like stars.
music.add(T_LIGHTS, pad([43, 55, 59, 62, 66], 2 * BAR - 0.2, 1.0, attack=0.25), 0.36)
music.add(T_LIGHTS, bass(31, 1.8 * BEAT, 0.8), 0.25)
for beat, m in [(1.5, 83), (2.5, 78), (3.25, 86)]:
    music.add(T_LIGHTS + at(beat), bell(m, 0.6, 1.4), 0.08, pan=0.4 if m % 2 else -0.4)
# Bar 8: the final chord, held.
music.add(T_FINAL, pad([38, 54, 57, 61, 64, 69], BAR - 0.4, 1.0, attack=0.05), 0.30)
for j, m in enumerate([54, 57, 61, 64]):
    music.add(T_FINAL, epiano(m, 2.2 * BEAT, 0.9), 0.12, pan=-0.35 + 0.23 * j)
music.add(T_FINAL, bass(38, 2.5 * BEAT, 1.0), 0.30)

# Drums.
for bar in range(8):
    b0 = bar * 4
    if bar in (4,):
        continue
    if bar == 7:
        drums.add(at(b0), kick(1.0), 0.5)
        drums.add(at(b0), hat(0.8, True), 0.05, pan=0.3)
        continue
    for k in (0, 2.5):
        if bar == 5 and k == 0:
            drums.add(at(b0), kick(1.0), 0.55)
            continue
        drums.add(at(b0 + k), kick(1.0 if k == 0 else 0.8), 0.5)
    if bar == 1 or bar == 6:
        drums.add(at(b0 + 3.75), kick(0.55), 0.4)
    for k in (1, 3):
        if bar == 3 and k == 3:
            continue
        drums.add(at(b0 + k), snare(1.0), 0.15, pan=0.05)
    if bar in (0, 1):
        steps = [i / 4 for i in range(16)]
    elif bar in (2, 6):
        steps = [i / 2 for i in range(8)]
    elif bar == 5:
        steps = [2 + i / 2 for i in range(4)]
    else:
        steps = []
    for s in steps:
        accent = 1.0 if (s * 2) % 2 == 1 else 0.6
        drums.add(at(b0 + s), hat(accent, open_=(s % 4 == 3.5)), 0.05, pan=0.35)

# Effects, in key and on the grid.
fx.add(T_REVEAL - BEAT, swell(BEAT, 400, 6000), 0.03)
for k, m in enumerate([86, 93, 90]):                            # D6, A6, F#6 as the icon pops
    fx.add(T_REVEAL + k * BEAT / 4, bell(m, 0.8, 1.2), 0.09, pan=(-0.3, 0.3, 0.0)[k])
fx.add(T_NIGHT + BEAT / 2, bell(81, 0.8, 0.9), 0.10, pan=-0.1)  # the reminder: A5 ...
fx.add(T_NIGHT + BEAT, bell(78, 0.8, 1.2), 0.10, pan=0.1)       # ... F#5
fx.add(T_OFF, bass(26, 0.5, 0.9), 0.30)                         # displays off: a low D
fx.add(T_MORNING - 2 * BEAT, swell(2 * BEAT, 400, 6000), 0.045)  # the night ends
for m in (86, 90, 93):                                          # good morning: D6, F#6, A6
    fx.add(T_MORNING, bell(m, 0.8, 1.6), 0.07)
fx.add(T_OUTRO, bell(86, 0.7, 1.4), 0.08, pan=-0.2)
fx.add(T_OUTRO + BEAT / 2, bell(93, 0.6, 1.4), 0.06, pan=0.2)
for m in (86, 93):
    fx.add(T_FINAL, bell(m, 0.7, 2.0), 0.07)
fx.add(T_HOUSE, bell(74, 0.6, 1.8), 0.07)                       # the house light goes out


# ---------- Wind-down on the music: a closing low-pass, and the volume on the app's curve ----------

def level_at(t):
    """How far the night has faded in, 0 to 1, like the app's level."""
    fade_in = np.clip((t - T_BED) / (3 * BEAT), 0, 1)           # 22:30 to 23:00, as on screen
    back = np.clip((t - T_MORNING) / (2.5 * BEAT), 0, 1)        # 07:00 to 07:15
    lvl = np.where(t < T_MORNING, fade_in, 1 - back)
    return lvl


def winddown(x):
    hop, nfft = 256, 2048
    win = np.hanning(nfft)
    pad_ = np.zeros((2, x.shape[1] + nfft))
    pad_[:, nfft // 2 : nfft // 2 + x.shape[1]] = x
    frames = (pad_.shape[1] - nfft) // hop + 1
    idx = np.arange(nfft)[None, :] + hop * np.arange(frames)[:, None]
    f = np.fft.rfftfreq(nfft, 1 / SR)
    tc = np.arange(frames) * hop / SR
    lvl = level_at(tc)
    deep = np.clip((tc - T_LIGHTS) / BEAT, 0, 1) * (1 - np.clip((tc - (T_MORNING - BEAT)) / BEAT, 0, 1))
    cutoff = np.exp(np.log(16000) + (np.log(1100) - np.log(16000)) * lvl - np.log(1100 / 650) * deep)
    gain = 0.32 + 0.68 * (1 - lvl) ** 2                         # never quite silent
    mask = gain[:, None] / np.sqrt(1 + (f[None, :] / cutoff[:, None]) ** 6)
    out = np.zeros_like(pad_)
    norm = np.zeros(pad_.shape[1])
    for ch in range(2):
        spec = np.fft.rfft(pad_[ch][idx] * win, axis=1) * mask
        seg = np.fft.irfft(spec, nfft, axis=1) * win
        for k in range(frames):
            out[ch, k * hop : k * hop + nfft] += seg[k]
    for k in range(frames):
        norm[k * hop : k * hop + nfft] += win ** 2
    out /= np.maximum(norm, 1e-6)
    return out[:, nfft // 2 : nfft // 2 + x.shape[1]]


# ---------- One room for everything ----------

def reverb_ir(seconds=2.2):
    t = tvec(seconds)
    ir = np.zeros((2, len(t)))
    bands = [(20, 300, 1.9), (300, 1200, 1.7), (1200, 4000, 1.3), (4000, 9000, 0.8), (9000, 20000, 0.45)]
    for ch in range(2):
        noise = rng.standard_normal(len(t))
        for lo, hi, rt in bands:
            ir[ch] += fft_filter(noise, lo, hi) * np.exp(-6.91 * t / rt)
    pre = int(0.018 * SR)
    ir = np.concatenate([np.zeros((2, pre)), ir], axis=1)
    return ir / np.sqrt(np.sum(ir ** 2, axis=1, keepdims=True))


def convolve(x, ir):
    n = x.shape[1] + ir.shape[1]
    size = 1 << (n - 1).bit_length()
    return np.stack([np.fft.irfft(np.fft.rfft(x[c], size) * np.fft.rfft(ir[c], size), size)[: x.shape[1]] for c in range(2)])


ir = reverb_ir()
dry = music.x + drums.x * np.array([[1.0], [1.0]])
dry = winddown(dry)
room = convolve(dry * 0.9 + fx.x * 1.4 + drums.x * 0.0, ir)
mix = dry + fx.x + 0.22 * room

# Master: a gentle fade at the very end, soft saturation, peak at -1 dBFS.
mix = mix[:, :N]
t = np.arange(N) / SR
mix *= np.clip((DUR - t) / 0.35, 0, 1) ** 1.5
mix = np.tanh(mix * 1.1) / 1.1
mix *= 10 ** (-2 / 20) / np.max(np.abs(mix))

out = sys.argv[1] if len(sys.argv) > 1 else "audio.wav"
pcm = (np.clip(mix.T, -1, 1) * (2 ** 23 - 1)).astype(np.int32)
data = np.zeros((N, 2, 3), dtype=np.uint8)
for b in range(3):
    data[:, :, b] = (pcm >> (8 * b)) & 0xFF
with wave.open(out, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(3)
    w.setframerate(SR)
    w.writeframes(data.tobytes())
print(f"wrote {out}: {DUR:.3f} s, {N} samples")
