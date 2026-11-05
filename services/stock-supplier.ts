import { API_ROUTES } from "@/constants/api-routes";
export type StockSupplier = {
    supplierCode: string;
    supplierName: string;
};

export async function searchStockSupplierByName(
    cardCode: string,
    cardName: string
): Promise<StockSupplier[]> {
    const params = new URLSearchParams({
        cardCode,
        cardName,
    });

    const response = await fetch(
        `${API_ROUTES.apiBaseUrl}/api/StockTransfer/SearchStockSupplierByName?${params}`,
        {
            method: "GET",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                "ngrok-skip-browser-warning": "true",
            },
        }
    );

    if (!response.ok) {
        throw new Error("Failed to search suppliers by name.");
    }

    return response.json();
}


export type StockItem = {
  code: string;
  desc: string;
};

export async function searchItem(
  searchText: string,
  searchType: string,
  fromWhs: string
): Promise<StockItem[]> {
  const requestBody = {
    searchText: searchText,
    searchType: searchType,
    fromWhs: fromWhs,
  };

  const url =
    `${API_ROUTES.apiBaseUrl}/api/StockTransfer/SearchStockItems`;

  console.log("Item Search API URL:", url);
  console.log("Item Search Request:", requestBody);

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "ngrok-skip-browser-warning": "true",
    },
    body: JSON.stringify(requestBody),
  });

  console.log("Item Search Status:", response.status);

  if (!response.ok) {
    const errorText = await response.text();
    console.error("Item Search API Error:", errorText);

    throw new Error(
      `Failed to search items. Status: ${response.status}`
    );
  }

  const result: StockItem[] = await response.json();

  console.log("Item Search Response:", result);

  return result;
}

export type ItemDetails = {
  Product: string;
  Description: string;
  InStock: number;
  Quantity: number;
  BaseKey: string;
  BaseLine: string;
};

export async function fillItemDetails(
  searchText: string,
  searchType: string,
  fromWhs: string,
  toWhs: string,
  userId: string
): Promise<ItemDetails[]> {
  const url =
    `${API_ROUTES.apiBaseUrl}/api/StockTransfer/GetStockItemDetails`;

  const requestBody = {
    searchText,
    searchType,
    fromWhs,
    toWhs,
    userId,
  };

  console.log("Item Details API URL:", url);
  console.log("Item Details Request:", requestBody);

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "ngrok-skip-browser-warning": "true",
    },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error("Item Details API Error:", errorText);

    throw new Error("Failed to load item details.");
  }

  const result = await response.json();

  console.log("Item Details Response:", result);

  if (!result.status) {
    throw new Error(result.message || "Failed to load item details.");
  }

  return result.data ?? [];
}
export type ModeOfTransport = {
    mode: string;
};
export type StockWarehouse = {
    whsCode: string;
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "";

export async function fillStockWarehouse(
    userId: string
): Promise<StockWarehouse[]> {
    const params = new URLSearchParams({
        userId,
    });
debugger;
    const response = await fetch(
        `${API_ROUTES.apiBaseUrl}/api/StockTransfer/FillStockWarehouse?${params}`,
        {
            method: "GET",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                "ngrok-skip-browser-warning": "true",
            },
        }
    );

    if (!response.ok) {
        throw new Error("Failed to load warehouses.");
    }

    return response.json();
}

export async function fillModeOfTransport(
): Promise<ModeOfTransport[]> {
    
debugger;
    const response = await fetch(
        `${API_ROUTES.apiBaseUrl}/api/StockTransfer/FillModeOfTransp`,
        {
            method: "GET",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                "ngrok-skip-browser-warning": "true",
            },
        }
    );

    if (!response.ok) {
        throw new Error("Failed to load warehouses.");
    }

    return response.json();
}
export async function searchStockSupplierByCode(
    cardCode: string,
    cardName: string
): Promise<StockSupplier[]> {
    const params = new URLSearchParams({
        cardCode,
        cardName,
    });

    const response = await fetch(
        `${API_ROUTES.apiBaseUrl}/api/StockTransfer/SearchStockSupplierByCode?${params}`,
        {
            method: "GET",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                "ngrok-skip-browser-warning": "true",
            },
        }
    );

    if (!response.ok) {
        throw new Error("Failed to search suppliers by code.");
    }

    return response.json();
}
