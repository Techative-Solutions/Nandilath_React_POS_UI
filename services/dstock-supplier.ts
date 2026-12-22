import { API_ROUTES } from "@/constants/api-routes";
export type StockSupplier = {
    supplierCode: string;
    supplierName: string;
};
export type GetSeriesResponse = {
    baseEntry: string;
    branchCode: string;
    data: GetSeriestype[];
    message: string;
    mode: string;
    status: boolean;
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
        `${API_ROUTES.apiBaseUrl}/api/DamageStock/SearchDamageStockItems`;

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
    complaintDate: string;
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
        `${API_ROUTES.apiBaseUrl}/api/DamageStock/GetDamageStockItemDetails`;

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



export type StockTransferGridItem = {
    LineId: number;
    BaseEntry: number | null;
    ItemCode: string;
    Quantity: number;
    WhsCode: string;
    BaseLine: number | null;
};
export type GetSeriestype = {
    RowNo: number;
    LineNo: string;
    ItemCode: string;
    ItemName: string;
    WhsCode: string;
    Quantity: string;
    TotalQuantity: string;
    ManageMethod: number;
    BaseLineNo: string;
    DSDocEntry: string;
    BinEntry?: string;
};


export async function GetSeries(
    DocNum: string,
    SupplierCode: string,
    ToWhs: string,
    FromWhs: string,
    UserId: string,
    BaseEntry: string,
    Grid: StockTransferGridItem[],
    endpointUrl: string = `${API_ROUTES.apiBaseUrl}/api/DamageStock/GetStockTransferSerialDetails`
): Promise<GetSeriesResponse> {

    const requestData = {
        DocNum,
        SupplierCode,
        ToWhs,
        FromWhs,
        UserId,
        BaseEntry,
        Grid
    };



    debugger;
    console.log("GetSeries Request:", requestData);

    const response = await fetch(
        endpointUrl,
        {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                "ngrok-skip-browser-warning": "true",
            },
            body: JSON.stringify(requestData)
        }
    );

    if (!response.ok) {
        const errorText = await response.text();
        console.error("API Error:", errorText);
        throw new Error(errorText || "Failed to load serial details.");
    }

    return await response.json();
}
export type GetSeriestype1 = {
  Select: string;
  SysNumber: number | string;
  DistNumber: string;
  BinEntry: number | string;
  Quantity: number | string;
  ItemCode: string;
  WhsCode: string;
  LineNo: number;
  ManageBy: string;
  InDate: string;
};

