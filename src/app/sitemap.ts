export default function sitemap(){
  return ["/","/gioca","/play","/tattiche","/tactics"].map(path=>({url:"https://chessfive.com"+path}));
}
