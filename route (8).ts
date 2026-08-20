import { getAllConfig, saveConfig, type SettingKey } from "../../../lib/settings";

export async function GET() {
  return Response.json(getAllConfig());
}

export async function POST(request: Request) {
  const body = (await request.json()) as Partial<Record<SettingKey, string>>;
  saveConfig(body);
  return Response.json(getAllConfig());
}
