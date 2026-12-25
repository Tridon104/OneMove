import { RELEASE } from "@/lib/release";
export async function GET() {
  return Response.json({application:"ChessFive",release:RELEASE},{headers:{"Cache-Control":"no-store"}});
}