export type GetSeriesResponse1 = {
    status: boolean;
    message: string;
    data: GetSeriestype1[];
};
export async function GetSeries1(
    itemCode: string,
    lineNo: string,
    whsCode: string,
    binEntry: string,
    baseLineNo: string,
    dsDocEntry: string,
    sDocType: string
): Promise<GetSeriesResponse1> {

    const url =
        `${API_ROUTES.apiBaseUrl}/api/DamageStock/GetStockTransferSerialDetails1`;

    const requestBody = {
        ItemCode: itemCode,
        LineNo: lineNo,
        WhsCode: whsCode,
        BinEntry: binEntry,
        BaseLineNo: baseLineNo,
        DSDocEntry: dsDocEntry,
        SDocType: sDocType
    };

    console.log("Serial Details URL:", url);
    console.log("Serial Details Request:", requestBody);

    const response = await fetch(url, {
        method: "POST",
        headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            "ngrok-skip-browser-warning": "true"
        },
        body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
        const errorText = await response.text();
        console.error("Serial Details Error:", errorText);
        throw new Error(errorText || "Failed to load serial details.");
    }

    const result: GetSeriesResponse1 = await response.json();

    console.log("Serial Details Response:", result);

    return result;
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

export type StockTransferBatchPayload = {
    BatchNumber: string;
    Quantity: number;
};

export type BatchDetailsRequest = {
    FromWhs: string;
    InTransNo: string;
    BaseEntry: string;
    BaseLineId: string;
    ItemCode: string;
    Quantity: number;
};

export type BatchDetailsResponse =
    | StockTransferBatchPayload[]
    | {
        status?: boolean;
        success?: boolean;
        message?: string;
        data?: Array<Record<string, unknown>>;
    };

export async function getStockTransferBatchDetails(
    request: BatchDetailsRequest
): Promise<StockTransferBatchPayload[]> {
    const url = API_ROUTES.StockTransfer.batchDetails;

    console.log("Batch Details URL:", url);
    console.log("Batch Details Request:", request);

    const response = await fetch(url, {
        method: "POST",
        headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            "ngrok-skip-browser-warning": "true",
        },
        body: JSON.stringify(request),
    });

    const responseText = await response.text();

    if (!response.ok) {
        console.error("Batch Details API Error:", responseText);
        throw new Error(
            responseText || `Failed to load batch details (HTTP ${response.status}).`
        );
    }

    if (!responseText.trim()) {
        return [];
    }

    const result = JSON.parse(responseText) as BatchDetailsResponse;

    console.log("Batch Details Response:", result);

    if (!Array.isArray(result) && (result?.status === false || result?.success === false)) {
        throw new Error(result.message || "Failed to load batch details.");
    }

    const rows = Array.isArray(result) ? result : (result?.data ?? []);

    return rows
        .map((row) => {
            const record = row as Record<string, unknown>;
            const batchNumber = String(
                record.BatchNumber ??
                record.batchNumber ??
                record.DistNumber ??
                record.distNumber ??
                ""
            ).trim();
            const quantity = Number(record.Quantity ?? record.quantity ?? 0);

            return {
                BatchNumber: batchNumber,
                Quantity: Number.isFinite(quantity) ? quantity : 0,
            };
        })
        .filter((batch) => batch.BatchNumber !== "" && batch.Quantity > 0);
}

export type DamageBatchDetailsRequest = {
    FromWhs: string;
    DocEntry: string | null;
    VisOrder: string;
    ToWhs: string;
    ItemCode: string;
    Mode: "ADD" | "Update";
    Quantity: number;
};

export async function getDamageStockBatchDetails(
    request: DamageBatchDetailsRequest
): Promise<StockTransferBatchPayload[]> {
    const url = API_ROUTES.DamageStockTransfer.batchNumbers;

    console.log("Damage Batch Details URL:", url);
    console.log("Damage Batch Details Request:", request);

    const response = await fetch(url, {
        method: "POST",
        headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            "ngrok-skip-browser-warning": "true",
        },
        body: JSON.stringify(request),
    });

    const responseText = await response.text();

    if (!response.ok) {
        console.error("Damage Batch Details API Error:", responseText);
        throw new Error(
            responseText ||
                `Failed to load damage batch details (HTTP ${response.status}).`
        );
    }

    if (!responseText.trim()) {
        return [];
    }

    const result = JSON.parse(responseText) as BatchDetailsResponse;

    console.log("Damage Batch Details Response:", result);

    if (
        !Array.isArray(result) &&
        (result?.status === false || result?.success === false)
    ) {
        throw new Error(result.message || "Failed to load damage batch details.");
    }

    const rows = Array.isArray(result) ? result : (result?.data ?? []);

    return rows
        .map((row) => {
            const record = row as Record<string, unknown>;
            const batchNumber = String(
                record.BatchNumber ??
                    record.batchNumber ??
                    record.DistNumber ??
                    record.distNumber ??
                    ""
            ).trim();
            const quantity = Number(record.Quantity ?? record.quantity ?? 0);

            return {
                BatchNumber: batchNumber,
                Quantity: Number.isFinite(quantity) ? quantity : 0,
            };
        })
        .filter((batch) => batch.BatchNumber !== "" && batch.Quantity > 0);
}

export type StockTransferSerialNumberPayload = {
    InternalSerialNumber: string;
    ManufacturerSerialNumber: string;
    Quantity: string;
};

