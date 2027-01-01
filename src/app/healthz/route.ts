// Says the app is running. It never uses the database.
export function GET() {
  return new Response("ok");
}
