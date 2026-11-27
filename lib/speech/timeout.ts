export async function withTimeout<T>(work:Promise<T>, ms:number, onTimeout:()=>void = () => {}):Promise<T> {
  let timer:ReturnType<typeof setTimeout> | undefined;
  try { return await Promise.race([work,new Promise<T>((_,reject)=>{timer=setTimeout(()=>{ onTimeout(); reject(new Error("Timed out")); },ms);})]); }
  finally { if (timer) clearTimeout(timer); }
}
export const isOffline = () => typeof navigator !== "undefined" && navigator.onLine === false;
