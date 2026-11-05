
import { API_ROUTES } from "@/constants/api-routes";

export interface CustomerCode {
    custId: string;
}

export interface CustomerDetails {
    cardCode: string;
    cardName: string;
    county: string;
    street: string;
    block: string;
    zipCode: string;
    panNo: string;
    gsTinNo: string;
    gstType: string;
    placeSupply: string;
    city: string;
    state: string;
    country: string;
    balance: number;
}

interface CustomerDetailsResponse {
    success: boolean;
    message: string;
    data: CustomerDetails;
}

export async function searchCustomerCodes(
    customerCode: string,
    docMod: string,
    signal?: AbortSignal,
): Promise<CustomerCode[]> {
    const query = new URLSearchParams({
        customerCode: customerCode.trim(),
        docMod,
        userDefaults: API_ROUTES.userDefaults,
    });
    const response = await fetch(
        `${API_ROUTES.apiBaseUrl}${API_ROUTES.customers}?${query.toString()}`,
        {
            method: "GET",
            headers: {
                Accept: "application/json",
                "ngrok-skip-browser-warning": "true",
            },
            signal,
        },
    );

    if (!response.ok) {
        throw new Error(
            `Customer search failed. HTTP status: ${response.status}`,
        );
    }

    return (await response.json()) as CustomerCode[];
}

export async function getCustomerDetails(custCode: string, signal?: AbortSignal,
): Promise<CustomerDetails> {
    const query = new URLSearchParams({ custCode: custCode.trim(), });

    const response = await fetch(
        `${API_ROUTES.apiBaseUrl}${API_ROUTES.customerDetails}?${query.toString()}`,
        {
            method: "GET",
            headers: {
                Accept: "application/json",
                "ngrok-skip-browser-warning": "true",
            },
            signal,
        },
    );

    if (!response.ok) {
        throw new Error(
            `Customer details fetch failed. HTTP status: ${response.status}`,
        );
    }

    const result =
        (await response.json()) as CustomerDetailsResponse;

    if (!result.success || !result.data) {
        throw new Error(result.message || "Customer not found.");
    }

    return result.data;
}

