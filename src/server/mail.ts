import nodemailer from "nodemailer";

export function mailReady(){
  const env=process.env;
  return !!(env.TURSO_DATABASE_URL&&env.SMTP_HOST&&env.SMTP_USER&&env.SMTP_PASS&&
    env.MAIL_FROM?.endsWith("@chessfive.com")&&["https://chessfive.com","https://staging.chessfive.com"].includes(env.APP_ORIGIN??""));
}

export async function send(to:string,subject:string,text:string){
  if(!mailReady())throw Error("mail disabled");
  const port=Number(process.env.SMTP_PORT||465);
  const transport=nodemailer.createTransport({
    host:process.env.SMTP_HOST,port,secure:port===465,requireTLS:true,
    auth:{user:process.env.SMTP_USER,pass:process.env.SMTP_PASS},
    connectionTimeout:7000,socketTimeout:12000,greetingTimeout:6000,
    disableFileAccess:true,disableUrlAccess:true,
  });
  await transport.sendMail({from:process.env.MAIL_FROM,to,subject,text});
}