export type StockTransferLinePayload = {
    ItemCode: string;
    Quantity: string;
    WarehouseCode: string;
    FromWarehouseCode: string;
    U_DRtnDate: string | null;
    U_DStkLine: string | null;
    U_SerialNo: string | null;
    BatchNumbers: StockTransferBatchPayload[];
    SerialNumbers: StockTransferSerialNumberPayload[];
};

export type StockTransferSavePayload = {
    CardCode: string | null;
    CardName: string | null;
    DocDate: string;
    FromWarehouse: string;
    ToWarehouse: string;
    Comments: string | null;
    U_IWizard: string;
    U_VehilceNo: string | null;
    U_DriverName: string | null;
    U_LRM: string | null;
    U_mobno: string | null;
    U_MOT: string | null;
    U_OWTRDE: string | null;
    U_InvDN: string | null;
    U_InvDE: string | null;
    TaxDate: string;
    userId: string;
    userName: string;
    password: string;
    Series: string;
    StockTransferLines: StockTransferLinePayload[];
};

export type DamageStockTransferLinePayload = {
    ItemCode: string;
    ItemName: string;
    Quantity: string;
    WarehouseCode: string;
    VisOrder: string | null;
    Status: string | null;
    ReturnDate: string | null;
    ComplaintDate: string | null;
    ComplaintNo: string | null;
    FromWarehouseCode: string;
    Reason: string | null;
    LineId: string | null;
    U_SerialNo: string | null;
    BatchNumbers: StockTransferBatchPayload[];
    SerialNumbers: StockTransferSerialNumberPayload[];
};

export type DamageStockTransferSavePayload = {
    CardCode: string | null;
    CardName: string | null;
    DocNum: string | null;
     DocEntry: string | null;
    DocDate: string;
    FromWarehouse: string;
    ToWarehouse: string;
    Brand: string | null;
    Reffered: string | null;
    Comments: string | null;
    U_InvDN: string | null;
    U_InvDE: string | null;
    TaxDate: string;
    userId: string | null;
    userName: string | null;
    password: string | null;
    StockTransferLines: DamageStockTransferLinePayload[];
};

export type StockTransferSaveResponse = {
    success: boolean;
    docEntry: string;
    docNum: string;
    message: string;
};

export async function saveStockTransfer(
    payload: StockTransferSavePayload | DamageStockTransferSavePayload,
    endpointUrl: string = API_ROUTES.StockTransfer.save
): Promise<StockTransferSaveResponse> {
    const url = endpointUrl;

    console.log("Stock Transfer Save URL:", url);
    console.log("Stock Transfer Save Payload:", payload);

    const response = await fetch(url, {
        method: "POST",
        headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            "ngrok-skip-browser-warning": "true",
        },
        body: JSON.stringify(payload),
    });

    const responseText = await response.text();
    let parsed: Record<string, unknown> = {};

    if (responseText.trim()) {
        try {
            const json = JSON.parse(responseText);
            if (json && typeof json === "object" && !Array.isArray(json)) {
                parsed = json as Record<string, unknown>;
            }
        } catch {
            if (!response.ok) {
                throw new Error(responseText.trim());
            }
            return {
                success: true,
                docEntry: "",
                docNum: "",
                message: responseText.trim(),
            };
        }
    }

    const rawSuccess =
        parsed.success ?? parsed.Success ?? parsed.status ?? parsed.Status;
    const docEntry = String(parsed.docEntry ?? parsed.DocEntry ?? "").trim();
    const docNum = String(parsed.docNum ?? parsed.DocNum ?? "").trim();
    const message = String(
        parsed.message ??
        parsed.Message ??
        parsed.error ??
        responseText ??
        ""
    ).trim();

    if (!response.ok || rawSuccess === false) {
        throw new Error(
            message || `Stock transfer posting failed (HTTP ${response.status}).`
        );
    }

    return {
        success: rawSuccess === undefined ? true : Boolean(rawSuccess),
        docEntry,
        docNum,
        message: message || "Stock Transfer Created Successfully in SAP",
    };
}

