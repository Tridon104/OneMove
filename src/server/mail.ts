import {privateKey} from "./private-key";
import nodemailer from "nodemailer";

export function mailReady(){
  const env=process.env;
  const configured=env.MAILBOX_ID!==undefined
    ? /^[a-zA-Z0-9_-]+$/.test(env.MAILBOX_ID)&&privateKey("MAIL_API_TOKEN")
    : env.SMTP_HOST&&env.SMTP_USER&&env.SMTP_PASS;
  return !!(env.TURSO_DATABASE_URL&&configured&&
    env.MAIL_FROM?.endsWith("@chessfive.com")&&["https://chessfive.com","https://staging.chessfive.com"].includes(env.APP_ORIGIN??""));
}

export async function send(to:string,subject:string,text:string){
  if(!mailReady())throw Error("mail disabled");
  const mailbox=process.env.MAILBOX_ID;
  if(mailbox){
    const token=privateKey("MAIL_API_TOKEN");
    if(!token)throw Error("mail disabled");
    const result=await fetch("https://api.mail.hostinger.com/api/v1/mailboxes/"+encodeURIComponent(mailbox)+"/send",{
      method:"POST",redirect:"error",cache:"no-store",signal:AbortSignal.timeout(10000),
      headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
      body:JSON.stringify({displayName:"ChessFive",to:[to],subject,text}),
    });
    if(result.status!==204)throw Error("Mail provider HTTP "+result.status);
    return;
  }
  const port=Number(process.env.SMTP_PORT||465);
  const transport=nodemailer.createTransport({
    host:process.env.SMTP_HOST,port,secure:port===465,requireTLS:true,
    auth:{user:process.env.SMTP_USER,pass:process.env.SMTP_PASS},
    connectionTimeout:7000,socketTimeout:12000,greetingTimeout:6000,
    disableFileAccess:true,disableUrlAccess:true,
  });
  await transport.sendMail({from:process.env.MAIL_FROM,to,subject,text});
}
