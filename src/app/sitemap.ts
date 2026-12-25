export default function sitemap(){
  return ["/","/gioca","/play"].map(path=>({url:"https://chessfive.com"+path}));
}
