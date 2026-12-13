import { useState } from "react";

import { derivativeTrades } from "../mock/data";

import {
    MONTHS,
    PRODUCT_TYPES,
    getTradesForMonth,
    getFutureTrades
} from "../utils/derivatives";

import type {
    DerivativeTrade,
    ProductType
} from "../types/derivative";

import "./DerivativesCalendar.css";

const PRODUCT_LABELS: Record<ProductType, string> = {
    FX_OPTION: "FX OPTION",
    SWAP: "Swap",
    NDO: "NDO",
    FORWARD: "FORWARD",
     NDF: "NDF",
     TIME_OPTION: "TIME_OPTION"

};


export default function DerivativesCalendar() {
  
    const [selectedTrades, setSelectedTrades] = 
        useState<DerivativeTrade[]>([]);


    const [selectedTitle, setSelectedTitle] = useState<String>("");

    const futureTrades = 
    getFutureTrades(derivativeTrades);

    const handleMonthClick = (
        productType: DerivativeTrade["productType"],
        monthIndex: number
    ) => {

        const trades = getTradesForMonth(
            derivativeTrades,
            productType,
            monthIndex
        );

        setSelectedTrades(trades);

        setSelectedTitle(
            `${PRODUCT_LABELS[productType]} - ${MONTHS[monthIndex]}`
        );

    };

    const handleFutureClick = (
        productType: DerivativeTrade["productType"]
    ) => {
        const trades = futureTrades.filter(
            (trade) =>
                trade.productType === productType
        );

        setSelectedTrades(trades);

        setSelectedTitle(
            `${PRODUCT_LABELS[productType]} - Future Calender`
        );
    };

    return (

        <div className="derivatives-calender-card">

            <div className="derivatives-calender-header">

               <span> Derivatives Calender</span>
               <span className="derivatives-calendar-subtitle">
                FX Derivative Products by Maturity
               </span>
            </div>

            <div className="calendar-table-wrapper">
            <table className="calendar-table">
                <thead>
                    <tr>
                        <th>
                            FX Derivative Products
                        </th>
                        {MONTHS.map((month) => (
                            <th key={month}>
                                {month}
                            </th>
                        ))}

                        <th>
                            Future
                        </th>
                    </tr>
                </thead>

            <tbody>

                {PRODUCT_TYPES.map((PRODUCT_TYPES) => {
                    const prodctFutureTrades = 
                    futureTrades.filter(
                        (trade) =>
                            trade.productType === PRODUCT_TYPES
                    );

                    return (
                        <tr key={PRODUCT_TYPES}>

                            <td className="product-name">

                                {PRODUCT_LABELS[PRODUCT_TYPES]}
                            </td>

                            {MONTHS.map((_, monthIndex) => {
                                const trades = 
                                getTradesForMonth(
                                    derivativeTrades,
                                    PRODUCT_TYPES,
                                    monthIndex
                                );

                                return (
                                    <td key={monthIndex}>

                                        <button
                                        className="count-button"

                                        disabled={
                                            trades.length === 0
                                        }

                                        onClick={() =>
                                            handleMonthClick(
                                                PRODUCT_TYPES,
                                                monthIndex
                                            )
                                        }
                                        >
                                            {trades.length}
                                            </button>
                                    </td>
                                );
                            })}

                            <td>

                                <button

                                className="count-button"

                                disabled={
                                    prodctFutureTrades.length === 0
                                }

                                onClick={() =>
                                    handleFutureClick(PRODUCT_TYPES)
                                }
                                >
                                    {prodctFutureTrades.length}
                                </button>
                            </td>
                        </tr>
                    );
                })}
            </tbody>
            </table>
            </div>

            {selectedTrades.length > 0 && (
                <div className="derivative-details">

                    <h3 className="trade-details-title">
                        {selectedTitle}
                    </h3>

                    <table className="details-table">

                        <thead>
                            <tr>
                                <th>Deal Number</th>
                                <th>Product</th>
                                <th>Buy Currency </th>
                                <th>Buy Amount</th>
                                <th>Trade Date</th>
                                <th>Value Date</th>
                                <th>Sell Amount</th>
                                <th>Sell Currency</th>
                            </tr>
                        </thead>

                        <tbody>

                            {selectedTrades.map((trade) => (
                                <tr key={trade.dealNumber}>
                                    <td>{trade.dealNumber}</td>

                                    <td>
                                        {PRODUCT_LABELS[trade.productType]}
                                    </td>

                                    <td>
                                        {trade.buyCurrency || "-"}
                                    </td>

                                     <td>
                                        {trade.buyAmount != null
                                        ? trade.buyAmount.toLocaleString()
                                        : "-"}
                                    </td>

                                     <td>
                                        {trade.tradeDate || "-"}
                                    </td>

                                     <td>
                                        {trade.valueDate || "-"}
                                    </td>

                                    <td>
                                        {trade.sellCurrency || "-"}
                                    </td>

                                    <td>
                                        {trade.sellAmount !=null
                                        ? trade.sellAmount.toLocaleString()
                                        : "-"}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
            
        </div>
    )}
    </div>
    );
}



