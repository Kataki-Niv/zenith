export async function POST(): Promise<Response> {
  return Response.json(
    {
      error: "Legacy optimization route disabled.",
      replacement: "/api/lumen",
    },
    { status: 410 }
  );
}
