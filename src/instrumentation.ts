export async function register(){
  if(process.env.NEXT_RUNTIME==="nodejs"){
    const {loadHostingSettings}=await import("./server/hostinger");
    loadHostingSettings();
    // Refresh without a dashboard session. Status and maintenance requests also
    // catch up a worker that was sleeping. SQLite arbitrates between workers.
    if(process.env.NODE_ENV==="production"&&process.env.NEXT_PHASE!=="phase-production-build"
        &&process.env.TURSO_DATABASE_URL?.startsWith("file:/")&&process.env.ADMIN_SECRET_FILE){
      const tick=async()=>{
        try{
          const {cupStore}=await import("./server/cup-store");
          const {syncGoogle}=await import("./server/economy-sync");
          await syncGoogle((await cupStore()).db);
        }catch{console.warn("Google reports postponed")}
      };
      setTimeout(tick,15000).unref();
      setInterval(tick,300000).unref();
    }
  }
}
