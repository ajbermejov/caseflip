'use strict';
// ZIP "store" method. The paths are supplied by the build, never by form data.
function caseArchive(files) {
  const te = new TextEncoder(), chunks = [], directory = [];
  function record(length, signature) {
    const v = new DataView(new ArrayBuffer(length));
    v.setUint32(0, signature, true);
    return v;
  }
  function crc(bytes) {
    let c = -1;
    for (const byte of bytes) {
      c ^= byte;
      for (let bit = 0; bit < 8; bit++) c = (c >>> 1) ^ ((c & 1) ? 0xedb88320 : 0);
    }
    return (c ^ -1) >>> 0;
  }
  let offset = 0, size = 0;
  const entries = Object.entries(files);
  for (const [name,text] of entries) {
    if (!/^[a-zA-Z0-9._/-]+$/.test(name) || name.includes('..') || name.startsWith('/')) throw Error('Path');
    const path = te.encode('caseflip-check/' + name), bytes = te.encode(text);
    const local = record(30,0x04034b50), central = record(46,0x02014b50);
    local.setUint16(4,20,true);
    local.setUint16(6,0x0800,true);
    local.setUint16(12,33,true); // 1980-01-01, stable archives across runs
    local.setUint32(14,crc(bytes),true);
    local.setUint32(18,bytes.length,true);
    local.setUint32(22,bytes.length,true);
    local.setUint16(26,path.length,true);
    central.setUint16(4,20,true);
    new Uint8Array(central.buffer,6,26).set(new Uint8Array(local.buffer,4,26));
    central.setUint32(42,offset,true);
    chunks.push(local,path,bytes);
    directory.push(central,path);
    offset += 30+path.length+bytes.length;
    size += 46+path.length;
  }
  const end = record(22,0x06054b50);
  end.setUint16(8,entries.length,true);
  end.setUint16(10,entries.length,true);
  end.setUint32(12,size,true);
  end.setUint32(16,offset,true);
  return new Blob([...chunks,...directory,end], {type:'application/zip'});
}
