import { API_ROUTES } from "@/constants/api-routes";

export interface SalesEmployee {
    SlpName: string;
}

interface SalesEmployeeResponse {
    success: boolean;
    message: string;
    data: SalesEmployee[];
}

export async function getSalesEmployees(
    userId: string,
    regMode: string,
    soAdd: string,
    copyFlag: string,
    signal?: AbortSignal,
): Promise<SalesEmployee[]> {
    const query = new URLSearchParams({
        userId,
        regMode,
        soAdd,
        copyFlag,
    });
    debugger;
    const response = await fetch(
        `${API_ROUTES.apiBaseUrl}${API_ROUTES.getSalesEmployee}`,
        {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                "ngrok-skip-browser-warning": "true",
            },
            body: JSON.stringify({
                userId: "1",
                regMode: "Retail",
                soAdd: "ADD",
                copyFlag: "",
            }),
            signal,
        },
    );

    if (!response.ok) {
        throw new Error(
            `Sales employee fetch failed. HTTP status: ${response.status}`,
        );
    }

    const result = (await response.json()) as SalesEmployeeResponse;

    if (!result.success || !Array.isArray(result.data)) {
        throw new Error(result.message || "Unable to load sales employees.");
    }

    return result.data;
}