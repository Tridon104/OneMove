import { RELEASE } from "@/lib/release";
export async function GET() {
  return Response.json({application:"OneMove",release:RELEASE},{headers:{"Cache-Control":"no-store"}});
}
