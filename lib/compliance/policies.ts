export interface MerchantPolicyData {
  merchantEntity: string;
  supportEmail: string;
  refundSlaDays: number;
  cancellationWindow: string;
  operatingAddress: string;
}

export function getMerchantPolicyData(): MerchantPolicyData {
  return {
    merchantEntity: "Totem Technologies / FundMe",
    supportEmail: "notifications@email.tryfundme.in",
    refundSlaDays: 7,
    cancellationWindow: "Cancel anytime; access to existing credits continues until period-end.",
    operatingAddress: "Bengaluru, Karnataka, India"
  };
}
