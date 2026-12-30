# Vlastná pixelová ikona (krompáč nad trávou).
import struct, zlib, pathlib
ART = [
 "................","................","....SSSSSSS.....","...SssssssssS...","..Ss.......hsS..",
 "..S.......hH.sS.","..........hH..S.",".........hH.....","........hH......",".......hH.......",
 "......hH........",".....hH.........","GGGGhHGGGGGGGGGG","gggggggggggggggg","DDDdDDDDDdDDDDDD","DDDDDDDdDDDDDdDD"]
C = {'.':(31,58,92),'S':(148,163,184),'s':(226,232,240),'h':(201,154,99),'H':(138,90,50),'G':(111,220,124),'g':(63,160,77),'D':(122,85,54),'d':(99,66,40)}
def png(size):
    k = size // 16
    rows = b''.join(b'\0' + b''.join(bytes(C[ch]) * k for ch in ART[y // k]) for y in range(size))
    chunk = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))
    return b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', size, size, 8, 2, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(rows, 9)) + chunk(b'IEND', b'')
out = pathlib.Path(__file__).resolve().parent.parent / 'icons'
for s in (192, 512):
    (out / f'icon-{s}.png').write_bytes(png(s))
