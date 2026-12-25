import {DatabaseSync} from "node:sqlite";
import {chmodSync,existsSync,mkdirSync,realpathSync,statSync} from "node:fs";
import {resolve,join} from "node:path";

// A consistent SQLite snapshot, including committed WAL changes.
// Run outside the web root with a destination on persistent storage.
process.umask(0o077);
const source=process.env.TURSO_DATABASE_URL;
const dest=process.env.CF_BACKUP_DIR;
if(!source?.startsWith("file:/")||!dest?.startsWith("/"))throw Error("Set an absolute file: database and CF_BACKUP_DIR");
const file=realpathSync(source.slice(5));
if(!statSync(file).isFile())throw Error("Database must be an existing file");
mkdirSync(dest,{recursive:true,mode:0o700});
const dir=realpathSync(dest);
if([resolve("public"),resolve(".next")].some(root=>dir===root||dir.startsWith(root+"/")))throw Error("Use a private backup directory");
const target=join(dir,"chessfive-"+new Date().toISOString().replaceAll(":","-")+".db");
if(existsSync(target))throw Error("Refusing to overwrite an existing backup");
const db=new DatabaseSync(file,{readOnly:true});
try{
  if(!db.prepare("SELECT name FROM sqlite_master WHERE name='cup_best'").get())throw Error("Unexpected database");
  db.prepare("VACUUM INTO ?").run(target);
}finally{db.close();}
chmodSync(target,0o600);
const snapshot=new DatabaseSync(target,{readOnly:true});
try{
  if(snapshot.prepare("PRAGMA integrity_check").get().integrity_check!=="ok")throw Error("Backup failed verification");
  console.log("Verified snapshot",target);
}finally{snapshot.close();}
