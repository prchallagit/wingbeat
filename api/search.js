// Search returns titles and artists only. Audio stays out of this endpoint.
const pending = new Map();
let calls = [];
module.exports = async function(req,res){
  const q=(new URL(req.url,'https://wingbeat-reminisce.vercel.app')).searchParams.get('q')?.trim().replace(/\s+/g,' ');
  if(req.method!=='GET'||!q||q.length>100)return res.status(400).json({error:'Enter a song or artist.'});
  const key=q.toLowerCase();
  const now=Date.now();
  calls=calls.filter(t=>now-t<60000);
  if(!pending.has(key)){
    if(calls.length>=18)return res.status(429).json({error:'Search is busy. Try again in a minute.'});
    calls.push(now);
    pending.set(key,(async()=>{
      const url=new URL('https://itunes.apple.com/search');
      url.search=new URLSearchParams({term:q,country:'US',media:'music',entity:'song',limit:'35',explicit:'No'});
      const reply=await fetch(url,{signal:AbortSignal.timeout(7000),headers:{Accept:'application/json'}});
      if(!reply.ok)throw Error('Store unavailable');
      const data=await reply.json();
      const seen=new Set(),songs=[];
      for(const item of data.results){
        if(!item.artistName||!item.trackName||!Number.isSafeInteger(item.trackId))continue;
        const name=(item.trackName+' '+item.artistName).toLowerCase();
        if(seen.has(name))continue;
        seen.add(name);
        songs.push({id:'store-'+item.trackId,name:item.trackName,artist:item.artistName});
      }
      return {songs};
    })());
  }
  try{
    const result=await pending.get(key);
    res.setHeader('Cache-Control','public, max-age=900, s-maxage=21600, stale-while-revalidate=86400');
    res.status(200).json(result);
  }catch{
    res.status(503).json({error:'Search unavailable. Try again.'});
  }finally{pending.delete(key)}
}
