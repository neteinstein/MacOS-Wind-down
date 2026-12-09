"""Looping, silent WebP preview of brag.mp4 for the README (skips frame 0, the baked-in poster)."""
import subprocess
import sys

from PIL import Image

src, out, width, fps, quality = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5])
height = width * 9 // 16
cmd = ["ffmpeg", "-loglevel", "error", "-i", src, "-vf",
       f"select=gte(n\\,1),fps={fps},scale={width}:{height}:flags=lanczos", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]
raw = subprocess.run(cmd, check=True, capture_output=True).stdout
size = width * height * 3
frames = [Image.frombytes("RGB", (width, height), raw[i:i + size]) for i in range(0, len(raw), size)]
frames[0].save(out, save_all=True, append_images=frames[1:], duration=round(1000 / fps), loop=0,
               lossless=False, quality=quality, method=4, kmin=1, kmax=2, allow_mixed=False, minimize_size=False)
print(f"{len(frames)} frames at {fps} fps, {width}x{height}")
