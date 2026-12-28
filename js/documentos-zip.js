// ZIP sin compresión, UTF-8. Solo se usa para una exportación solicitada.
const table=Uint32Array.from({length:256},(_,i)=>{
 for(let n=0;n<8;n++)i=(i>>>1)^((i&1)?0xedb88320:0);return i;
});
function crc(bytes){
 let n=0xffffffff;
 for(const v of bytes)n=table[(n^v)&255]^(n>>>8);
 return (n^0xffffffff)>>>0;
}
export async function archive(entries){
 const header=[],central=[],encoder=new TextEncoder(),names=new Set();
 let offset=0,dirSize=0;
 if(!entries.length||entries.length>65534)throw Error('Selecciona menos expedientes para exportar.');
 for(const {path,file} of entries){
  if(/^[/\\]|\\|(^|\/)\.\.?(\/|$)|[:\x00-\x1f]/.test(path)||names.has(path.toUpperCase()))throw Error('Nombre inválido o duplicado en el ZIP.');
  names.add(path.toUpperCase());
  const name=encoder.encode(path),data=file?new Uint8Array(await file.arrayBuffer()):new Uint8Array();
  if(data.length+offset>0xf0000000||name.length>65535)throw Error('El tamaño supera la capacidad del ZIP.');
  const local=new Uint8Array(30+name.length),v=new DataView(local.buffer);
  v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,2048,true);v.setUint16(12,33,true);
  v.setUint32(14,crc(data),true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,name.length,true);local.set(name,30);
  const desc=new Uint8Array(46+name.length),d=new DataView(desc.buffer);
  d.setUint32(0,0x02014b50,true);d.setUint16(4,20,true);desc.set(local.subarray(4,30),6);
  d.setUint32(38,file?0:16,true);d.setUint32(42,offset,true);desc.set(name,46);
  header.push(local,data);central.push(desc);offset+=local.length+data.length;dirSize+=desc.length;
 }
 const tail=new DataView(new ArrayBuffer(22));
 tail.setUint32(0,0x06054b50,true);tail.setUint16(8,entries.length,true);tail.setUint16(10,entries.length,true);
 tail.setUint32(12,dirSize,true);tail.setUint32(16,offset,true);
 return new Blob([...header,...central,tail.buffer],{type:'application/zip'});
}
