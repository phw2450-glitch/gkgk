import { AwsClient } from "aws4fetch";

import { HttpError } from "./http";

const SUPPORTED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

function sanitizeFilename(filename: string): string {
  return filename.replace(/[^a-zA-Z0-9._-]/g, "-").replace(/-+/g, "-").slice(-80);
}

export async function createPresignedUpload(input: {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucketName: string;
  expiresSeconds: number;
  contentType: string;
  filename: string;
}): Promise<{ imageKey: string; uploadUrl: string; headers: Record<string, string> }> {
  if (!SUPPORTED_TYPES.has(input.contentType)) {
    throw new HttpError(400, "지원하는 이미지 형식은 JPG, PNG, WEBP 입니다.");
  }

  const imageKey = `uploads/${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}-${sanitizeFilename(input.filename)}`;
  const r2 = new AwsClient({
    accessKeyId: input.accessKeyId,
    secretAccessKey: input.secretAccessKey,
  });
  const url = new URL(`https://${input.accountId}.r2.cloudflarestorage.com/${input.bucketName}/${imageKey}`);
  url.searchParams.set("X-Amz-Expires", String(input.expiresSeconds));

  const signed = await r2.sign(
    new Request(url, {
      method: "PUT",
      headers: {
        "content-type": input.contentType,
      },
    }),
    {
      aws: { signQuery: true },
    },
  );

  return {
    imageKey,
    uploadUrl: signed.url,
    headers: {
      "Content-Type": input.contentType,
    },
  };
}
