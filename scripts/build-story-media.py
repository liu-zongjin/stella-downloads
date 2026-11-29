#!/usr/bin/env python3
"""Create lightweight, silent website previews from the approved one-minute film."""
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from pathlib import Path
import argparse
import hashlib
import json
import os
import shutil
import subprocess

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
MEDIA = ROOT / 'docs' / 'media'
OUT = MEDIA / 'story-20261129'
FILM = MEDIA / 'stella-introduction-20261129.mp4'
CLIPS = (
    # name, start, length, poster offset, optional crop in the 2560x1440 film
    ('case-intake', 4.05, 7.25, 1.0, None),
    ('case-timeline', 11.75, 2.20, .35, '2000:1080:280:200'),
    ('case-evidence', 14.05, 2.35, .35, None),
    ('case-research', 18.05, 3.95, 1.35, None),
    ('hero-ai-answer', 20.65, 2.80, .65, None),
    ('case-source', 22.05, 2.35, .72, None),
    ('case-report', 24.55, 6.85, 3.45, None),
    ('judicial-sms', 31.65, 6.70, 3.65, None),
    ('shortcut', 38.55, 3.80, 1.20, None),
    ('workspace-agent', 42.55, 3.80, 2.50, None),
    ('online-filing', 46.60, 10.15, 2.75, None),
)


def ffmpeg():
    candidate = os.environ.get('STELLA_FFMPEG') or shutil.which('ffmpeg')
    if candidate:
        return candidate
    cached = Path.home() / '.cache/stella-video-tools/imageio_ffmpeg/binaries/ffmpeg-macos-aarch64-v7.1'
    if cached.is_file():
        return str(cached)
    raise SystemExit('请安装 ffmpeg，或通过 STELLA_FFMPEG 指定其路径。')


def run(*args):
    return subprocess.run([ffmpeg(), '-hide_banner', '-loglevel', 'error', *map(str, args)], check=True)


def poster(path, target, time):
    image = subprocess.check_output([
        ffmpeg(), '-hide_banner', '-loglevel', 'error', '-ss', str(time), '-i', str(path),
        '-frames:v', '1', '-f', 'image2pipe', '-vcodec', 'png', '-'
    ])
    with Image.open(BytesIO(image)) as frame:
        frame.convert('RGB').save(target, 'WEBP', quality=86, method=5)


def build(item):
    name, start, duration, poster_at, crop = item
    target = OUT / (name + '.mp4')
    filters = ([f'crop={crop}'] if crop else []) + ['fps=24', 'scale=1600:-2:flags=lanczos', 'setsar=1']
    run('-y', '-ss', str(start), '-i', FILM, '-t', str(duration), '-an',
        '-vf', ','.join(filters), '-c:v', 'libx264', '-threads', '2', '-preset', 'veryfast',
        '-crf', '23', '-g', '48', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', target)
    poster(target, OUT / (name + '.webp'), poster_at)
    print('已生成', name, flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--input', type=Path, help='已确认的一分钟成片（未指定时使用官网媒体文件）')
    args = parser.parse_args()
    if args.input:
        MEDIA.mkdir(parents=True, exist_ok=True)
        if args.input.resolve() != FILM.resolve():
            shutil.copyfile(args.input, FILM)
    if not FILM.is_file():
        raise SystemExit(f'找不到成片：{FILM}')
    OUT.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(max_workers=3) as pool:
        list(pool.map(build, CLIPS))
    poster(FILM, MEDIA / 'stella-introduction-20261129-poster.webp', 2.8)
    digest = hashlib.sha256(FILM.read_bytes()).hexdigest()
    manifest = {'source': FILM.name, 'source_sha256': digest, 'clips': [
        {'name': n, 'start_seconds': s, 'duration_seconds': d} for n, s, d, _, _ in CLIPS
    ]}
    (OUT / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')


if __name__ == '__main__':
    main()
