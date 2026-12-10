/**
 * Standby Payment Gateway Adapter Interface (Giai đoạn 2–3 Commerce)
 * Trả trạng thái "Chưa kết nối" khi chưa cấu hình API key cổng thanh toán thực tế.
 * Không mock giao dịch thành công giả.
 */

export type PaymentGatewayProvider = 'VNPAY' | 'MOMO' | 'ZALOPAY' | 'SEPAY';

export type AdapterConnectionStatus = 'Chưa kết nối' | 'Đã kết nối';

export interface PaymentIntentInput {
  orderCode: string;
  amountVnd: number;
  description: string;
  returnUrl: string;
  ipAddress?: string;
}

export interface PaymentIntentResult {
  success: boolean;
  connected: boolean;
  status: AdapterConnectionStatus;
  provider: PaymentGatewayProvider;
  paymentUrl?: string;
  transactionRef?: string;
  message: string;
}

export interface PaymentStatusResult {
  success: boolean;
  connected: boolean;
  status: AdapterConnectionStatus;
  provider: PaymentGatewayProvider;
  paid: boolean;
  message: string;
}

export interface PaymentGatewayAdapter {
  readonly provider: PaymentGatewayProvider;
  getStatus(): Promise<{ connected: boolean; status: AdapterConnectionStatus; message: string }>;
  createPaymentIntent(input: PaymentIntentInput): Promise<PaymentIntentResult>;
  queryPaymentStatus(orderCode: string): Promise<PaymentStatusResult>;
}

class StandbyPaymentGatewayAdapter implements PaymentGatewayAdapter {
  readonly provider: PaymentGatewayProvider;

  constructor(provider: PaymentGatewayProvider) {
    this.provider = provider;
  }

  async getStatus(): Promise<{ connected: boolean; status: AdapterConnectionStatus; message: string }> {
    return {
      connected: false,
      status: 'Chưa kết nối',
      message: `Chưa kết nối cổng thanh toán ${this.provider}. Vui lòng cấu hình khóa API thực tế trước khi bật.`,
    };
  }

  async createPaymentIntent(_input: PaymentIntentInput): Promise<PaymentIntentResult> {
    return {
      success: false,
      connected: false,
      status: 'Chưa kết nối',
      provider: this.provider,
      message: `Chưa kết nối cổng thanh toán ${this.provider}. Vui lòng dùng VietQR hoặc COD.`,
    };
  }

  async queryPaymentStatus(_orderCode: string): Promise<PaymentStatusResult> {
    return {
      success: false,
      connected: false,
      status: 'Chưa kết nối',
      provider: this.provider,
      paid: false,
      message: `Chưa kết nối cổng thanh toán ${this.provider}.`,
    };
  }
}

export function getPaymentGatewayAdapter(
  provider: PaymentGatewayProvider
): PaymentGatewayAdapter {
  return new StandbyPaymentGatewayAdapter(provider);
}
