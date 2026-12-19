// Only read the central directory and the current font. Never extract paths to disk.
export const maxFontBytes = 64 * 1024 * 1024;
const table = Uint32Array.from({length:256}, (_,i)=>{
  for(let j=0;j<8;j++) i = (i>>>1) ^ (i&1 ? 0xedb88320 : 0);
  return i>>>0;
});
export function checksum(buffer){
  let crc=-1;
  const bytes=new Uint8Array(buffer);
  for(let i=0;i<bytes.length;i++) crc=table[(crc^bytes[i])&255]^(crc>>>8);
  return (~crc)>>>0;
}

function decodeName(bytes,utf8){
  try { return new TextDecoder('utf-8',{fatal:true}).decode(bytes); }
  catch {
    return new TextDecoder(utf8?'utf-8':'gbk').decode(bytes);
  }
}

async function unpack(file,entry,end,signal){
  const {flags,method,offset,packed,size,crc}=entry;
  if(flags&1) throw Error('加密文件，请先解压');
  if(method!==0 && method!==8) throw Error('不支持这种压缩方式');
  if(!size || size>maxFontBytes || packed>maxFontBytes+1048576) throw Error('字体为空或超过 64 MB');
  const header=new DataView(await file.slice(offset,offset+30).arrayBuffer());
  if(header.byteLength!==30 || header.getUint32(0,true)!==0x04034b50 ||
    header.getUint16(8,true)!==method || header.getUint16(6,true)&1) throw Error('ZIP 文件头异常');
  const start=offset+30+header.getUint16(26,true)+header.getUint16(28,true);
  if(start+packed>end || (method===0 && packed!==size)) throw Error('ZIP 文件长度异常');
  const data=file.slice(start,start+packed);
  let result;
  if(method===0) result=await data.arrayBuffer();
  else {
    let inflater;
    try { inflater=new DecompressionStream('deflate-raw'); }
    catch { throw Error('此浏览器不支持解压，请先手动解压'); }
    const reader=data.stream().pipeThrough(inflater,{signal}).getReader();
    const output=new Uint8Array(size);
    let pos=0;
    try {
      for(;;){
        const {value,done}=await reader.read();
        if(done)break;
        if(pos+value.length>size)throw Error('解压长度异常');
        output.set(value,pos);
        pos+=value.length;
      }
    } catch {
      await reader.cancel().catch(()=>{});
      throw Error('解压失败，文件可能已损坏');
    } finally { reader.releaseLock(); }
    if(pos!==size)throw Error('ZIP 数据不完整');
    result=output.buffer;
  }
  if(checksum(result)!==crc)throw Error('ZIP 校验失败');
  return result;
}

export async function readZip(file,backup=false){
  const invalid=()=>Error('ZIP 目录损坏或格式不支持');
  const tail=new DataView(await file.slice(Math.max(0,file.size-65557)).arrayBuffer());
  let i=tail.byteLength-22;
  for(;i>=0;i--){
    if(tail.getUint32(i,true)===0x06054b50 && i+22+tail.getUint16(i+20,true)===tail.byteLength)break;
  }
  if(i<0)throw invalid();
  const count=tail.getUint16(i+10,true),length=tail.getUint32(i+12,true),start=tail.getUint32(i+16,true);
  if(tail.getUint32(i+4,true)!==0 || tail.getUint16(i+8,true)!==count ||
      count===65535 || start===0xffffffff || length===0xffffffff)throw Error('请先解压分卷或 ZIP64 压缩包');
  if(count>10000 || length>8*1024*1024)throw Error('ZIP 目录过大，请分包导入');
  if(start+length>file.size-tail.byteLength+i)throw invalid();
  const view=new DataView(await file.slice(start,start+length).arrayBuffer());
  const u16=p=>view.getUint16(p,true),u32=p=>view.getUint32(p,true);
  const fonts=[];
  let pos=0;
  for(let n=0;n<count;n++){
    if(pos+46>length || u32(pos)!==0x02014b50)throw invalid();
    const len=u16(pos+28),next=pos+46+len+u16(pos+30)+u16(pos+32);
    if(next>length)throw invalid();
    const entry={flags:u16(pos+8),method:u16(pos+10),crc:u32(pos+16),packed:u32(pos+20),
      size:u32(pos+24),offset:u32(pos+42)};
    const path=decodeName(new Uint8Array(view.buffer,pos+46,len),entry.flags&2048).replaceAll('\\','/');
    pos=next;
    const name=path.split('/').pop();
    if(backup ? !/^(?:puppytype\.json|fonts\/\d+\.bin)$/.test(path) :
       !/\.(woff2?|ttf|otf)$/i.test(name) || name.startsWith('._') || path.split('/').includes('__MACOSX'))continue;
    fonts.push({name,size:entry.size,crc:entry.crc,read:signal=>unpack(file,entry,start,signal)});
  }
  if(!fonts.length)throw Error(backup?'不是 PuppyType 完整备份':'ZIP 中没有支持的字体');
  return fonts;
}
