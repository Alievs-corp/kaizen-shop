export type AdminApiError = {
  status: number;
  message: string;
  fields: Record<string, string>;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readFields(value: unknown): Record<string, string> {
  if (!isRecord(value)) return {};
  return Object.fromEntries(
    Object.entries(value).filter((entry): entry is [string, string] => typeof entry[1] === "string"),
  );
}

export function readEnvelope(
  status: number,
  body: unknown,
): { data: unknown } | { error: AdminApiError } {
  const successful = status >= 200 && status < 300;
  if (successful && body === null) return { data: null };
  if (successful && isRecord(body) && body.success === true) return { data: body.data ?? null };
  const envelope = isRecord(body) ? body : {};
  return {
    error: {
      status,
      message: typeof envelope.message === "string" ? envelope.message : "",
      fields: readFields(envelope.data),
    },
  };
}

export function isAdminApiError(value: unknown): value is AdminApiError {
  return isRecord(value) && typeof value.status === "number" && isRecord(value.fields);
}

export function describeError(error: unknown): string {
  if (!isAdminApiError(error)) return "Gözlənilməz xəta baş verdi. Yenidən cəhd edin.";
  const { status, message } = error;
  if (status === 0) return "Serverlə əlaqə yoxdur. İnternet bağlantısını yoxlayıb yenidən cəhd edin.";
  if (status === 401) return "Sessiya bitib. Yenidən daxil olun.";
  if (status === 403) return "Bu əməliyyat üçün icazəniz yoxdur.";
  if (status === 404) return "Məlumat tapılmadı. Ola bilsin, artıq silinib.";
  if (status === 429) return "Çox sayda sorğu göndərildi. Bir az gözləyin.";
  if (status >= 500) return "Server hazırda cavab vermir. Bir az sonra yenidən cəhd edin.";
  const summary = "Server sorğunu qəbul etmədi.";
  return message ? `${summary} Cavab: ${message}` : summary;
}
