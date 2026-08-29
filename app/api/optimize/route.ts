export async function GET(): Promise<Response> {
  return Response.json(
    {
      error: "Legacy optimization route disabled.",
      replacement: "/api/lumen",
    },
    { status: 410 }
  );
}
