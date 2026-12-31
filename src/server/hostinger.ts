import {readFileSync,statSync,lstatSync} from "node:fs";
import {join} from "node:path";
import {parseEnv} from "node:util";

const deployment=/^(.*\/domains\/chessfive\.com\/hbuilds)\/(?:current|versions\/[\w-]+)\/nodejs$/;
const keys=[
  "ADMOB_CLIENT_FILE","PLAY_TEST_KEY_FILE","PLAY_BILLING_ENABLED","PLAY_BILLING_LICENSE_TESTER","PLAY_SERVICE_ACCOUNT_FILE","PLAY_TOKEN_KEY_FILE",
  "STRIPE_SECRET_KEY_FILE","STRIPE_SECRET_KEY","STRIPE_PRICE_ID","STRIPE_PAYMENT_LINK","TURSO_DATABASE_URL","CF_BACKUP_DIR","APP_ORIGIN","ADMIN_SECRET_FILE","CRON_SECRET_FILE",
  "MAIL_API_TOKEN_FILE","MAILBOX_ID","MAIL_FROM","SUPPORT_EMAIL","PRIVACY_EMAIL",
  "OPERATOR_PUBLIC_NAME","ACCOUNTS_ENABLED","MINIMUM_AGE","TERMS_LAW","SUPPORT_HOURS","SERVICE_NOTICE",
];

// Hostinger's Passenger cold starts can omit variables provided on a manual restart.
// Load only app settings, only inside this site's deployment, never from a web request.
export function loadHostingSettings(cwd=process.cwd(),env=process.env) {
  const root=deployment.exec(cwd)?.[1];
  if(!root)return;
  try {
    const file=join(root,"config",".env");
    const stat=statSync(file);
    if(!stat.isFile() || (stat.mode&0o077))return;
    const values=parseEnv(readFileSync(file,"utf8"));
    for(const key of keys){
      const value=values[key];
      if(value && env[key]===undefined)env[key]=value;
    }
    // Provision separately from the live .env. An absent or readable-by-others
    // file never enables access. Explicit configuration takes precedence.
    if(env.ADMOB_CLIENT_FILE===undefined)env.ADMOB_CLIENT_FILE=join(root,"config","chessfive-admob.json");
    if(env.PLAY_TEST_KEY===undefined && env.PLAY_TEST_KEY_FILE===undefined)
      env.PLAY_TEST_KEY_FILE=join(root,"config","chessfive-play.key");
    // Passenger can start from an older .env after the hPanel UI has been updated.
    // Only the test allowlist can be supplied out of band. Live billing always requires an explicit flag.
    if(env.PLAY_BILLING_ENABLED===undefined && env.PLAY_BILLING_LICENSE_TESTER===undefined){
      const path=join(root,"config","chessfive-license.key");
      try{
        const file=lstatSync(path);
        if(file.isFile() && file.size===64 && !(file.mode&0o077)){
          const id=readFileSync(path,"utf8");
          if(/^[a-f0-9]{64}$/.test(id))env.PLAY_BILLING_LICENSE_TESTER=id;
        }
      }catch{ /* no license test */ }
    }
    if(env.PLAY_BILLING_ENABLED==="true" || env.PLAY_BILLING_LICENSE_TESTER){
      if(env.PLAY_SERVICE_ACCOUNT===undefined && env.PLAY_SERVICE_ACCOUNT_FILE===undefined)
        env.PLAY_SERVICE_ACCOUNT_FILE=join(root,"config","chessfive-service.json");
      if(env.PLAY_TOKEN_KEY===undefined && env.PLAY_TOKEN_KEY_FILE===undefined)
        env.PLAY_TOKEN_KEY_FILE=join(root,"config","chessfive-receipts.key");
    }
  } catch {
    // Guest play is independent of the database. Protected services fail closed.
  }
}

export function databaseUrl(cwd=process.cwd(),env=process.env){
  const url=env.TURSO_DATABASE_URL;
  if(deployment.test(cwd)){
    if(!url?.startsWith("file:/") || !statSync(url.slice(5)).isFile())
      throw Error("Persistent storage unavailable");
  }
  if(!url&&(env.VERCEL||env.AWS_LAMBDA_FUNCTION_NAME||env.NETLIFY))
    throw Error("Shared cup storage is not configured");
  return url;
}
