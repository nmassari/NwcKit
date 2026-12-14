import { type Event, type EventTemplate } from "nostr-tools";
export declare const ECS_SUBSCRIPTION_OFFER_KIND = 31946;
export declare const ECS_SUBSCRIPTION_OFFER_PROTOCOL = "ecs-subscriptions";
export declare const ECS_SUBSCRIPTION_OFFER_VERSION = "0.1";
export type SubscriptionBillingModel = "recurring_fixed" | "fixed_installments" | "recurring_variable";
export interface SubscriptionOffer {
    protocol: typeof ECS_SUBSCRIPTION_OFFER_PROTOCOL;
    version: typeof ECS_SUBSCRIPTION_OFFER_VERSION;
    type: "subscription.offer";
    offerId: string;
    merchantName: string;
    description: string;
    billingModel: SubscriptionBillingModel;
    asset: "LNBTC" | "LNUSDT";
    amount: string;
    unit: "sat" | "USDT";
    interval: "daily" | "weekly" | "monthly" | "yearly";
    suggestedMaxSinglePayment: string;
    suggestedMaxPeriodSpend: string;
    totalAmount?: string;
    installmentCount?: number;
    firstDueAt?: string;
    validUntil?: string;
    authorizationExpiresAt?: string;
}
export interface VerifiedSubscriptionOffer {
    offer: SubscriptionOffer;
    merchantPubkey: string;
    event: Event;
}
export declare function createSubscriptionOfferEvent(params: {
    merchantPubkey: string;
    offer: SubscriptionOffer;
    createdAt?: number;
}): EventTemplate & {
    pubkey: string;
};
export declare function verifySubscriptionOfferEvent(event: Event): VerifiedSubscriptionOffer;
export declare function encodeSubscriptionOfferReference(event: Event, relays: string[]): string;
export declare function decodeSubscriptionOfferReference(reference: string, fallbackRelays?: string[]): {
    identifier: string;
    merchantPubkey: string;
    kind: number;
    relays: string[];
};
export declare function loadSubscriptionOffer(reference: string, fallbackRelays?: string[], timeoutMs?: number): Promise<{
    reference: string;
    relays: string[];
    offer: SubscriptionOffer;
    merchantPubkey: string;
    event: Event;
}>;
export declare function publishSubscriptionOffer(event: Event, relays: string[], timeoutMs?: number): Promise<void>;