export type DamageStockTransferSaveResponse = StockTransferSaveResponse & {
    stockDocEntry: string;
    stockDocNum: string;
    stockMessage: string;
    damageStockDocEntry: string;
    damageStockDocNum: string;
    damageStockMessage: string;
};

export async function saveDamageStockTransfer(
    payload: DamageStockTransferSavePayload,
    endpointUrl: string = API_ROUTES.DamageStockTransfer.save
): Promise<DamageStockTransferSaveResponse> {
    const url = endpointUrl;

    console.log("Damage Stock Save URL:", url);
    console.log("Damage Stock Save Payload:", payload);

    const response = await fetch(url, {
        method: "POST",
        headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            "ngrok-skip-browser-warning": "true",
        },
        body: JSON.stringify(payload),
    });

    const responseText = await response.text();
    let parsed: Record<string, unknown> = {};

    if (responseText.trim()) {
        try {
            const json = JSON.parse(responseText);
            if (json && typeof json === "object" && !Array.isArray(json)) {
                parsed = json as Record<string, unknown>;
            }
        } catch {
            if (!response.ok) {
                throw new Error(responseText.trim());
            }
            return {
                success: true,
                docEntry: "",
                docNum: "",
                message: responseText.trim(),
                stockDocEntry: "",
                stockDocNum: "",
                stockMessage: "",
                damageStockDocEntry: "",
                damageStockDocNum: "",
                damageStockMessage: "",
            };
        }
    }

    const rawSuccess =
        parsed.success ?? parsed.Success ?? parsed.status ?? parsed.Status;
    const stockDocEntry = readField(parsed, "stockDocEntry", "StockDocEntry").trim();
    const stockDocNum = readField(parsed, "stockDocNum", "StockDocNum").trim();
    const stockMessage = readField(parsed, "stockMessage", "StockMessage").trim();
    const damageStockDocEntry = readField(
        parsed,
        "damageStockDocEntry",
        "DamageStockDocEntry"
    ).trim();
    const damageStockDocNum = readField(
        parsed,
        "damageStockDocNum",
        "DamageStockDocNum"
    ).trim();
    const damageStockMessage = readField(
        parsed,
        "damageStockMessage",
        "DamageStockMessage"
    ).trim();
    const fallbackMessage = String(
        parsed.message ??
            parsed.Message ??
            parsed.error ??
            parsed.title ??
            responseText ??
            ""
    ).trim();

    const messageParts: string[] = [];
    if (stockMessage || stockDocNum) {
        messageParts.push(
            `Stock Transfer${stockDocNum ? ` (${stockDocNum})` : ""}: ${stockMessage || "Processed"}`
        );
    }
    if (damageStockMessage || damageStockDocNum) {
        messageParts.push(
            `Damage Stock${damageStockDocNum ? ` (${damageStockDocNum})` : ""}: ${damageStockMessage || "Processed"}`
        );
    }

    const combinedMessage = messageParts.join("\n") || fallbackMessage;

    if (!response.ok || rawSuccess === false) {
        throw new Error(
            combinedMessage ||
                `Damage stock transfer posting failed (HTTP ${response.status}).`
        );
    }

    return {
        success: rawSuccess === undefined ? true : Boolean(rawSuccess),
        docEntry: damageStockDocEntry || stockDocEntry,
        docNum: damageStockDocNum || stockDocNum,
        message: combinedMessage || "Damage stock transfer saved successfully.",
        stockDocEntry,
        stockDocNum,
        stockMessage,
        damageStockDocEntry,
        damageStockDocNum,
        damageStockMessage,
    };
}

export type DSStockTransferHeader = {
    docEntry: string;
    docNum: string;
    docDate: string;
    cardCode: string;
    cardName: string;
    fromWarehouse: string;
    toWarehouse: string;
    dueDate: string;
    comments: string;
    seriesName: string;
    vehicleNo: string;
    driverName: string;
    mobileNo: string;
    modeofTransp: string;
    licenseNo: string;
    brand?: string;
    reference?: string;
};

