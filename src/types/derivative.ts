export type ProductType = "FX_OPTION" | "SWAP" | "NDO" | "FORWARD" | "NDF" | "TIME_OPTION";

export interface DerivativeTrade {
    dealNumber: string;
    productType: ProductType;
    
    buyCurrency: string;

    buyAmount?: number;

    tradeDate?: string;

    valueDate?: string;
    sellAmount?: number;
    sellCurrency?: string;

    
}

