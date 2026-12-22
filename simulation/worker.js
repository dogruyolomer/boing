let engine;
self.onmessage=async ({data:{params,sweep,live}})=>{
 try{ const {run,xml,pilot}=await import('./physics.js')
 if(live){
 if(!engine)engine=pilot(live.startPitch||0)
 for(let p of live.cmd)engine.input(p)
 postMessage(engine.advance(live.seconds));return
 }
 if(!sweep)postMessage({result:run(params),model:xml(params)})
 else for(let angle=-30;angle<=30;angle++){
 const {frames,...stats}=run({...params,angle});postMessage({angle,stats})
 }
 }catch(e){postMessage({error:String(e)})}
}