export type DSStockTransferItem = {
    lineId: string;
    visOrder?: string;
    itemCode: string;
    description: string;
    inStock: string;
    quantity: string;
    baseKey: string;
    baseLine: string;
    status?: string;
    serialNo?: string;
    complaintNo?: string;
    complaintDate?: string;
    returnDate?: string;
    reason?: string;
};

export type DSStockTransferResponse = {
    header: DSStockTransferHeader | null;
    items: DSStockTransferItem[];
    status: string;
    message: string;
};

function readField(record: Record<string, unknown>, ...keys: string[]): string {
    for (const key of keys) {
        const value = record[key];
        if (value !== null && value !== undefined) {
            return String(value);
        }
    }
    return "";
}

function parseStockTransferResponse(raw: Record<string, unknown>): DSStockTransferResponse {
    const rawHeader = (raw.header ?? raw.Header ?? null) as Record<
        string,
        unknown
    > | null;
    const rawItems = (raw.items ?? raw.Items ?? []) as Array<
        Record<string, unknown>
    >;

    const header: DSStockTransferHeader | null = rawHeader
        ? {
              docEntry: readField(rawHeader, "docEntry", "DocEntry"),
              docNum: readField(rawHeader, "docNum", "DocNum"),
              docDate: readField(rawHeader, "docDate", "DocDate", "u_DocDt", "U_DocDt"),
              cardCode: readField(
                  rawHeader,
                  "cardCode",
                  "CardCode",
                  "supplierCode",
                  "SupplierCode"
              ),
              cardName: readField(
                  rawHeader,
                  "cardName",
                  "CardName",
                  "supplierName",
                  "SupplierName"
              ),
              fromWarehouse: readField(
                  rawHeader,
                  "fromWarehouse",
                  "FromWarehouse",
                  "fromWhs",
                  "FromWhs"
              ),
              toWarehouse: readField(
                  rawHeader,
                  "toWarehouse",
                  "ToWarehouse",
                  "toWhs",
                  "ToWhs"
              ),
              dueDate: readField(rawHeader, "dueDate", "DueDate"),
              comments: readField(rawHeader, "comments", "Comments", "remarks", "Remarks"),
              seriesName: readField(rawHeader, "seriesName", "SeriesName"),
              vehicleNo: readField(rawHeader, "vehicleNo", "VehicleNo"),
              driverName: readField(rawHeader, "driverName", "DriverName"),
              mobileNo: readField(rawHeader, "mobileNo", "MobileNo"),
              modeofTransp: readField(rawHeader, "modeofTransp", "ModeofTransp"),
              licenseNo: readField(rawHeader, "licenseNo", "LicenseNo"),
              brand: readField(rawHeader, "brand", "Brand", "u_Brand", "U_Brand"),
              reference: readField(
                  rawHeader,
                  "reference",
                  "Reference",
                  "refNo",
                  "RefNo",
                  "u_RefNo",
                  "U_RefNo",
                  "u_Ref",
                  "U_Ref"
              ),
          }
        : null;

    const items: DSStockTransferItem[] = Array.isArray(rawItems)
        ? rawItems.map((item) => ({
              lineId: readField(
                  item,
                  "lineID",
                  "LineID",
                  "lineId",
                  "LineId",
                  "visOrder",
                  "VisOrder"
              ),
              visOrder: readField(item, "visOrder", "VisOrder"),
              itemCode: readField(item, "itemCode", "ItemCode", "product", "Product"),
              description: readField(
                  item,
                  "description",
                  "Description",
                  "itemName",
                  "ItemName"
              ),
              inStock: readField(item, "inStock", "InStock"),
              quantity: readField(item, "quantity", "Quantity"),
              baseKey: readField(item, "baseKey", "BaseKey"),
              baseLine: readField(item, "baseLine", "BaseLine"),
              status: readField(item, "status", "Status"),
              serialNo: readField(item, "serialNo", "SerialNo", "u_SerialNo", "U_SerialNo"),
              complaintNo: readField(
                  item,
                  "complaintNo",
                  "ComplaintNo",
                  "complainNo",
                  "ComplainNo",
                  "u_CompNo",
                  "U_CompNo"
              ),
              complaintDate: readField(
                  item,
                  "complaintDate",
                  "ComplaintDate",
                  "complainSate",
                  "ComplainSate",
                  "complainDate",
                  "ComplainDate",
                  "u_CompDate",
                  "U_CompDate"
              ),
              returnDate: readField(item, "returnDate", "ReturnDate"),
              reason: readField(item, "reason", "Reason", "u_Reason", "U_Reason"),
          }))
        : [];

    return {
        header,
        items,
        status: readField(raw, "status", "Status"),
        message: readField(raw, "message", "Message"),
    };
}

