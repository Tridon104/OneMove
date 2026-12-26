import type {Client} from "@libsql/client";

// Hostinger Starter trial allows 100 outbound recipients in a rolling day.
// Keep headroom for service tests and stop reminders before sign-ins.
// Only timestamps are stored. A failed delivery may still count at the provider.
export async function reserveMail(db:Client,kind:"login"|"reminder",now=Date.now()){
  const ceiling=kind==="login"?95:40;
  const [,insert]=await db.batch([
    {sql:"DELETE FROM mail_delivery WHERE at<=?",args:[now-86400000]},
    {sql:"INSERT INTO mail_delivery(at) SELECT ? WHERE (SELECT COUNT(*) FROM mail_delivery)<?",args:[now,ceiling]},
  ],"write");
  return insert.rowsAffected===1;
}
