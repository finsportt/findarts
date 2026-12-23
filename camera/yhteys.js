// Puhelimen ja pelin yhteys suoraan laitteesta laitteeseen (WebRTC, PeerJS).
// PeerJS:n julkinen palvelin vain esittelee laitteet toisilleen koodin avulla.
window.Yhteys={
  async join(name,role){
    if(!window.Peer)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='camera/peerjs.min.js';s.onload=ok;s.onerror=()=>{s.remove();no(new Error('peerjs'))};document.head.append(s)});
    const id='darts501-peli-'+name,opt={debug:0,...(window.YHTEYS_ASETUKSET||{})},host=role==='game';
    const peer=host?new Peer(id,opt):new Peer(opt),conns=new Map(),subs=[];let me={},dead=false,dial=0,beat=0;
    const fire=()=>{if(!dead)subs.forEach(s=>s.f({peers:[...conns.values()].filter(c=>c.presence).map(c=>({peer:c.id,sameTab:false,kind:'viewer',guest:false,presence:c.presence,updatedAt:c.since}))}))};
    const send=(c,m)=>{try{if(c.conn.open)c.conn.send(m)}catch{}};
    const drop=c=>{if(!conns.delete(c.id))return;try{c.conn.close()}catch{}fire();if(!host)call(1500)};
    const add=conn=>{
      const c={id:conn.connectionId,conn,presence:null,since:Date.now(),seen:Date.now()};conns.set(c.id,c);
      conn.on('open',()=>send(c,{p:me}));
      conn.on('data',m=>{c.seen=Date.now();if(m&&m.bye)return drop(c);if(m&&m.p&&typeof m.p==='object'){c.presence=m.p;fire()}});
      conn.on('close',()=>drop(c));conn.on('error',()=>drop(c));
    };
    const call=ms=>{clearTimeout(dial);if(!dead&&!host)dial=setTimeout(()=>{if(dead||conns.size)return;if(peer.disconnected||!peer.open)return call(1500);add(peer.connect(id,{reliable:true,serialization:'json'}))},ms)};
    const close=()=>{if(dead)return;for(const c of conns.values())send(c,{bye:1});dead=true;clearTimeout(dial);clearInterval(beat);removeEventListener('pagehide',close);peer.destroy()};
    await new Promise((ok,no)=>{const t=setTimeout(()=>{close();no(new Error('aika'))},12000);
      peer.on('open',()=>{clearTimeout(t);ok()});
      peer.on('error',e=>{
        if(e.type==='peer-unavailable'){for(const c of[...conns.values()])if(!c.conn.open)conns.delete(c.id);return call(2500)}
        if(peer.open||conns.size&&!peer.destroyed)return;
        clearTimeout(t);const was=dead;close();no(e);if(!was)subs.forEach(s=>s.err&&s.err(e))})});
    if(host)peer.on('connection',add);else call(0);
    // Yhteys esittelypalvelimeen saa katketa: laitteiden välinen yhteys jatkuu
    peer.on('disconnected',()=>setTimeout(()=>{if(!dead&&!peer.destroyed&&peer.disconnected)try{peer.reconnect()}catch{}},1500));
    beat=setInterval(()=>{const n=Date.now();if(peer.disconnected&&!peer.destroyed)try{peer.reconnect()}catch{}for(const c of[...conns.values()]){if(n-c.seen>(c.conn.open?15000:6000))drop(c);else send(c,{b:1})}},3000);
    addEventListener('pagehide',close);
    return{
      presence:async x=>{me={...me,...x};for(const c of conns.values())send(c,{p:me})},
      onPeers:(f,err)=>{subs.push({f,err});setTimeout(fire)},
      leave:async()=>close()
    };
  }
};
addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
