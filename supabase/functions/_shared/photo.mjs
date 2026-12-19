// Accept only a freshly encoded, single-scan baseline JPEG. Discard all APP
// and comment segments (including EXIF, XMP, IPTC and embedded thumbnails).
export function stripPhotoMetadata(buffer, maxDimension) {
  const bytes = new Uint8Array(buffer);
  const invalid = () => { throw new Error('Unsupported photo encoding'); };
  if (bytes[0]!==255 || bytes[1]!==216) invalid();
  const out = new Uint8Array(bytes.length);
  out.set(bytes.subarray(0,2));
  let write=2, frame=false;
  for (let i=2;i<bytes.length;) {
    const type=bytes[i+1], size=bytes[i+2]*256+bytes[i+3], end=i+2+size;
    if (bytes[i]!==255 || !(size>=2 && end<=bytes.length)) invalid();
    if (type===218 && frame) {
      for (let j=end;j<bytes.length;j++) {
        if (bytes[j]!==255) continue;
        const next=bytes[++j];
        if (next===217) {
          out.set(bytes.subarray(i,j+1),write);
          return out.buffer.slice(0,write+j+1-i);
        }
        if (next!==0 && !(next>=208 && next<=215)) invalid();
      }
      invalid();
    }
    if (!(type>=224 && type<=239) && type!==254) {
      if (![192,196,219,221].includes(type)) invalid();
      if (type===192) {
        if (maxDimension) {
          const height=bytes[i+5]*256+bytes[i+6], width=bytes[i+7]*256+bytes[i+8];
          const components=bytes[i+9];
          if (frame || bytes[i+4]!==8 || ![1,3].includes(components) || size!==8+3*components
              || !(height>0 && width>0 && height<=maxDimension && width<=maxDimension)) invalid();
        }
        frame=true;
      }
      out.set(bytes.subarray(i,end),write);
      write+=end-i;
    }
    i=end;
  }
  invalid();
}
