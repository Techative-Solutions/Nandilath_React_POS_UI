
import { API_ROUTES } from "@/constants/api-routes";

export interface SOType {
  code: string;
  name: string;
}

export interface DocStatus {
  code: string;
  name: string;
}

export async function getSOTypes(userId: string | number,): Promise<SOType[]> {
  const url = `${API_ROUTES.apiBaseUrl}${API_ROUTES.getSOTypes}/${encodeURIComponent(String(userId))}`;

  const response = await fetch(url, {
    method: "GET",
    headers: { Accept: "application/json", },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Failed to load SO Types. Status: ${response.status}`,);
  }

  const data: SOType[] = await response.json();

  return data;
}


export async function getRepDocStatus(
  userId: string | number
): Promise<DocStatus[]> {
  const query = new URLSearchParams({
    userId: String(userId),
  });

  const url = `${API_ROUTES.apiBaseUrl}${API_ROUTES.getRepDocStatus}?${query.toString()}`;

  console.log("Calling Report API:", url);

  const response = await fetch(url, {
    method: "GET",
    headers: {
      Accept: "application/json",
      "ngrok-skip-browser-warning": "true",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `Failed to load document statuses: ${response.status} ${errorText}`
    );
  }

  const data: DocStatus[] = await response.json();

  console.log("Document status data:", data);

  return data;
}
