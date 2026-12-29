"""Blender frames (PNG with alpha) to the web sets in public/cast. Run: python blender/pack.py <folder with one sub-folder per person>"""
import sys, os
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
src, dst = sys.argv[1], os.path.join(os.path.dirname(__file__), '..', 'public', 'cast'); jobs = []
for who in sorted(os.listdir(src)):
    fr = sorted(f for f in os.listdir(f'{src}/{who}') if f.endswith('.png'))
    for d in 'ls': os.makedirs(f'{dst}/{d}/{who}', exist_ok=True)
    jobs += [(who, f, f == fr[-1]) for f in fr]
def one(j):
    who, f, last = j; im = Image.open(f'{src}/{who}/{f}').convert('RGBA'); n = f[:-4]
    for d, px, q in (('l', 900, 68), ('s', 560, 64)): im.resize((px, px), Image.LANCZOS).save(f'{dst}/{d}/{who}/{n}.webp', quality=q, alpha_quality=70, method=6)
    if last: im.save(f'{dst}/{who}.webp', quality=86, method=6)
with ThreadPoolExecutor(6) as ex: list(ex.map(one, jobs))
