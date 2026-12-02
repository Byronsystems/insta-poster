"""Synthesise an original, royalty-free soundtrack for a Reel.

Usage:
  python music.py out.wav 19.5 [impact_seconds] [drums_in_seconds] [minor|major]
  python music.py out.wav 21 piano       -> gentle solo piano, no drums
  python music.py out.wav 21 groove      -> upbeat bouncy groove (bass, claps, e-piano, hook)

A minor-key (moody) or major-key (upbeat) bed at 120 BPM: soft pads, sub bass, kick and hats,
with a riser into an impact hit so a big moment in the video can land on it.
"""
import sys
import wave

import numpy as np

SR = 44100
BPM = 120
BEAT = 60 / BPM
MINOR = [  # Am, F, C, G as frequencies (root + triad an octave up)
    [110.00, 220.00, 261.63, 329.63],
    [87.31, 174.61, 220.00, 261.63],
    [130.81, 261.63, 329.63, 392.00],
    [98.00, 196.00, 246.94, 293.66],
]
MAJOR = [  # C, G, Am, F
    [130.81, 261.63, 329.63, 392.00],
    [98.00, 196.00, 246.94, 293.66],
    [110.00, 220.00, 261.63, 329.63],
    [87.31, 174.61, 220.00, 261.63],
]


def env(n, attack, release):
    e = np.ones(n)
    a, r = int(attack * SR), int(release * SR)
    e[:a] = np.linspace(0, 1, a)
    e[n - r:] *= np.linspace(1, 0, r)
    return e


def pad(freq, n, detune):
    t = np.arange(n) / SR
    # a few soft harmonics instead of a filtered saw
    return sum(np.sin(2 * np.pi * freq * h * (1 + detune) * t) / h ** 1.6 for h in range(1, 6))


def kick(n=int(0.45 * SR)):
    t = np.arange(n) / SR
    freq = 45 + 85 * np.exp(-t * 28)
    return np.sin(2 * np.pi * np.cumsum(freq) / SR) * np.exp(-t * 7)


def hat(rng, n=int(0.06 * SR)):
    noise = np.diff(rng.standard_normal(n + 1))  # crude high-pass
    return noise * np.exp(-np.arange(n) / SR * 70) * 0.25


def place(track, sound, at):
    i = int(at * SR)
    end = min(len(track), i + len(sound))
    if i < end:
        track[i:end] += sound[:end - i]


def compose(seconds, impact=None, drums_in=2.0, chords=MINOR):
    rng = np.random.default_rng(7)
    n = int(seconds * SR)
    left, right = np.zeros(n), np.zeros(n)
    bar = 4 * BEAT

    # pads + sub bass, one chord per bar
    for b in range(int(seconds / bar) + 1):
        chord = chords[b % len(chords)]
        start, length = b * bar, int(bar * SR)
        e = env(length, 0.35, 0.4)
        for side, detune in ((left, -0.002), (right, 0.002)):
            place(side, sum(pad(f, length, detune) for f in chord[1:]) * e * 0.05, start)
        t = np.arange(length) / SR
        pump = 1 - 0.6 * np.exp(-(t % BEAT) * 9)  # sidechain-style breathing
        sub = np.sin(2 * np.pi * chord[0] / 2 * t) * env(length, 0.02, 0.1) * pump * 0.22
        place(left, sub, start)
        place(right, sub, start)

    # drums
    beat_t = drums_in
    while beat_t < seconds - 1.0:
        k = kick() * 0.55
        place(left, k, beat_t)
        place(right, k, beat_t)
        for off, pan in ((0, 0.6), (BEAT / 2, 1.0)):
            h = hat(rng)
            place(left, h * pan, beat_t + off)
            place(right, h * (1.6 - pan), beat_t + off)
        beat_t += BEAT

    # riser into an impact
    if impact:
        rise = int(1.6 * SR)
        noise = np.diff(rng.standard_normal(rise + 1)) * np.linspace(0, 1, rise) ** 2 * 0.12
        place(left, noise, impact - 1.6)
        place(right, noise, impact - 1.6)
        t = np.arange(int(1.5 * SR)) / SR
        boom = np.sin(2 * np.pi * (40 + 60 * np.exp(-t * 10)) * t) * np.exp(-t * 3) * 0.7
        place(left, boom, impact)
        place(right, boom, impact)

    # simple room reverb
    for side in (left, right):
        wet = np.zeros(n)
        for delay, gain in ((0.031, .3), (0.053, .25), (0.089, .2), (0.137, .15), (0.211, .1)):
            d = int(delay * SR)
            wet[d:] += side[:-d] * gain
        side += wet

    stereo = np.stack([left, right], axis=1)
    stereo *= env(n, 0.8, 1.5)[:, None]
    stereo /= np.abs(stereo).max() / 0.89
    return stereo


def piano_note(freq, length):
    t = np.arange(int(length * SR)) / SR
    tone = sum(np.sin(2 * np.pi * freq * h * t) * np.exp(-t * (1.2 + h * 0.9)) / h ** 1.3 for h in range(1, 7))
    return tone * np.minimum(t / 0.005, 1)  # soft hammer attack


