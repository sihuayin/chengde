"""Lossless predictor for signed little-endian elevation grids, format 1."""
from struct import iter_unpack


def encode(raw, width=769):
    samples = [height for height, in iter_unpack('<h', raw)]
    count = len(samples)
    output = bytearray(count * 2)
    for i, height in enumerate(samples):
        left = samples[i - 1] if i % width else 0
        above = samples[i - width] if i >= width else 0
        corner = samples[i - width - 1] if i >= width and i % width else 0
        predicted = min(max(left, above), max(min(left, above), left + above - corner))
        delta = height - predicted
        value = (delta << 1) ^ (delta >> 31)
        output[i] = value & 255
        output[i + count] = value >> 8
    return bytes(output)