export async function getDSStockTransferResponse(
    docEntry: string,
    userId: string
): Promise<DSStockTransferResponse> {
    const params = new URLSearchParams({
        docEntry: docEntry.trim(),
        UserID: userId,
    });

    const url = `${API_ROUTES.StockTransfer.dsResponse}?${params.toString()}`;

    console.log("DSStockTransferResponse URL:", url);

    const response = await fetch(url, {
        method: "GET",
        headers: {
            Accept: "application/json",
            "ngrok-skip-browser-warning": "true",
        },
        cache: "no-store",
    });

    const responseText = await response.text();

    if (!response.ok) {
        throw new Error(
            responseText.trim() ||
                `Failed to fetch InTransit details (HTTP ${response.status}).`
        );
    }

    const raw = (responseText.trim() ? JSON.parse(responseText) : {}) as Record<
        string,
        unknown
    >;

    console.log("DSStockTransferResponse Result:", raw);

    return parseStockTransferResponse(raw);
}

export type StockFindPopupItem = {
    docEntry: string;
    docNum: string;
    docDate: string;
    fromWhs: string;
    toWhs: string;
    seriesName: string;
};

export type DamageStockFindPopupItem = StockFindPopupItem & {
    supplierCode: string;
    supplierName: string;
};

export async function findDamageStockPopup(
    docNum: string,
    userId: string,
    custCode: string,
    custName: string,
    brand: string,
    type: "Find" | "damage",
    endpointUrl: string = API_ROUTES.DamageStockTransfer.findPopup
): Promise<DamageStockFindPopupItem[]> {
    const trimmedDocNum = docNum.trim();
    const trimmedCustCode = custCode.trim();
    const trimmedCustName = custName.trim();
    const trimmedBrand = brand.trim();

    const params = new URLSearchParams({
        docNum: trimmedDocNum || "null",
        UserID: userId,
        CustCode: trimmedCustCode || "null",
        CustNam: trimmedCustName || "null",
        Brand: trimmedBrand || "null",
        type,
    });

    const url = `${endpointUrl}?${params.toString()}`;

    const response = await fetch(url, {
        method: "GET",
        headers: {
            Accept: "application/json",
            "ngrok-skip-browser-warning": "true",
        },
        cache: "no-store",
    });

    const responseText = await response.text();

    if (!response.ok) {
        throw new Error(
            responseText.trim() ||
                `Failed to load damage stock list (HTTP ${response.status}).`
        );
    }

    const raw = responseText.trim() ? JSON.parse(responseText) : [];
    const list = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.data)
            ? raw.data
            : [];

    return (list as Array<Record<string, unknown>>).map((row) => ({
        docEntry: readField(row, "docEntry", "DocEntry"),
        docNum: readField(row, "docNum", "DocNum"),
        docDate: readField(row, "docDate", "DocDate", "u_DocDt", "U_DocDt"),
        fromWhs: readField(row, "fromWhs", "FromWhs", "fromWarehouse", "FromWarehouse"),
        toWhs: readField(row, "toWhs", "ToWhs", "toWarehouse", "ToWarehouse"),
        seriesName: readField(row, "seriesName", "SeriesName"),
        supplierCode: readField(
            row,
            "supplierCode",
            "SupplierCode",
            "cardCode",
            "CardCode"
        ),
        supplierName: readField(
            row,
            "supplierName",
            "SupplierName",
            "cardName",
            "CardName"
        ),
    }));
}

