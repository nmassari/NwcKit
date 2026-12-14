import type { NwcKitOptions, NwcWalletInfo, NwcCapabilities, MakeInvoiceParams, PayInvoiceParams, PaySubscriptionInvoiceParams, MakeTaprootAssetInvoiceParams, PayTaprootAssetInvoiceParams, LookupInvoiceParams, ListTransactionsParams, CreateSwapParams, CreateSwapRequestParams, CreateSwapResponse, CreateOnchainToLightningSwapParams, CreateLightningToOnchainSwapParams, SwapStatusParams, NwcBalanceResponse, NwcAssetBalancesResponse, MakeInvoiceResponse, PayInvoiceResponse, PaySubscriptionInvoiceResponse, RevokeSubscriptionParams, RevokeSubscriptionResponse, MakeTaprootAssetInvoiceResponse, PayTaprootAssetInvoiceResponse, InvoiceLookupResponse, ListTransactionsResponse, OnchainToLightningSwapResponse, LightningToOnchainSwapResponse, SwapOperationStatusResponse, RefreshSwapStatusResponse, SubscriptionAuthorization } from "./types.js";
type NwcMethodMap = {
    list_authorizations: {
        params: Record<string, never>;
        result: {
            authorizations: SubscriptionAuthorization[];
        };
    };
    revoke_subscription_authorization: {
        params: {
            subscription_id: string;
            authorization_id: string;
            reason?: string;
        };
        result: {
            subscription_id: string;
            revoked: boolean;
            revoked_at?: number;
        };
    };
    get_info: {
        params: Record<string, never>;
        result: NwcWalletInfo;
    };
    get_balance: {
        params: Record<string, never>;
        result: NwcBalanceResponse;
    };
    get_taproot_asset_balances: {
        params: Record<string, never>;
        result: NwcAssetBalancesResponse;
    };
    make_invoice: {
        params: MakeInvoiceParams;
        result: MakeInvoiceResponse;
    };
    pay_invoice: {
        params: PayInvoiceParams;
        result: PayInvoiceResponse;
    };
    pay_subscription_invoice: {
        params: PaySubscriptionInvoiceParams;
        result: PaySubscriptionInvoiceResponse;
    };
    revoke_subscription: {
        params: RevokeSubscriptionParams;
        result: RevokeSubscriptionResponse;
    };
    make_taproot_asset_invoice: {
        params: MakeTaprootAssetInvoiceParams;
        result: MakeTaprootAssetInvoiceResponse;
    };
    pay_taproot_asset_invoice: {
        params: PayTaprootAssetInvoiceParams;
        result: PayTaprootAssetInvoiceResponse;
    };
    lookup_invoice: {
        params: LookupInvoiceParams;
        result: InvoiceLookupResponse;
    };
    list_transactions: {
        params: ListTransactionsParams;
        result: ListTransactionsResponse;
    };
    create_swap: {
        params: CreateSwapRequestParams;
        result: CreateSwapResponse;
    };
    get_swap: {
        params: {
            swap_id: string;
        };
        result: SwapOperationStatusResponse;
    };
    refresh_swap: {
        params: {
            swap_id: string;
        };
        result: RefreshSwapStatusResponse;
    };
};
type NwcMethod = keyof NwcMethodMap;
export declare class NwcError extends Error {
    readonly code: string;
    readonly requestId?: string;
    constructor(code: string, message: string, requestId?: string);
}
export declare class NwcKit {
    private readonly connection;
    private readonly timeoutMs;
    private readonly pool;
    private readonly clientSecret;
    private readonly clientPubkey;
    private readonly debug;
    private readonly onConnectionStateChange?;
    private encryptionMode;
    private encryptionWasAdvertised;
    private connected;
    private connectingPromise;
    private destroyed;
    private generation;
    private responseSub;
    private readonly pending;
    constructor(options: NwcKitOptions);
    connect(): Promise<void>;
    disconnect(): Promise<void>;
    private closeConnection;
    getInfo(): Promise<NwcWalletInfo>;
    /** Fetch permissions for this credential, independently of the relay's public info event. */
    getConnectionInfo(): Promise<NwcWalletInfo>;
    supports(method: string, info?: NwcWalletInfo): Promise<boolean>;
    supportsSwaps(info?: NwcWalletInfo): Promise<boolean>;
    getCapabilities(info?: NwcWalletInfo): Promise<NwcCapabilities>;
    getBalance(): Promise<NwcBalanceResponse>;
    getAssetBalances(): Promise<NwcAssetBalancesResponse>;
    makeInvoice(params: MakeInvoiceParams): Promise<MakeInvoiceResponse>;
    payInvoice(invoice: string): Promise<PayInvoiceResponse>;
    payInvoice(params: PayInvoiceParams): Promise<PayInvoiceResponse>;
    paySubscriptionInvoice(params: PaySubscriptionInvoiceParams): Promise<PaySubscriptionInvoiceResponse>;
    revokeSubscription(params?: RevokeSubscriptionParams): Promise<RevokeSubscriptionResponse>;
    makeTaprootAssetInvoice(params: MakeTaprootAssetInvoiceParams): Promise<MakeTaprootAssetInvoiceResponse>;
    payTaprootAssetInvoice(params: PayTaprootAssetInvoiceParams): Promise<PayTaprootAssetInvoiceResponse>;
    lookupInvoice(params: LookupInvoiceParams): Promise<InvoiceLookupResponse>;
    listTransactions(params?: ListTransactionsParams): Promise<ListTransactionsResponse>;
    createOnchainToLightningSwap(params: CreateOnchainToLightningSwapParams): Promise<OnchainToLightningSwapResponse>;
    createLightningToOnchainSwap(params: CreateLightningToOnchainSwapParams): Promise<LightningToOnchainSwapResponse>;
    createSwap(params: CreateSwapParams): Promise<CreateSwapResponse>;
    getSwapStatus(params: SwapStatusParams): Promise<SwapOperationStatusResponse>;
    refreshSwapStatus(params: SwapStatusParams): Promise<RefreshSwapStatusResponse>;
    request<TMethod extends NwcMethod>(method: TMethod, params: NwcMethodMap[TMethod]["params"]): Promise<NwcMethodMap[TMethod]["result"]>;
    destroy(): void;
    private notifyConnectionState;
    private openRelayConnection;
    private startResponseSubscription;
    private handleResponseEvent;
    private assertConnected;
    private configureEncryptionFromInfoEvent;
    private assertAlive;
    private log;
}
export {};
