export async function register(){
  if(process.env.NEXT_RUNTIME==="nodejs"){
    const {loadHostingSettings}=await import("./server/hostinger");
    loadHostingSettings();
  }
}
