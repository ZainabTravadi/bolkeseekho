// Validate PCM chunks instead of trusting a client-supplied duration.
export function wavDuration(bytes: Uint8Array): number | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const ascii = (at: number, count: number) => String.fromCharCode(...bytes.subarray(at, at + count));
  if (bytes.length < 44 || ascii(0,4) !== "RIFF" || ascii(8,4) !== "WAVE" || view.getUint32(4,true) + 8 !== bytes.length) return null;
  let rate = 0, dataSize = -1, fmt = false;
  for (let pos = 12; pos + 8 <= bytes.length;) {
    const name = ascii(pos,4), size = view.getUint32(pos+4,true), start = pos+8;
    if (start + size > bytes.length) return null;
    if (name === "fmt ") {
      if (fmt || size < 16) return null;
      const format = view.getUint16(start,true), channels = view.getUint16(start+2,true), sampleRate = view.getUint32(start+4,true), byteRate = view.getUint32(start+8,true), align = view.getUint16(start+12,true), bits = view.getUint16(start+14,true);
      if (format !== 1 || channels < 1 || channels > 2 || !sampleRate || ![8,16,24,32].includes(bits) || align !== channels * bits / 8 || byteRate !== sampleRate * align) return null;
      fmt = true; rate = byteRate;
    }
    if (name === "data") { if (dataSize !== -1) return null; dataSize = size; }
    pos = start + size + (size % 2);
    if (pos > bytes.length) return null;
  }
  return fmt && dataSize >= 0 && rate ? dataSize / rate : null;
}