export async function findStockTransferPopup(
    docNum: string,
    userId: string,
    endpointUrl: string = API_ROUTES.StockTransfer.findPopup
): Promise<StockFindPopupItem[]> {
    const trimmedDocNum = docNum.trim();
    const params = new URLSearchParams({
        docNum: trimmedDocNum ? trimmedDocNum : "null",
        UserID: userId,
    });

    const url = `${endpointUrl}?${params.toString()}`;

    const response = await fetch(url, {
        method: "GET",
        headers: {
            Accept: "application/json",
            "ngrok-skip-browser-warning": "true",
        },
        cache: "no-store",
    });

    const responseText = await response.text();

    if (!response.ok) {
        throw new Error(
            responseText.trim() ||
                `Failed to load stock transfer list (HTTP ${response.status}).`
        );
    }

    const raw = responseText.trim() ? JSON.parse(responseText) : [];
    const list = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.data)
            ? raw.data
            : [];

    return (list as Array<Record<string, unknown>>).map((row) => ({
        docEntry: readField(row, "docEntry", "DocEntry"),
        docNum: readField(row, "docNum", "DocNum"),
        docDate: readField(row, "docDate", "DocDate"),
        fromWhs: readField(row, "fromWhs", "FromWhs"),
        toWhs: readField(row, "toWhs", "ToWhs"),
        seriesName: readField(row, "seriesName", "SeriesName"),
    }));
}

export async function getFindStockTransferResponse(
    docEntry: string,
    endpointUrl: string = API_ROUTES.StockTransfer.findResponse
): Promise<DSStockTransferResponse> {
    const params = new URLSearchParams({
        docEntry: docEntry.trim(),
    });

    const url = `${endpointUrl}?${params.toString()}`;

    const response = await fetch(url, {
        method: "GET",
        headers: {
            Accept: "application/json",
            "ngrok-skip-browser-warning": "true",
        },
        cache: "no-store",
    });

    const responseText = await response.text();

    if (!response.ok) {
        throw new Error(
            responseText.trim() ||
                `Failed to fetch stock transfer details (HTTP ${response.status}).`
        );
    }

    const raw = (responseText.trim() ? JSON.parse(responseText) : {}) as Record<
        string,
        unknown
    >;

    return parseStockTransferResponse(raw);
}

export function formatApiDateForInput(
    raw: string | undefined | null,
    fallback: string
): string {
    const value = String(raw ?? "").trim();
    if (!value) return fallback;

    const isoMatch = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (isoMatch) {
        return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
    }

    const slashMatch = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (slashMatch) {
        const first = Number(slashMatch[1]);
        const second = Number(slashMatch[2]);
        const year = slashMatch[3];
        const month = first > 12 ? second : first;
        const day = first > 12 ? first : second;
        return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }

    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) {
        const y = parsed.getFullYear();
        const m = String(parsed.getMonth() + 1).padStart(2, "0");
        const d = String(parsed.getDate()).padStart(2, "0");
        return `${y}-${m}-${d}`;
    }

    return fallback;
}

export function formatPopupDisplayDate(raw: string | undefined | null): string {
    const value = String(raw ?? "").trim();
    if (!value) return "-";
    return value.replace(/\s+12:00:00\s*(AM|PM)?$/i, "").trim();
}

async function fetchDamageWarehouseList(
    endpointUrl: string,
    userId: string
): Promise<StockWarehouse[]> {
    const params = new URLSearchParams({ userId });
    const response = await fetch(`${endpointUrl}?${params.toString()}`, {
        method: "GET",
        headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            "ngrok-skip-browser-warning": "true",
        },
        cache: "no-store",
    });

    const responseText = await response.text();
    if (!response.ok) {
        throw new Error(
            responseText.trim() || `Failed to load warehouses (HTTP ${response.status}).`
        );
    }

    const raw = responseText.trim() ? JSON.parse(responseText) : [];
    const list = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.data)
            ? raw.data
            : [];

    return list
        .map((item: unknown) => {
            if (typeof item === "string") {
                return { whsCode: item.trim() };
            }
            const record = item as Record<string, unknown>;
            return {
                whsCode: readField(
                    record,
                    "whsCode",
                    "WhsCode",
                    "warehouseCode",
                    "WarehouseCode",
                    "code",
                    "Code"
                ).trim(),
            };
        })
        .filter(
            (item: StockWarehouse) =>
                item.whsCode.length > 0 && item.whsCode.toLowerCase() !== "null"
        );
}