def piano(seconds):
    """Slow, warm arpeggios (F, C/E, Dm, Bb) with a sparse melody on top."""
    n = int(seconds * SR)
    left, right = np.zeros(n), np.zeros(n)
    beat = 60 / 66
    chords = [[87.31, 130.81, 174.61, 220.00, 261.63], [82.41, 130.81, 164.81, 196.00, 261.63],
              [73.42, 110.00, 146.83, 174.61, 220.00], [58.27, 116.54, 146.83, 174.61, 233.08]]
    melody = [(0, 523.25), (2, 440.00), (4, 392.00), (6, 440.00), (8, 349.23), (10, 392.00),
              (12, 440.00), (14, 466.16), (16, 440.00), (18, 349.23), (20, 392.00), (22, 349.23)]
    t, b = 0.0, 0
    while t < seconds - 1:
        chord = chords[(b // 4) % len(chords)]
        for i, f in enumerate(chord[:4] if b % 2 else chord[1:]):
            note = piano_note(f, 3.5) * 0.18
            at = t + i * beat / 4
            place(left, note * (1.1 - i * 0.1), at)
            place(right, note * (0.7 + i * 0.1), at)
        t += beat
        b += 1
    for beat_no, f in melody:
        if beat_no * beat < seconds - 2:
            note = piano_note(f, 4) * 0.22
            place(left, note, beat_no * beat + 0.02)
            place(right, note, beat_no * beat)
    for side in (left, right):  # longer, softer hall reverb
        wet = np.zeros(n)
        for delay, gain in ((0.043, .35), (0.071, .3), (0.113, .26), (0.167, .22), (0.239, .18), (0.331, .14), (0.457, .1)):
            d = int(delay * SR)
            wet[d:] += side[:-d] * gain
        side += wet
    stereo = np.stack([left, right], axis=1)
    stereo *= env(n, 1.0, 2.5)[:, None]
    stereo /= np.abs(stereo).max() / 0.8
    return stereo


def clap(rng, n=int(0.18 * SR)):
    t = np.arange(n) / SR
    noise = np.diff(rng.standard_normal(n + 1))
    bursts = sum(np.exp(-np.maximum(t - d, 0) * 60) * (t >= d) for d in (0, 0.01, 0.02))
    return noise * bursts * 0.22


def pluck(freq, length, bright=5):
    t = np.arange(int(length * SR)) / SR
    return sum(np.sin(2 * np.pi * freq * h * t) * np.exp(-t * (6 + h * bright)) / h for h in range(1, 6))


def groove(seconds):
    """Upbeat, bouncy groove at 100 BPM: e-piano chords, walking bass, claps, swung hats, plucky hook."""
    rng = np.random.default_rng(11)
    n = int(seconds * SR)
    left, right = np.zeros(n), np.zeros(n)
    beat = 60 / 100
    bar = 4 * beat
    # Fmaj7, Em7, Dm7, Cmaj7 (bass root + chord tones)
    prog = [(87.31, [220.00, 261.63, 329.63, 349.23]), (82.41, [196.00, 246.94, 293.66, 329.63]),
            (73.42, [174.61, 220.00, 261.63, 293.66]), (65.41, [164.81, 196.00, 246.94, 261.63])]
    hook = [0, 2, 4, 2, 5, 4, 2, 1]  # chord-tone indexes for the lead
    for b in range(int(seconds / bar) + 1):
        root, tones = prog[b % 4]
        t0 = b * bar
        # e-piano stabs on the off-beats
        for step in (0.5, 1.5, 2.5, 3.5):
            stab = sum(pluck(f, 0.5, 3) for f in tones) * 0.05
            place(left, stab * 1.1, t0 + step * beat)
            place(right, stab * 0.9, t0 + step * beat + 0.008)
        # bouncy bass: root, octave, fifth pattern on eighths
        for i, mult in enumerate([1, 1, 2, 1, 1.5, 1, 2, 1.5]):
            note = pluck(root * mult, 0.28, 2) * 0.32
            place(left, note, t0 + i * beat / 2)
            place(right, note, t0 + i * beat / 2)
        # plucky hook from bar 2 onwards
        if b >= 1:
            scale = sorted(tones + [tones[0] * 2, tones[1] * 2])
            for i, idx in enumerate(hook):
                if (b + i) % 3 != 2:
                    f = scale[idx % len(scale)] * 2
                    note = pluck(f, 0.35, 8) * 0.07
                    place(left, note * 0.8, t0 + i * beat / 2)
                    place(right, note * 1.2, t0 + i * beat / 2 + 0.012)
    # drums from bar 2
    t = bar
    i = 0
    while t < seconds - 1.0:
        if i % 4 in (0, 2):
            k = kick() * 0.5
            place(left, k, t)
            place(right, k, t)
        if i % 4 in (1, 3):
            c = clap(rng)
            place(left, c, t)
            place(right, c, t)
        for off, g in ((0, 0.7), (beat * 0.58, 1.0)):  # swung hats
            h = hat(rng) * g
            place(left, h * 0.8, t + off)
            place(right, h * 1.1, t + off)
        t += beat
        i += 1
    for side in (left, right):
        wet = np.zeros(n)
        for delay, gain in ((0.027, .25), (0.047, .2), (0.083, .15), (0.131, .1)):
            d = int(delay * SR)
            wet[d:] += side[:-d] * gain
        side += wet
    stereo = np.stack([left, right], axis=1)
    stereo *= env(n, 0.3, 1.5)[:, None]
    stereo /= np.abs(stereo).max() / 0.89
    return stereo


def save(path, stereo):
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((stereo * 32767).astype("<i2").tobytes())


if __name__ == "__main__":
    out, seconds, *rest = sys.argv[1:]
    if rest == ["piano"]:
        save(out, piano(float(seconds)))
        print(out)
        sys.exit()
    if rest == ["groove"]:
        save(out, groove(float(seconds)))
        print(out)
        sys.exit()
    impact = float(rest[0]) if rest else None
    drums_in = float(rest[1]) if len(rest) > 1 else 2.0
    chords = MAJOR if len(rest) > 2 and rest[2] == "major" else MINOR
    save(out, compose(float(seconds), impact, drums_in, chords))
    print(out)
