import { mkdir, writeFile, readFile } from "fs/promises";
import path from "path";

const STORAGE_ROOT = process.env.STORAGE_ROOT || path.join(process.cwd(), "storage");

export async function putObject(key: string, body: Buffer | Uint8Array): Promise<string> {
  const fullPath = path.join(STORAGE_ROOT, key);
  const dir = path.dirname(fullPath);
  await mkdir(dir, { recursive: true });
  await writeFile(fullPath, body);
  return fullPath;
}

export async function getObject(key: string): Promise<Buffer> {
  const fullPath = path.join(STORAGE_ROOT, key);
  return readFile(fullPath);
}