export function fillDamageStockFromWarehouse(userId: string): Promise<StockWarehouse[]> {
    return fetchDamageWarehouseList(API_ROUTES.DamageStockTransfer.Fromwhs, userId);
}

export function fillDamageStockToWarehouse(userId: string): Promise<StockWarehouse[]> {
    return fetchDamageWarehouseList(API_ROUTES.DamageStockTransfer.Tomwhs, userId);
}

export type DamageStockWarehouseUpdateResult = {
    frmWhsCode: string;
    toWhsCode: string;
};

export async function fillDamageStockWarehouseUpdate(
    userId: string,
    frmWhsCode: string,
    toWhsCode: string
): Promise<DamageStockWarehouseUpdateResult[]> {
    const trimmedFrom = frmWhsCode.trim();
    const trimmedTo = toWhsCode.trim();

    const params = new URLSearchParams({
        userId,
        FrmWhsCode: trimmedFrom || "null",
        ToWhsCode: trimmedTo || "null",
    });

    const response = await fetch(
        `${API_ROUTES.DamageStockTransfer.warehouseUpdate}?${params.toString()}`,
        {
            method: "GET",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                "ngrok-skip-browser-warning": "true",
            },
            cache: "no-store",
        }
    );

    const responseText = await response.text();
    if (!response.ok) {
        throw new Error(
            responseText.trim() ||
                `Failed to load updated warehouses (HTTP ${response.status}).`
        );
    }

    const raw = responseText.trim() ? JSON.parse(responseText) : [];
    const list = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.data)
            ? raw.data
            : [];

    return (list as Array<Record<string, unknown>>).map((row) => ({
        frmWhsCode: readField(
            row,
            "frmWhsCode",
            "FrmWhsCode",
            "fromWhsCode",
            "FromWhsCode",
            "fromWarehouse",
            "FromWarehouse"
        ).trim(),
        toWhsCode: readField(
            row,
            "toWhsCode",
            "ToWhsCode",
            "toWarehouse",
            "ToWarehouse"
        ).trim(),
    }));
}

export type DamageStockBrand = {
    code: string;
    name: string;
};

export async function fillDamageStockBrands(userId: string): Promise<DamageStockBrand[]> {
    const params = new URLSearchParams({ userId });
    const response = await fetch(`${API_ROUTES.DamageStockTransfer.brand}?${params.toString()}`, {
        method: "GET",
        headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            "ngrok-skip-browser-warning": "true",
        },
        cache: "no-store",
    });

    const responseText = await response.text();
    if (!response.ok) {
        throw new Error(
            responseText.trim() || `Failed to load brands (HTTP ${response.status}).`
        );
    }

    const raw = responseText.trim() ? JSON.parse(responseText) : [];
    const list = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.data)
            ? raw.data
            : [];

    return list
        .map((item: unknown) => {
            if (typeof item === "string") {
                return { code: item.trim(), name: item.trim() };
            }
            const record = item as Record<string, unknown>;
            const name = readField(
                record,
                "brand",
                "Brand",
                "brandName",
                "BrandName",
                "firmName",
                "FirmName",
                "name",
                "Name",
                "code",
                "Code"
            ).trim();
            const code =
                readField(record, "code", "Code", "firmCode", "FirmCode", "brandCode", "BrandCode").trim() ||
                name;
            return { code, name };
        })
        .filter((b: DamageStockBrand) => b.name.length > 0);
}
